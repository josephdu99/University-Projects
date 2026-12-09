/**
 * "What to bring": a short list on every class (flow v6.5), replacing the
 * old free-text "what to wear". Pure and client-safe: the create-class
 * forms build the list with these rules, and the server checks it again
 * with the same ones before anything is saved.
 */

export const BRING_MAX_ITEMS = 6;
export const BRING_ITEM_MAX = 60;

/** Picking this one replaces the rest of the list. */
export const BRING_NOTHING = "Nothing special needed";

export const BRING_COMMON = [
  "Clothes you can move in",
  "Water bottle",
  "Smooth-soled shoes or socks",
  "Small towel",
  BRING_NOTHING,
] as const;

const SMOOTH = "Smooth-soled shoes (leather or suede)";
const COMFY = "Loose, comfy clothes";

/** What people usually bring for a style, offered first. */
export const BRING_BY_STYLE: Record<string, string[]> = {
  salsa: [SMOOTH, "A breathable top"],
  bachata: [SMOOTH, "A breathable top"],
  swing: [SMOOTH, "A spare T-shirt"],
  ballroom: [SMOOTH, "Clothes you can move in"],
  "hip hop": ["Clean sneakers", COMFY],
  "k-pop": ["Clean sneakers", COMFY],
  afrobeats: ["Sneakers or bare feet", COMFY],
  heels: ["Heels you can dance in", "Sneakers if you don’t have heels yet", "Knee pads"],
  ballet: ["Fitted clothes", "Socks or ballet flats", "Hair tied back"],
  contemporary: ["Socks or bare feet", "Fitted clothes", "Knee pads"],
  jazz: ["Jazz shoes or socks", "Fitted clothes"],
  tap: ["Tap shoes, or ask us to lend you a pair"],
  "chinese dance": ["Soft dance shoes or socks", "Fitted clothes", "Hair tied back"],
  lyrical: ["Socks or bare feet", "Fitted clothes"],
  "stretch & conditioning": ["Clothes you can stretch in", "A yoga mat, if you have one", "Water bottle"],
};

/** What the class page shows when a class's list is empty. */
export const BRING_DEFAULT = ["Clothes you can move in", "Smooth-soled shoes or socks", "Water bottle"];

const key = (s: string) => s.trim().toLowerCase();

export function styleBring(style: string): string[] {
  return BRING_BY_STYLE[key(style)] ?? [];
}

/** The ribbon: the style's own items first, then the common ones, minus what's on the list. */
export function bringSuggestions(style: string, list: readonly string[]): { label: string; forStyle: boolean }[] {
  const own = styleBring(style);
  const seen = new Set(list.map(key));
  const out: { label: string; forStyle: boolean }[] = [];
  for (const [i, label] of [...own, ...BRING_COMMON].entries()) {
    if (seen.has(key(label))) continue;
    seen.add(key(label));
    out.push({ label, forStyle: i < own.length });
  }
  return out;
}

/** Items that count towards the six: "Nothing special needed" doesn't. */
export function bringCount(list: readonly string[]): number {
  return list.filter((x) => x !== BRING_NOTHING).length;
}

/**
 * Add one item, the way the form does: trimmed, at most 60 characters, once
 * each, at most six. "Nothing special needed" replaces the list, and any
 * other item replaces it.
 */
export function addBringItem(list: readonly string[], raw: string): string[] {
  const item = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, BRING_ITEM_MAX);
  if (!item || list.some((x) => key(x) === key(item))) return [...list];
  if (key(item) === key(BRING_NOTHING)) return [BRING_NOTHING];
  const rest = list.filter((x) => x !== BRING_NOTHING);
  if (rest.length >= BRING_MAX_ITEMS) return [...list];
  return [...rest, item];
}

/**
 * The server's check of a list sent from a form. Returns the cleaned list,
 * or what's wrong with it. Nothing is cut short silently: a list that's too
 * long, or an item that's too long, is refused.
 */
export function checkBring(raw: unknown): { ok: true; bring: string[] } | { ok: false; error: string } {
  const items = (Array.isArray(raw) ? raw : []).filter((x): x is string => typeof x === "string");
  const out: string[] = [];
  for (const x of items) {
    const item = x.replace(/\s+/g, " ").trim();
    if (!item) continue;
    if (item.length > BRING_ITEM_MAX) return { ok: false, error: `Keep each thing to bring to ${BRING_ITEM_MAX} characters.` };
    if (out.some((y) => key(y) === key(item))) continue;
    out.push(item);
  }
  if (out.some((x) => key(x) === key(BRING_NOTHING))) return { ok: true, bring: [BRING_NOTHING] };
  if (out.length > BRING_MAX_ITEMS) return { ok: false, error: `List up to ${BRING_MAX_ITEMS} things to bring.` };
  return { ok: true, bring: out };
}

/** A list sent as form fields: one `bring` entry per item. */
export function bringFromForm(fd: { getAll: (k: string) => unknown[] }): unknown[] {
  return fd.getAll("bring");
}

/** What a class page shows: the class's list, or the defaults when it's empty. */
export function bringToShow(list: readonly string[] | null | undefined): { items: string[]; defaulted: boolean } {
  const items = (list ?? []).filter(Boolean).slice(0, BRING_MAX_ITEMS);
  return items.length ? { items, defaulted: false } : { items: [...BRING_DEFAULT], defaulted: true };
}

/** A template's starting list for a style: its own two items, a water bottle, or the common basics. */
export function bringForStyle(style: string): string[] {
  const own = styleBring(style).slice(0, 2);
  return own.length ? [...own, "Water bottle"] : [...BRING_DEFAULT];
}

/** The list as one line for a sentence: "Clean sneakers. Water bottle." */
export function bringSentence(list: readonly string[] | null | undefined): string {
  const { items } = bringToShow(list);
  if (items.length === 1 && items[0] === BRING_NOTHING) return "Nothing special needed. Come as you are.";
  return `${items.join(". ")}. Nothing special to buy.`;
}
