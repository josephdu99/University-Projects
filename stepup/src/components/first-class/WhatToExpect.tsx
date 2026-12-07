import { DISPLAY } from "@/lib/marketing-theme";
import { bringToShow } from "@/lib/bring";
import { LEVEL_SCALE } from "@/lib/levels";
import { directionsUrl, levelMeter, seatDots, ticketParts } from "@/lib/what-to-expect";

export type WhatToExpectProps = {
  start: Date;
  durationMin: number;
  timezone: string;
  /** The spots StepUp may sell for this class. */
  spots: number;
  booked: number;
  firstTimers: number;
  online: boolean;
  venueName: string;
  address: string | null;
  room: string | null;
  doorNote: string | null;
  /** Who the list of things to bring is from. */
  hostName: string;
  level: string;
  bring: string[];
};

const ORANGE = "oklch(63% 0.17 38)";
const INK = "oklch(22% 0.02 60)";
const MUTED = "oklch(42% 0.02 60)";

/**
 * "What to expect" on the class page (flow v6.5): a bento where each fact
 * has its own form. When is a ticket, class size is a dot per spot, where to
 * go is a map card, level is a 5-bar meter, and what to bring is a pack
 * list. Every card is overflow-safe: long unbroken text wraps inside it, and
 * long names are clamped with the full text in `title` (classes in globals.css).
 */
export function WhatToExpect(p: WhatToExpectProps) {
  const t = ticketParts(p.start, p.durationMin, p.timezone);
  const seats = seatDots(p.spots, p.booked);
  const level = levelMeter(p.level);
  const bring = bringToShow(p.bring);
  const door = [p.room, p.doorNote].filter(Boolean).join(". ");
  const sizeNote =
    seats.left === 0
      ? "Full. You can join the waitlist."
      : p.firstTimers > 0
        ? `${p.firstTimers} booked in ${p.firstTimers === 1 ? "has" : "have"} never danced here before.`
        : p.booked === 0
          ? "Nobody's booked yet. Be the first."
          : null;

  return (
    <section aria-labelledby="expect-title" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <h2
        id="expect-title"
        style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: "clamp(24px, 3.5vw, 40px)", letterSpacing: "-0.03em" }}
      >
        What to expect
      </h2>
      <div className="xp">
        {/* WHEN: an event ticket */}
        <div className="xp-when xp-ticket">
          <div className="xp-stub">
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.16em" }}>{t.weekday}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 52, lineHeight: 1, letterSpacing: "-0.04em" }}>{t.day}</span>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.16em" }}>{t.month}</span>
          </div>
          <div className="xp-ticket-body">
            <span aria-hidden className="xp-notch" style={{ top: -13 }} />
            <span aria-hidden className="xp-notch" style={{ bottom: -13 }} />
            <span className="xp-k" style={{ color: "oklch(80% 0.1 50)" }}>
              When
            </span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: "clamp(28px, 4vw, 38px)", lineHeight: 1, letterSpacing: "-0.03em" }}>
              {t.time}
            </span>
            <span style={{ fontSize: 14.5, color: "oklch(82% 0.02 70)" }}>{t.span}</span>
            <span style={{ fontSize: 13, color: "oklch(74% 0.02 70)" }}>
              {t.zone} · {p.online ? "join a few minutes early" : "arrive 10 minutes early"}
            </span>
          </div>
        </div>

        {/* CLASS SIZE: a dot per spot */}
        <div className="xp-size xp-card">
          <span className="xp-k">Class size</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 40, lineHeight: 1, letterSpacing: "-0.03em" }}>{seats.left}</span>
            <span style={{ fontSize: 14.5, color: MUTED }}>
              {seats.left === 1 ? "spot" : "spots"} left of {p.spots}
            </span>
          </div>
          <div role="img" aria-label={`${seats.left} of ${p.spots} spots left`} className="xp-dots">
            {seats.dots.map((taken, i) => (
              <span
                key={i}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  boxSizing: "border-box",
                  ...(taken ? { background: INK } : { border: `2px solid ${ORANGE}` }),
                }}
              />
            ))}
          </div>
          {sizeNote && <span style={{ fontSize: 13.5, color: MUTED }}>{sizeNote}</span>}
        </div>

        {/* WHERE: a map card */}
        <div className="xp-where xp-card" style={{ padding: 0, gap: 0, overflow: "hidden" }}>
          <svg
            aria-hidden
            viewBox="0 0 320 110"
            preserveAspectRatio="xMidYMid slice"
            style={{ display: "block", width: "100%", height: 110, background: "oklch(93% 0.02 80)" }}
          >
            {p.online ? (
              <>
                <rect x="112" y="22" width="96" height="62" rx="8" fill="oklch(99% 0.005 70)" />
                <rect x="140" y="88" width="40" height="6" rx="3" fill="oklch(99% 0.005 70)" />
                <path d="M152 40l20 13-20 13z" fill={ORANGE} />
              </>
            ) : (
              <>
                <path d="M-10 70 L330 40" stroke="oklch(99% 0.005 70)" strokeWidth="14" />
                <path d="M110 -10 L150 130" stroke="oklch(99% 0.005 70)" strokeWidth="10" />
                <path d="M230 -10 L250 130" stroke="oklch(99% 0.005 70)" strokeWidth="7" />
                <path d="M-10 20 L330 0" stroke="oklch(99% 0.005 70)" strokeWidth="5" />
                <rect x="20" y="80" width="70" height="30" rx="6" fill="oklch(88% 0.05 150)" />
                <circle cx="182" cy="53" r="20" fill="oklch(63% 0.17 38 / 0.18)" />
                <path d="M182 30c-8 0-14 6-14 14 0 11 14 24 14 24s14-13 14-24c0-8-6-14-14-14z" fill={ORANGE} />
                <circle cx="182" cy="44" r="5" fill="#fff" />
              </>
            )}
          </svg>
          <div style={{ padding: "18px 22px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="xp-k">{p.online ? "Where to join" : "Where to go"}</span>
            <span className="xp-clamp2" title={p.venueName} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 19, lineHeight: 1.2 }}>
              {p.online ? "Online" : p.venueName}
            </span>
            {p.online ? (
              <span style={{ fontSize: 14.5, color: MUTED }}>The joining link is on your booking once you have a seat.</span>
            ) : (
              <>
                {p.address && (
                  <span className="xp-clamp2" title={p.address} style={{ fontSize: 14.5, color: MUTED }}>
                    {p.address}
                  </span>
                )}
                {door && (
                  <span className="xp-clamp2" title={door} style={{ fontSize: 14, color: "oklch(36% 0.02 60)" }}>
                    {door}
                  </span>
                )}
                {p.address && (
                  <a
                    href={directionsUrl(p.address)}
                    target="_blank"
                    rel="noopener"
                    style={{ alignSelf: "flex-start", marginTop: 4, fontWeight: 700, fontSize: 14.5, color: "oklch(48% 0.17 38)" }}
                  >
                    Get directions →
                  </a>
                )}
              </>
            )}
          </div>
        </div>

        {/* LEVEL: a difficulty meter */}
        <div className="xp-level xp-card">
          <span className="xp-k">Level</span>
          <div role="img" aria-label={level.label} style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 52 }}>
            {LEVEL_SCALE.map((l, i) => (
              <span
                key={l.id}
                style={{
                  flex: 1,
                  height: 20 + i * 8,
                  borderRadius: 6,
                  background: level.all ? "oklch(78% 0.1 45)" : i <= level.index ? ORANGE : "oklch(90% 0.012 70)",
                }}
              />
            ))}
          </div>
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 19 }}>{level.name}</span>
          <span className="xp-clamp3" title={level.blurb} style={{ fontSize: 14.5, color: MUTED }}>
            {level.blurb}
          </span>
          <div aria-hidden style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontWeight: 600, color: "oklch(48% 0.02 60)" }}>
            <span>Never danced</span>
            <span>Advanced</span>
          </div>
        </div>

        {/* WHAT TO BRING: a pack list */}
        <div className="xp-bring xp-card" style={{ background: "oklch(94% 0.045 65)", borderColor: "transparent" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <span className="xp-k" style={{ color: "oklch(42% 0.15 38)" }}>
              What to bring
            </span>
            <span style={{ fontSize: 13, color: "oklch(38% 0.02 60)" }}>
              {bring.defaulted ? "The usual for a first class" : `From ${p.hostName}`}
            </span>
          </div>
          <ul className="xp-pack">
            {bring.items.map((item) => (
              <li key={item}>
                <span aria-hidden className="xp-tick">
                  ✓
                </span>
                <span className="xp-clamp3" title={item} style={{ fontSize: 14.5, lineHeight: 1.35, paddingTop: 4 }}>
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
