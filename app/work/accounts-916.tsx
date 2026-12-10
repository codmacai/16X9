"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView, type Transition } from "framer-motion";
import { ACCOUNTS, instagramOf, profileEmbed, type Account } from "./_shared/data";
import type { FeedPost } from "./_shared/instagram";
import SectionLabel from "./section-label";
import s from "./accounts-916.module.css";

// ===========================================================================
// WORK, 9x16 — the accounts we run, rising as a sheet over the opening
// (intro-916.tsx) as the page scrolls. Each account is a black card with a
// slim 9:16 frame inset in it, outlined in a hairline, holding the brand's
// logo at rest (its Instagram picture, in a circle; its name until we have
// it); name and handle underneath. Three to a row, as wide as the services
// under them (services-916.tsx); two on a tablet, one on a phone. Each card
// rises into place as it comes into view.
//
// Point at a card and it lifts, its edge lights, and the account's own feed,
// as it is on Instagram right now, wipes up in its frame over the logo; it
// goes back down when the pointer leaves. On a phone, where nothing is pointed
// at, a card shows its feed while it's well in view. Only the account's real
// posts are ever shown — never clips standing in for them. A click anywhere on
// the card opens the account on Instagram, in a new tab (the feed itself isn't
// touched: it's for looking at).
//
// The feed comes one of two ways (loaded as the card comes near, so it's
// ready when pointed at):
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
// ===========================================================================

const SHOWN = ACCOUNTS.filter((a) => !a.demo);
const MAX = 12; // four rows of three, in Instagram's 3:4 tiles, fill a 9:16 frame exactly
const ROWS = 4;
/** Instagram's embed of an account is laid out at this size (9:16), then scaled to the frame */
const EMBED_W = 360;
const EMBED_H = 640;

const RISE: Transition = { type: "spring", stiffness: 80, damping: 17, mass: 1 };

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
  return (
    <section id="accounts" className={`${s.sheet} ${reduce ? "" : s.over}`} aria-labelledby="accounts-title">
      <SectionLabel no="01" id="accounts-title" reduce={reduce}>
        The accounts we run
      </SectionLabel>
      <ul className={s.row}>
        {SHOWN.map((a, i) => (
          <motion.li
            key={a.handle}
            initial={reduce ? false : { opacity: 0, y: 70, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ ...RISE, delay: (i % 6) * 0.07 }}
          >
            <Card account={a} feed={feeds[a.handle]} />
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

/** One account: a black card, its frame filled with the grid of its posts and nothing else. */
function Card({ account: a, feed }: { account: Account; feed?: FeedPost[] }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [pointed, setPointed] = useState(false);
  // on a phone (nothing to point with), a card is "pointed at" while it's well in view
  const touch = !usePoints();
  const inView = useInView(ref, { amount: 0.6 });
  const on = pointed || (touch && inView);
  // the feed is brought in as the card comes near (and kept), so it's ready when the card is pointed at
  const near = useInView(ref, { once: true, amount: 0.15 });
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
        {count === 0 && near && scale > 0 && (
          <span className={`${s.embedWrap} ${on && loaded ? s.embedOn : ""}`} aria-hidden="true">
            <iframe
              className={s.embed}
              src={profileEmbed(a.handle)}
              title={`${a.name}'s feed on Instagram`}
              width={EMBED_W}
              height={EMBED_H}
              loading="lazy"
              scrolling="no"
              tabIndex={-1}
              style={{ transform: `scale(${scale})` }}
              onLoad={() => setLoaded(true)}
            />
          </span>
        )}

        {/* or, once its feed comes through the API, its grid as Instagram has it and nothing else: it
            wipes up from the foot of the frame over the logo, and fills it (an account with fewer than
            twelve leaves the rest dark, as Instagram does) */}
        {count > 0 && (
          <span className={`${s.grid} ${on ? s.gridOn : ""}`} style={{ gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }} aria-hidden="true">
            {own.map((post, i) => (
              <span
                key={post.id}
                className={s.cell}
                style={{ transitionDelay: on ? `${0.25 + (i % 3) * 0.04 + Math.floor(i / 3) * 0.05}s` : "0s" }}
                onPointerEnter={() => setPlay(i)}
              >
                {near && <Post post={post} play={on && play === i} />}
                {post.kind !== "photo" && <Mark kind={post.kind} />}
              </span>
            ))}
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
