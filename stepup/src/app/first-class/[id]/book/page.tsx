import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { ROLE_HOME, SECTION_LABEL } from "@/lib/roles";
import { C, DISPLAY } from "@/lib/marketing-theme";
import { formatClassWhen, formatMoney } from "@/lib/time";
import { getPublicClass } from "@/lib/first-class-data";
import { imageForStyle } from "@/lib/class-photo";
import { BookForm } from "@/components/first-class/BookForm";
import { GuestCheckoutForm } from "@/components/first-class/GuestCheckoutForm";
import { FunnelPage, Wordmark } from "@/components/first-class/FunnelChrome";
import type { CheckoutNeeds } from "@/components/first-class/CheckoutExtras";
import { requirementsFor } from "@/lib/booking-extras";
import { templateSections, termsListLabel } from "@/lib/terms-text";
import { documentUrl } from "@/lib/documents";
import { fitsRole, neededSide, roleLimitsOf } from "@/lib/partner-roles";
import { cutoffSentence, courseCutoffSentence } from "@/lib/policy-copy";
import { usableCredit } from "@/lib/cancellation";

export const metadata = { title: "Book your spot, StepUp" };

/**
 * Step 5 of the funnel.
 *
 * Guest checkout, as the handoff drew it: a name, an email, and the seat is
 * yours. The booking attaches to a User created with no password, which is
 * what lets the waitlist, check-in, roster and cancellation work for a guest
 * exactly as for anyone else. Setting a password later turns it into a full
 * account with the booking already in it.
 *
 * The card field the handoff drew is deliberately not here. Paid classes go
 * to Stripe Checkout on a redirect, so the card number never touches a form
 * we host, which is worth more than the one fewer page.
 */
export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, danceClass] = await Promise.all([
    getSessionUser(),
    getPublicClass(id),
  ]);
  if (!danceClass) notFound();

  const isCourse = danceClass.listing === "COURSE";
  const isTrial = danceClass.listing === "TRIAL";
  const nowMs = new Date().getTime();
  const courseStarted = isCourse && Boolean(danceClass.series && danceClass.series.startsOn.getTime() <= nowMs);
  const seatsLeft = Math.max(0, danceClass.capacity - danceClass.seatsTaken);
  // A course is enrolled in, not waitlisted.
  const isFull = seatsLeft === 0;
  const img = imageForStyle(danceClass.style);
  const priceCents = isCourse ? (danceClass.series?.coursePriceCents ?? 0) : danceClass.priceCents;
  const priceLabel = isTrial
    ? "Free trial"
    : priceCents === 0
      ? "Free"
      : isCourse
        ? `${formatMoney(priceCents, danceClass.currency)} for ${danceClass.series?.courseWeeks ?? ""} weeks`
        : formatMoney(priceCents, danceClass.currency);
  const hostName = danceClass.studio?.name ?? danceClass.hostName;
  const cta = isCourse ? "Enrol in the course" : isTrial ? "Book my free trial" : "Book my spot";
  const policyLine = isCourse
    ? courseCutoffSentence(danceClass.startTime, danceClass.timezone, danceClass.policy)
    : cutoffSentence(danceClass.startTime, danceClass.timezone, danceClass.policy);

  const req = await requirementsFor(user?.id ?? null, danceClass);
  const limits = roleLimitsOf(danceClass);
  const needs: CheckoutNeeds = {
    style: danceClass.style,
    role: req.role,
    needed: limits && limits.rule !== "NONE" ? neededSide(danceClass.roles) : null,
    full:
      limits && limits.rule !== "NONE"
        ? (["LEAD", "FOLLOW", "EITHER"] as const).filter((r) => !fitsRole(limits, danceClass.roles, r))
        : [],
    roleRule: danceClass.partnerRule,
    askMobile: req.mobile,
    terms: req.terms
      ? {
          studioName: hostName,
          version: req.terms.version,
          label: termsListLabel(req.terms),
          sections: templateSections(req.terms, danceClass.policy),
          pdfUrl: req.terms.mode === "UPLOAD" ? documentUrl(req.terms.documentId) : null,
        }
      : null,
  };
  const credit = user && !isCourse ? await usableCredit(user.id, danceClass.hostId, priceCents) : null;
  const creditNote = credit ? `You have ${formatMoney(credit.amountCents, danceClass.currency)} credit at ${hostName}. It pays for this class.` : null;

  // Already holding a seat? Go straight to the confirmation rather than
  // offering to book it twice.
  //
  // This is also what completes the booking step: a server action refreshes
  // the route it was called from, so the moment `bookClassAction` succeeds
  // this page re-renders, finds the new booking and forwards to page 6. Doing
  // it here rather than pushing from the client is what makes it reliable,
  // the form unmounts in that same re-render, so an effect inside it would
  // never get the chance to navigate.
  const existing = user
    ? await db.booking.findUnique({
        where: { userId_classId: { userId: user.id, classId: id } },
        select: { status: true },
      })
    : null;
  if (existing && existing.status !== "CANCELLED") {
    redirect(`/first-class/${id}/booked`);
  }

  const next = encodeURIComponent(`/first-class/${id}/book`);

  return (
    <FunnelPage>
      <div
        style={{
          maxWidth: 560,
          margin: "0 auto",
          padding: "20px clamp(20px, 5vw, 32px)",
          boxSizing: "border-box",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Link
          href={`/first-class/${id}`}
          style={{ fontWeight: 600, fontSize: 15, color: C.ink, textDecoration: "none" }}
        >
          ← Back to class
        </Link>
        <Link href="/" style={{ textDecoration: "none" }}>
          <Wordmark size={18} />
        </Link>
      </div>

      <div
        style={{
          maxWidth: 560,
          margin: "0 auto",
          padding: "8px clamp(20px, 5vw, 32px) 64px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontFamily: DISPLAY,
            fontWeight: 800,
            fontSize: "clamp(30px, 5vw, 46px)",
            lineHeight: 1,
            letterSpacing: "-0.04em",
          }}
        >
          Book your spot
        </h1>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "72px minmax(0,1fr) auto",
            gap: 14,
            alignItems: "center",
            padding: 14,
            borderRadius: 22,
            background: "oklch(99.5% 0.004 70)",
            border: "1px solid oklch(88% 0.01 70)",
          }}
        >
          <Image
            src={img.src}
            alt=""
            width={144}
            height={144}
            sizes="72px"
            style={{ width: 72, height: 72, borderRadius: 14, objectFit: "cover" }}
          />
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 17 }}>
              {danceClass.title}
            </span>
            <span style={{ fontSize: 14, color: C.inkSoft }}>
              {formatClassWhen(danceClass.startTime, danceClass.timezone)} ·{" "}
              {danceClass.studio?.name ?? danceClass.hostName}
            </span>
          </div>
          <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 18 }}>
            {priceLabel}
          </span>
        </div>

        {courseStarted ? (
          <div style={{ padding: "18px 20px", borderRadius: 20, background: "oklch(99.5% 0.004 70)", border: "1px solid oklch(88% 0.01 70)", fontSize: 15 }}>
            This course has already started, so enrolments are closed. The class page can let you know when next term opens.
          </div>
        ) : isCourse && isFull ? (
          <div style={{ padding: "18px 20px", borderRadius: 20, background: "oklch(99.5% 0.004 70)", border: "1px solid oklch(88% 0.01 70)", fontSize: 15 }}>
            This course is full.
          </div>
        ) : !user ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <GuestCheckoutForm
              classId={danceClass.id}
              isFull={isFull}
              priceLabel={priceLabel}
              loginHref={`/login?next=${next}`}
              cta={cta}
              needs={needs}
              policyLine={policyLine}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontSize: 13,
                color: "oklch(50% 0.02 60)",
              }}
            >
              <span style={{ flex: 1, height: 1, background: "oklch(86% 0.01 70)" }} />
              or
              <span style={{ flex: 1, height: 1, background: "oklch(86% 0.01 70)" }} />
            </div>
            <Link
              href={`/login?next=${next}`}
              style={{
                fontWeight: 700,
                fontSize: 15,
                padding: "14px 22px",
                borderRadius: 999,
                border: `1.5px solid ${C.ink}`,
                color: C.ink,
                textAlign: "center",
                textDecoration: "none",
              }}
            >
              Log in, I already have an account
            </Link>
          </div>
        ) : user.role !== "STUDENT" ? (
          <div
            style={{
              padding: "18px 20px",
              borderRadius: 20,
              background: "oklch(99.5% 0.004 70)",
              border: "1px solid oklch(88% 0.01 70)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 17 }}>
              This account hosts classes, it doesn&apos;t book them.
            </span>
            <span style={{ fontSize: 15, color: C.inkSoft }}>
              Seats are booked by dancer accounts. You can still see everything
              about this class.
            </span>
            <Link
              href={ROLE_HOME[user.role]}
              style={{
                alignSelf: "flex-start",
                fontWeight: 700,
                fontSize: 15,
                color: "oklch(55% 0.17 38)",
                textDecoration: "none",
              }}
            >
              Back to {SECTION_LABEL[user.role]} →
            </Link>
          </div>
        ) : (
          <BookForm
            classId={danceClass.id}
            isFull={isFull}
            priceLabel={priceLabel}
            cta={cta}
            needs={needs}
            policyLine={policyLine}
            creditNote={creditNote}
          />
        )}

        <p
          style={{
            margin: 0,
            fontSize: 13,
            color: "oklch(50% 0.02 60)",
            textWrap: "pretty",
          }}
        >
          {priceCents === 0 || creditNote
            ? "There's nothing to pay now."
            : "Payment is taken by Stripe on the next screen. StepUp never sees your card number."}
        </p>
        <p style={{ margin: 0, fontSize: 13, color: "oklch(50% 0.02 60)", textWrap: "pretty" }}>
          {`StepUp books this class for ${hostName} as its booking agent. When you book, ${hostName} gets your name, email and mobile so it can run the class and contact you directly. StepUp won't use this booking to market other studios to you.`}
        </p>
      </div>
    </FunnelPage>
  );
}
