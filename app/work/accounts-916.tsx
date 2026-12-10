"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useInView, type Variants } from "framer-motion";
import { EASE, EASE_CINE } from "./_shared/chrome";
import { ACCOUNTS, instagramOf, profileEmbed, type Account } from "./_shared/data";
import type { FeedPost } from "./_shared/instagram";
import SectionLabel from "./section-label";
import s from "./accounts-916.module.css";

// ===========================================================================
// WORK, 9x16 — the accounts we run, rising as a sheet over the opening
// (intro-916.tsx) as the page scrolls. Three accounts at a time (two on a
// tablet, one on a phone), sized so the row and the way through it sit on one
// screen; a small capsule under them — back, which of how many, on — turns
// to the next three, as the Brand Films wall turns (brand-index.tsx): they
// wipe up over the last, one after another across the row, settling into
// place, while the last drift on and go dark under them (back runs it all
// downward). On a phone a swipe across the row turns it too.
//
// Each account is a black card with a slim 9:16 frame inset in it, outlined
// in a hairline, holding the brand's logo at rest (its Instagram picture, in
// a circle; its name until we have it); name and handle underneath. Point at
// a card and it lifts, its edge lights, and the account's own feed, as it is
// on Instagram right now, wipes up in its frame over the logo — at once: the
// three showing load their feeds as the section comes near, and the rest
// follow once those are in (or as soon as the way on is pointed at), so
// they're there the moment they're turned to without all six loading
// together. It goes back down when the pointer leaves. On a phone, where
// nothing is pointed at, a card shows its feed while it's well in view. Only
// the account's real posts are ever shown, never clips standing in for them.
// A click anywhere on the card opens the account on Instagram, in a new tab
// (the feed itself isn't touched: it's for looking at).
//
// The feed comes one of two ways:
//   · Instagram's own embed of the account (the default, for now): its feed
//     live, laid out by Instagram at 360 × 640 and scaled to the frame, with
//     Instagram's own header at its top.
//   · once the studio's Instagram account is connected (/api/instagram,
//     _shared/instagram.ts: INSTAGRAM_STUDIO_TOKEN, nothing needed from the
//     clients), the account's grid exactly as Instagram shows it and nothing
//     else — no picture, no counts: its latest twelve posts, newest first,
//     three across in Instagram's 3:4 tiles (four rows fill the frame), an
//     album or a reel marked in its corner as Instagram marks them. The post
//     pointed at plays if it's a video.
// Only real accounts are shown (demo ones hold no account of ours).
//
// Kept light, so it never stutters: nothing is redrawn as it moves (a turn
// moves each card on a layer of its own; the lit edge and the lift's shadow
// fade in from a layer of their own; the feed wipes up by one clip over its
// own surface), the feeds load a turn at a time, and a card that has settled
// is never clipped.
// ===========================================================================

const SHOWN = ACCOUNTS.filter((a) => !a.demo);
const MAX = 12; // four rows of three, in Instagram's 3:4 tiles, fill a 9:16 frame exactly
const ROWS = 4;
/** Instagram's embed of an account is laid out at this size (9:16), then scaled to the frame */
const EMBED_W = 360;
const EMBED_H = 640;

const SWAP_MS = 1500; // a turn, until the last are gone under the next
const WARM_MS = 1200; // after the turn showing has its feeds, the rest begin to load
const SWIPE = 48; // px across the row that turns it, on a phone

// how many to a turn: three, two on a tablet, one on a phone (the CSS lays the row out the same)
const PER_QUERIES = ["(max-width: 640px)", "(max-width: 900px)"] as const;
const onWidth = (cb: () => void) => {
  const ms = PER_QUERIES.map((q) => window.matchMedia(q));
  ms.forEach((m) => m.addEventListener("change", cb));
  return () => ms.forEach((m) => m.removeEventListener("change", cb));
};
const usePer = () =>
  useSyncExternalStore(
    onWidth,
    () => (window.matchMedia(PER_QUERIES[0]).matches ? 1 : window.matchMedia(PER_QUERIES[1]).matches ? 2 : 3),
    () => 3
  );

// a turn, as the Brand Films wall turns: the next wipe up over the last (down, going back), one after
// another across the row, settling into place; the last drift on and go dark under them
/** where a card stands in the row, how many the row holds, which way it turned, and whether it has */
type Cue = { col: number; per: number; dir: number; turn: boolean };
const sweep = ({ col, per, dir }: Cue) => 0.09 * (dir > 0 ? col : per - 1 - col);
// (shut, the clip holds nothing; open, it reaches past the card on every side, so once it has wiped
// in the card can lift, and cast its shadow, past its place without being cut)
const OPEN = "inset(-12% -12% -16% -12%)";
const DECK: Variants = {
  hidden: { clipPath: "inset(100% 0% 0% 0%)", transition: { duration: 0 } },
  shown: (c: Cue) =>
    c.turn
      ? {
          clipPath: [c.dir > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)", OPEN],
          transition: { duration: 1.05, ease: EASE_CINE, delay: sweep(c) },
        }
      : { clipPath: OPEN, transition: { duration: 0 } },
  gone: { clipPath: OPEN, transition: { duration: 0 } },
};
const SETTLE: Variants = {
  hidden: (c: Cue) => ({ y: c.dir > 0 ? 56 : -56, scale: 1.03, transition: { duration: 0 } }),
  shown: (c: Cue) => ({ y: 0, scale: 1, transition: c.turn ? { duration: 1.35, ease: EASE_CINE, delay: sweep(c) } : { duration: 0 } }),
  gone: (c: Cue) => ({ y: c.dir > 0 ? -30 : 30, scale: 0.98, transition: { duration: 1.3, ease: EASE_CINE, delay: sweep(c) } }),
};
const DUSK: Variants = {
  hidden: { opacity: 0, transition: { duration: 0 } },
  shown: { opacity: 0, transition: { duration: 0 } },
  gone: (c: Cue) => ({ opacity: 0.85, transition: { duration: 1, ease: EASE, delay: sweep(c) } }),
};
// the count rolls over as it turns
const ROLL: Variants = {
  below: (d: number) => ({ y: d > 0 ? "100%" : "-100%" }),
  in: { y: "0%", transition: { duration: 0.8, ease: EASE_CINE } },
  gone: (d: number) => ({ y: d > 0 ? "-100%" : "100%", transition: { duration: 0.8, ease: EASE_CINE } }),
};
const pad2 = (n: number) => String(n).padStart(2, "0");

/** whether this device points (a mouse), or only touches */
const POINTS = "(hover: hover)";
const onPointsChange = (cb: () => void) => {
  const m = window.matchMedia(POINTS);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const usePoints = () =>
  useSyncExternalStore(
    onPointsChange,
    () => window.matchMedia(POINTS).matches,
    () => true
  );

/** the accounts' feeds, read once per visit: { [handle]: posts } for those Instagram gave */
let feedsOnce: Promise<Record<string, FeedPost[]>> | null = null;
const readFeeds = () =>
  (feedsOnce ??= fetch("/api/instagram")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))) as Promise<Record<string, FeedPost[]>>;

export default function Accounts916({ reduce }: { reduce: boolean }) {
  const [feeds, setFeeds] = useState<Record<string, FeedPost[]>>({});
  useEffect(() => {
    let live = true;
    readFeeds().then((f) => live && setFeeds(f));
    return () => {
      live = false;
    };
  }, []);

  const ref = useRef<HTMLElement>(null);
  // the section within a screen of view: the feeds begin to come in (and are kept)
  const near = useInView(ref, { once: true, margin: "0px 0px 100% 0px" });

  // which three are showing, which way it last turned, and the three going under them
  const per = usePer();
  const pages = Math.ceil(SHOWN.length / per);
  const [view, setView] = useState({ page: 0, dir: 1, turn: 0 });
  const page = Math.min(view.page, pages - 1);
  const [gone, setGone] = useState<number | null>(null);

  // which turns' feeds load: the one showing first, as the section comes near; the rest once its
  // feeds are in (or the way on is pointed at), or after a while if Instagram is slow to answer
  const [warmAll, setWarmAll] = useState(false);
  const [firstIn, setFirstIn] = useState(0);
  const loaded = useCallback(() => setFirstIn((n) => n + 1), []);
  const firstCount = Math.min(per, SHOWN.length);
  useEffect(() => {
    if (warmAll || !near) return;
    const t = window.setTimeout(() => setWarmAll(true), firstIn >= firstCount ? WARM_MS : WARM_MS * 5);
    return () => window.clearTimeout(t);
  }, [warmAll, near, firstIn, firstCount]);
  const warm = useCallback(() => setWarmAll(true), []);

  const turning = useRef(false);
  const turn = useCallback(
    (d: 1 | -1) => {
      if (turning.current || pages < 2) return;
      turning.current = true;
      setWarmAll(true); // turned: every feed may load now, and stays
      setGone(page);
      setView((v) => ({ page: (Math.min(v.page, pages - 1) + d + pages) % pages, dir: d, turn: v.turn + 1 }));
      window.setTimeout(
        () => {
          setGone(null);
          turning.current = false;
        },
        reduce ? 0 : SWAP_MS
      );
    },
    [page, pages, reduce]
  );
  // on a phone, a swipe across the row turns it
  const from = useRef<number | null>(null);

  return (
    <section ref={ref} id="accounts" className={`${s.sheet} ${reduce ? "" : s.over}`} aria-labelledby="accounts-title">
      <SectionLabel no="01" id="accounts-title" reduce={reduce}>
        The accounts we run
      </SectionLabel>
      {/* every account in the row's places, a turn's worth in each: the ones showing over the ones
          going, over the rest, clipped shut until they're turned to */}
      <ul
        className={s.deck}
        style={{ gridTemplateColumns: `repeat(${per}, minmax(0, 1fr))` }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") from.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (from.current === null) return;
          const dx = e.clientX - from.current;
          from.current = null;
          if (Math.abs(dx) > SWIPE) turn(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (from.current = null)}
      >
        {SHOWN.map((a, k) => {
          const col = k % per;
          const at = Math.floor(k / per);
          const state = at === page ? "shown" : at === gone ? "gone" : "hidden";
          const cue: Cue = { col, per, dir: view.dir, turn: view.turn > 0 };
          return (
            <motion.li
              key={a.handle}
              className={s.place}
              style={{ gridColumn: col + 1, gridRow: 1, zIndex: state === "shown" ? 2 : state === "gone" ? 1 : 0 }}
              custom={cue}
              variants={DECK}
              initial={false}
              animate={reduce && state === "gone" ? "hidden" : state}
              aria-hidden={state !== "shown"}
              inert={state !== "shown"}
            >
              <motion.div className={s.settle} variants={SETTLE} custom={cue}>
                {/* there as the sheet comes up: no rise of their own to wait for */}
                <div className={s.rise}>
                  <Card
                    account={a}
                    feed={feeds[a.handle]}
                    near={near}
                    load={near && (warmAll || at === page || at === gone)}
                    onLoaded={at === 0 ? loaded : undefined}
                  />
                </div>
              </motion.div>
              {/* going under the next: it goes dark */}
              <motion.span className={s.dusk} variants={DUSK} custom={cue} aria-hidden="true" />
            </motion.li>
          );
        })}
      </ul>

      {/* the way through them: back, which of how many, on */}
      {pages > 1 && (
        <nav className={s.queue} aria-label="More accounts" onPointerEnter={warm} onFocus={warm}>
          <button type="button" className={`${s.qArrow} ${s.qPrev}`} onClick={() => turn(-1)} aria-label="The accounts before">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <span className={s.qCount} aria-live="polite">
            <span className={s.qRoll}>
              <AnimatePresence initial={false} custom={view.dir} mode="popLayout">
                <motion.span key={page} custom={view.dir} variants={reduce ? undefined : ROLL} initial="below" animate="in" exit="gone">
                  {pad2(page + 1)}
                </motion.span>
              </AnimatePresence>
            </span>
            <i>/ {pad2(pages)}</i>
          </span>
          <button type="button" className={`${s.qArrow} ${s.qNext}`} onClick={() => turn(1)} aria-label="The next accounts">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </nav>
      )}
    </section>
  );
}

/** One account: a black card, its frame filled with the grid of its posts and nothing else. */
function Card({
  account: a,
  feed,
  near,
  load,
  onLoaded,
}: {
  account: Account;
  feed?: FeedPost[];
  /** the section is near: its own posts' pictures can load */
  near: boolean;
  /** Instagram's embed of it can load (its turn is showing, or the rest have been let in) */
  load: boolean;
  /** told once its embed has loaded (the first turn's, so the rest can follow) */
  onLoaded?: () => void;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [pointed, setPointed] = useState(false);
  // on a phone (nothing to point with), a card is "pointed at" while it's well in view
  const touch = !usePoints();
  const inView = useInView(ref, { amount: 0.6 });
  const on = pointed || (touch && inView);
  // the post pointed at plays
  const [play, setPlay] = useState<number | null>(null);
  // its own feed from Instagram, newest first; until there is one, Instagram's embed of it
  const own = feed?.slice(0, MAX) ?? [];
  const count = own.length;
  const frameRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0); // the embed scaled to the frame (0 until it's been measured)
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / EMBED_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <a
      ref={ref}
      className={`${s.item} ${on ? s.itemOn : ""}`}
      href={instagramOf(a)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${a.name} on Instagram (@${a.handle}), opens in a new tab`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setPointed(false);
        setPlay(null);
      }}
      onFocus={() => setPointed(true)}
      onBlur={() => setPointed(false)}
    >
      <span ref={frameRef} className={s.frame}>
        {/* at rest: the brand's logo (or its name) */}
        {a.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={s.logo} src={a.logo} alt="" draggable={false} />
          ) : (
            <span className={`${s.logo} ${s.logoName}`} aria-hidden="true">
              {a.name}
            </span>
          )}

        {/* pointed at: Instagram's embed of the account wipes up over the logo (once it has loaded) */}
        {count === 0 && load && scale > 0 && (
          <span className={`${s.reveal} ${s.embedWrap} ${on && loaded ? s.revealOn : ""}`} aria-hidden="true">
            <span className={s.revealIn}>
              <iframe
                className={s.embed}
                src={profileEmbed(a.handle)}
                title={`${a.name}'s feed on Instagram`}
                width={EMBED_W}
                height={EMBED_H}
                scrolling="no"
                tabIndex={-1}
                style={{ transform: `scale(${scale})` }}
                onLoad={() => {
                  setLoaded(true);
                  onLoaded?.();
                }}
              />
            </span>
          </span>
        )}

        {/* or, once its feed comes through the API, its grid as Instagram has it and nothing else: it
            wipes up from the foot of the frame over the logo, and fills it (an account with fewer than
            twelve leaves the rest dark, as Instagram does) */}
        {count > 0 && (
          <span className={`${s.reveal} ${on ? s.revealOn : ""}`} aria-hidden="true">
            <span className={`${s.revealIn} ${s.grid} ${on ? s.gridOn : ""}`} style={{ gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}>
              {own.map((post, i) => (
                <span
                  key={post.id}
                  className={s.cell}
                  style={{ transitionDelay: on ? `${0.08 + (i % 3) * 0.03 + Math.floor(i / 3) * 0.04}s` : "0s" }}
                  onPointerEnter={() => setPlay(i)}
                >
                  {near && <Post post={post} play={on && play === i} />}
                  {post.kind !== "photo" && <Mark kind={post.kind} />}
                </span>
              ))}
            </span>
          </span>
        )}
      </span>

      <span className={s.name}>{a.name}</span>
      <span className={s.handle}>
        @{a.handle} <i aria-hidden="true">↗</i>
      </span>
    </a>
  );
}

/** One post from the account's own feed: its picture, and a video playing while it's pointed at
 *  (a video Instagram gives without a cover shows its own first frame). */
function Post({ post, play }: { post: FeedPost; play: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (play) v.play().catch(() => {});
    else v.pause();
  }, [play]);
  return (
    <>
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={s.media} src={post.image} alt="" draggable={false} loading="lazy" referrerPolicy="no-referrer" />
      )}
      {post.video && (
        <video
          ref={videoRef}
          className={`${s.media} ${play || !post.image ? s.mediaOn : s.mediaOff}`}
          src={post.image ? post.video : `${post.video}#t=0.1`}
          poster={post.image}
          muted
          loop
          playsInline
          preload={post.image ? "none" : "metadata"}
        />
      )}
    </>
  );
}

/** The mark Instagram puts in a tile's corner: an album's stacked frames, or a reel's clapper. */
function Mark({ kind }: { kind: "album" | "reel" }) {
  return (
    <svg className={s.mark} viewBox="0 0 24 24" aria-hidden="true">
      {kind === "album" ? (
        <path d="M8 4.5h9.5A2.5 2.5 0 0 1 20 7v9.5M5.5 7.5h9A1.5 1.5 0 0 1 16 9v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 18V9a1.5 1.5 0 0 1 1.5-1.5Z" />
      ) : (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
          <path d="M3.5 8.5h17M9 3.5l3 5M14.5 3.5l3 5M10.5 12v5l4.2-2.5Z" />
        </>
      )}
    </svg>
  );
}
