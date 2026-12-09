import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { publicName } from "@/lib/roles";
import { dateBlockParts, formatDuration, formatMoney } from "@/lib/time";
import { currentTerms, acceptanceOf } from "@/lib/terms";
import { needsRole } from "@/lib/partner-roles";
import { stepupCapacity } from "@/lib/booking";
import { DiscoverBrowser, type DiscoverClass } from "@/components/dancer/DiscoverBrowser";
import { VerifyBanner } from "@/components/VerifyBanner";

export const metadata = { title: "Discover · StepUp" };

/** Bookings that hold a seat, so "spots left" reflects reality. */
const SEAT_HOLDING = ["BOOKED", "ATTENDED", "PENDING_PAYMENT"];

const ONLINE = "Live online";
const DEFAULT_TZ = "Australia/Sydney";

/**
 * Every upcoming class, for dancers and for visitors. A course shows once,
 * at its first date and its course price. "Book my spot" books in one tap
 * only when nothing else is needed; a partner class (lead or follow), a paid
 * class or course, a studio's terms not yet accepted or a missing mobile go
 * through the class's checkout instead.
 */
export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string; style?: string; city?: string; q?: string }>;
}) {
  // The layout sends studios and teachers to their own home.
  const user = await getSessionUser();
  const params = await searchParams;
  const tz = user?.timezone || DEFAULT_TZ;

  // Everything is fetched once and filtered on the client: the facet counts
  // have to be computed across the whole set anyway, and it makes switching a
  // filter instant rather than a round trip.
  const [rows, myBookings, me] = await Promise.all([
    db.danceClass.findMany({
      // Classes a studio keeps off StepUp, kids' classes (booked by a
      // guardian, which isn't open yet) and suspended studios aren't for browsing.
      where: {
        startTime: { gte: new Date() },
        cancelledAt: null,
        listing: { not: "HIDDEN" },
        kids: false,
        OR: [{ studioId: null }, { studio: { suspendedAt: null } }],
      },
      orderBy: { startTime: "asc" },
      take: 160,
      include: {
        host: { select: { name: true, displayName: true } },
        studio: { select: { name: true, city: true } },
        series: { select: { coursePriceCents: true, courseWeeks: true } },
        _count: {
          select: { bookings: { where: { status: { in: SEAT_HOLDING } } } },
        },
      },
    }),
    user
      ? db.booking.findMany({
          where: { userId: user.id, status: { not: "CANCELLED" } },
          select: { classId: true, status: true, class: { select: { seriesId: true } } },
        })
      : Promise.resolve([]),
    user ? db.user.findUnique({ where: { id: user.id }, select: { phone: true } }) : Promise.resolve(null),
  ]);

  // A course is one purchase: show it once, at its first upcoming date.
  const seenCourse = new Set<string>();
  const classes = rows.filter((c) => {
    if (c.listing !== "COURSE" || !c.seriesId) return true;
    if (seenCourse.has(c.seriesId)) return false;
    seenCourse.add(c.seriesId);
    return true;
  });

  // Has this dancer accepted each studio's current terms?
  const termsOk = new Map<string, boolean>();
  if (user) {
    for (const studioId of new Set(classes.map((c) => c.studioId).filter((x): x is string => Boolean(x)))) {
      const terms = await currentTerms(studioId);
      termsOk.set(studioId, !terms || Boolean(await acceptanceOf(user.id, terms.id)));
    }
  }

  const statusByClass = new Map(myBookings.map((b) => [b.classId, b.status]));
  const enrolledSeries = new Set(myBookings.filter((b) => b.class.seriesId).map((b) => b.class.seriesId!));

  const items: DiscoverClass[] = classes.map((c) => {
    // Times are rendered in the viewer's own zone, not the class's and not
    // the server's.
    const when = dateBlockParts(c.startTime, tz);
    const online = c.format === "ONLINE";
    const isCourse = c.listing === "COURSE";
    const coursePrice = c.series?.coursePriceCents ?? 0;
    const price = isCourse
      ? `${coursePrice ? formatMoney(coursePrice, c.currency).replace(/\.00$/, "") : "Free"} · ${c.series?.courseWeeks ?? "?"} weeks`
      : c.listing === "TRIAL"
        ? "Free trial"
        : c.priceCents === 0
          ? "Free"
          : formatMoney(c.priceCents, c.currency);
    const oneTap =
      Boolean(user) &&
      !isCourse &&
      c.priceCents === 0 &&
      !needsRole(c.partnerRule) &&
      Boolean(me?.phone) &&
      (!c.studioId || termsOk.get(c.studioId) !== false);
    return {
      id: c.id,
      title: c.title,
      style: c.style,
      format: online ? "Online" : "In person",
      level: c.level,
      city: online ? ONLINE : (c.studio?.city ?? ONLINE),
      venue: c.studio?.name ?? publicName(c.host),
      teacher: publicName(c.host),
      month: when.month,
      day: when.day,
      time: `${dayLabel(c.startTime, tz)} ${when.time}`,
      length: isCourse ? `${formatDuration(c.durationMin)} a week` : formatDuration(c.durationMin),
      price,
      booked: c._count.bookings,
      capacity: stepupCapacity(c),
      bookingStatus: statusByClass.get(c.id) ?? (isCourse && c.seriesId && enrolledSeries.has(c.seriesId) ? "BOOKED" : null),
      checkout: oneTap ? null : `/first-class/${c.id}${user ? "/book" : ""}`,
    };
  });

  const styles = [...new Set(items.map((c) => c.style))].sort((a, b) =>
    a.localeCompare(b)
  );
  const cities = [...new Set(items.map((c) => c.city))].sort((a, b) =>
    a.localeCompare(b)
  );

  return (
    <>
      {user && !user.verified && (
        <div style={{ marginBottom: 16 }}>
          <VerifyBanner verified={false} />
        </div>
      )}
      <DiscoverBrowser
      classes={items}
      styles={styles}
      cities={cities}
      signedIn={Boolean(user)}
      initial={{
        format: params.format ?? "All",
        style: params.style ?? "All",
        city: params.city ?? "All",
        q: params.q ?? "",
      }}
    />
    </>
  );
}

function dayLabel(instant: Date, timezone: string) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    timeZone: timezone,
  }).format(instant);
}
