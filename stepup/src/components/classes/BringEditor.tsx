"use client";

import { useId, useState } from "react";
import {
  BRING_DEFAULT,
  BRING_ITEM_MAX,
  BRING_MAX_ITEMS,
  BRING_NOTHING,
  addBringItem,
  bringCount,
  bringSuggestions,
} from "@/lib/bring";

const INK = "oklch(22% 0.02 60)";
const MUTED = "oklch(42% 0.02 60)";
const STYLE_OUTLINE = "oklch(58% 0.19 35)";

/**
 * "What to bring": a ribbon of suggestions to tap (the chosen style's own
 * first, outlined in orange), the list as dark pills with ×, and a box for
 * anything else. Up to six items of up to 60 characters. Used by create a
 * class, the teacher sign-up and the studio's class templates.
 *
 * With `name`, the list also goes into the surrounding form as one hidden
 * field per item, for forms that post themselves.
 */
export function BringEditor({
  value,
  onChange,
  style,
  name,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  style: string;
  name?: string;
}) {
  const uid = useId();
  const [draft, setDraft] = useState("");
  const full = bringCount(value) >= BRING_MAX_ITEMS;
  const sugg = bringSuggestions(style, value);
  const ownCount = sugg.filter((s) => s.forStyle).length;

  const add = (raw: string) => onChange(addBringItem(value, raw));
  const addDraft = () => {
    add(draft);
    setDraft("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
      <span id={`${uid}-label`} style={{ fontSize: 13, fontWeight: 700 }}>
        What to bring
      </span>
      <div
        role="group"
        aria-label="Suggested items to bring"
        style={{
          display: "flex",
          gap: 8,
          overflowX: "auto",
          padding: "10px 12px",
          borderRadius: 16,
          background: "oklch(96% 0.02 70)",
          scrollbarWidth: "thin",
        }}
      >
        <span
          style={{
            flex: "none",
            alignSelf: "center",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: MUTED,
            textTransform: "uppercase",
          }}
        >
          Tap to add
        </span>
        {sugg.map((s) => {
          const off = full && s.label !== BRING_NOTHING;
          return (
            <button
              key={s.label}
              type="button"
              aria-disabled={off || undefined}
              onClick={() => !off && add(s.label)}
              style={{
                flex: "none",
                cursor: off ? "not-allowed" : "pointer",
                whiteSpace: "nowrap",
                fontFamily: "inherit",
                fontWeight: 600,
                fontSize: 14,
                padding: "8px 13px",
                borderRadius: 999,
                border: `1.5px solid ${s.forStyle ? STYLE_OUTLINE : "oklch(84% 0.012 70)"}`,
                background: "oklch(99.5% 0.004 70)",
                color: INK,
                opacity: off ? 0.45 : 1,
              }}
            >
              + {s.label}
            </button>
          );
        })}
      </div>
      <span style={{ fontSize: 13, color: MUTED }}>
        {style && ownCount
          ? `Outlined in orange: most common for ${style}. Tap to add, up to ${BRING_MAX_ITEMS}.`
          : style
            ? `Tap to add, up to ${BRING_MAX_ITEMS}.`
            : `Pick a style to see the most common items for it first. Tap to add, up to ${BRING_MAX_ITEMS}.`}
      </span>
      {value.length > 0 ? (
        <ul aria-labelledby={`${uid}-label`} style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {value.map((item, i) => (
            <li
              key={item}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                maxWidth: "100%",
                padding: "6px 6px 6px 12px",
                borderRadius: 999,
                background: INK,
                color: "#fff",
                fontSize: 14,
                fontWeight: 600,
                overflowWrap: "anywhere",
              }}
            >
              <span aria-hidden>✓</span>
              <span style={{ minWidth: 0 }}>{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                style={{
                  flex: "none",
                  width: 26,
                  height: 26,
                  border: 0,
                  borderRadius: "50%",
                  background: "oklch(100% 0 0 / 0.18)",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: 15,
                  lineHeight: 1,
                  padding: 0,
                }}
              >
                ×
              </button>
              {name && <input type="hidden" name={name} value={item} />}
            </li>
          ))}
        </ul>
      ) : (
        <span style={{ fontSize: 13, color: MUTED, fontStyle: "italic" }}>
          {`Nothing added yet. Students will see: ${BRING_DEFAULT.join(", ").toLowerCase()}.`}
        </span>
      )}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input
          className="su-fld"
          style={{ height: 44, flex: "1 1 200px", minWidth: 0 }}
          maxLength={BRING_ITEM_MAX}
          aria-label="Add your own item to bring"
          value={draft}
          disabled={full}
          onChange={(e) => setDraft(e.target.value.slice(0, BRING_ITEM_MAX))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
          placeholder={full ? `That's ${BRING_MAX_ITEMS}. Remove one to add another.` : "Add your own, e.g. Knee pads"}
        />
        <button
          type="button"
          onClick={addDraft}
          disabled={full || !draft.trim()}
          style={{
            flex: "none",
            height: 44,
            padding: "0 18px",
            borderRadius: 14,
            border: `1.5px solid ${INK}`,
            background: "transparent",
            cursor: full || !draft.trim() ? "default" : "pointer",
            fontFamily: "inherit",
            fontWeight: 700,
            color: INK,
            opacity: full || !draft.trim() ? 0.5 : 1,
          }}
        >
          Add
        </button>
        <span style={{ flex: "none", fontSize: 13, color: MUTED }}>
          {bringCount(value)} of {BRING_MAX_ITEMS}
        </span>
      </div>
    </div>
  );
}
