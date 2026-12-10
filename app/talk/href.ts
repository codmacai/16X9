// ===========================================================================
// Where every "Let's talk" leads: the Let's talk page (/talk), told which room
// the visitor came from (?from=16x9 | 9x16 | beyond) so it speaks that room's
// language. Kept on its own so the band, the menu and the footer can all
// reach it without importing each other.
// ===========================================================================

export const ROOMS = ["16x9", "9x16", "beyond"] as const;
export type TalkRoom = (typeof ROOMS)[number];

export const isRoom = (v: unknown): v is TalkRoom => typeof v === "string" && (ROOMS as readonly string[]).includes(v);

/** the Let's talk page, for a room (or the studio as a whole) */
export const talkHref = (room?: string | null) => (isRoom(room) ? `/talk?from=${room}` : "/talk");

/** the Let's talk page for wherever the visitor is now: the room of the work page they're on.
 *  Read at the moment of the click (it reads the address bar). */
export function talkHere() {
  try {
    const q = new URLSearchParams(location.search);
    if (location.pathname === "/work") return talkHref(q.get("format"));
    if (location.pathname === "/talk") return talkHref(q.get("from"));
  } catch {}
  return talkHref();
}
