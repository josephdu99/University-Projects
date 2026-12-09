import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { resolveBookingViewer } from "@/lib/guest-session";
import { publicName } from "@/lib/roles";

/**
 * Downloads one class as an .ics file, so "Add to calendar" is a real action
 * rather than a button that does nothing.
 *
 * Gated on having a live booking: the file carries the online joining link,
 * which is not something a stranger with the class id should be handed. A
 * signed-in dancer is checked by their session; somebody who booked without
 * an account, by the link in their confirmation (`?t=`).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const t = new URL(request.url).searchParams.get("t") ?? undefined;
  const viewer = await resolveBookingViewer(id, t);
  if (!viewer) {
    if (!t && !(await getSessionUser())) {
      return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/api/classes/${id}/calendar`)}`, request.url));
    }
    return NextResponse.json({ error: "No booking for this class." }, { status: 404 });
  }

  const c = await db.danceClass.findUniqueOrThrow({
    where: { id },
    include: {
      studio: { select: { name: true, address: true, city: true } },
      venue: { select: { name: true } },
      host: { select: { name: true, displayName: true } },
    },
  });
  const end = new Date(c.startTime.getTime() + c.durationMin * 60_000);
  // Where the class actually is: its own venue and room, else the studio.
  const location =
    c.format === "ONLINE"
      ? (c.onlineLink ?? "Online")
      : [c.venue?.name ?? c.studio?.name, c.location ?? (c.studio ? `${c.studio.address}, ${c.studio.city}` : null), c.room]
          .filter(Boolean)
          .join(", ") || "In person";

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StepUp//Classes//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${c.id}@stepup.dance`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(c.startTime)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(c.title)}`,
    `LOCATION:${esc(location)}`,
    `DESCRIPTION:${esc(`${c.style} with ${publicName(c.host)}.${c.onlineLink ? ` Join: ${c.onlineLink}` : ""}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug(c.title)}.ics"`,
      // Personal, and it changes when the class does.
      "Cache-Control": "no-store",
    },
  });
}

/** Always UTC — the instant is unambiguous, the calendar app localises it. */
function stamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Commas, semicolons, backslashes and newlines are structural in iCalendar. */
function esc(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "class";
}
