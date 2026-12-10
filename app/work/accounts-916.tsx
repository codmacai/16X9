"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView, type Transition } from "framer-motion";
import { ACCOUNTS, instagramOf, type Account } from "./_shared/data";
import type { FeedPost } from "./_shared/instagram";
import ReelMedia from "./reel-media";
import SectionLabel from "./section-label";
import s from "./accounts-916.module.css";

// ===========================================================================
// WORK, 9x16 — the accounts we run, rising as a sheet over the opening
// (intro-916.tsx) as the page scrolls. Each account is a black card with a
// slim 9:16 frame inset in it, outlined in a hairline, holding the brand's
// logo at its centre (its Instagram picture, in a circle; its name, until
// there's a picture) and its followers and posts at the foot; name and
// handle underneath. All six in one row, as wide as the services under them
// (services-916.tsx), each two cards over one service card; three to a row on
// a tablet, two on a phone. Each card rises into place as it comes into view.
//
// Point at one and the card lifts and its edge lights, and the account's
// posts come up in its frame as a grid and nothing else — three across, as
// the app's Reels tab has them, filling the whole frame (nine fill it exactly;
// fewer stand taller). The post pointed at plays. A click anywhere on the card
// opens the account on Instagram, in a new tab. On a phone, where nothing is
// pointed at, a card shows its grid while it's well in view.
//
// The posts are the account's own feed on Instagram, its latest nine, read
// through Instagram's official API by the site's server (/api/instagram,
// _shared/instagram.ts: each account needs its token set). The pointed-at post,
// if it's a video, plays. Until an account's token is set (or if Instagram
// doesn't answer) its grid is its `reels` in data.ts instead: a reel on
// Instagram (shown through Instagram's own embed of it) or a video we host.
// Instagram's embed of a whole profile can't be used here: it brings its own
// header and only two rows of posts, and nothing in it can be cut to a grid.
// Only real accounts are shown (demo ones hold no account of ours).
// ===========================================================================

const SHOWN = ACCOUNTS.filter((a) => !a.demo);
const MAX = 9; // three rows of three fill a 9:16 frame exactly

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

/** One account: a black card, its logo in the frame; pointed at, its posts fill the frame as a grid. */
function Card({ account: a, feed }: { account: Account; feed?: FeedPost[] }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [pointed, setPointed] = useState(false);
  // on a phone (nothing to point with), the grid shows while the card is well in view
  const touch = !usePoints();
  const inView = useInView(ref, { amount: 0.6 });
  const on = pointed || (touch && inView);
  // the posts are brought in the first time the grid shows, and kept
  const [seen, setSeen] = useState(false);
  if (on && !seen) setSeen(true);
  // the post pointed at plays
  const [play, setPlay] = useState<number | null>(null);
  // its own feed from Instagram; until there is one, the posts listed for it
  const own = feed?.slice(0, MAX) ?? [];
  const listed = own.length ? [] : (a.reels ?? []).slice(0, MAX);
  const count = own.length || listed.length;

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
      <span className={s.frame}>
        {a.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.logo} src={a.logo} alt="" draggable={false} />
        ) : (
          <span className={`${s.logo} ${s.logoName}`} aria-hidden="true">
            {a.name}
          </span>
        )}
        {a.followers && (
          <span className={s.stats}>
            {a.followers} followers · {a.posts} posts
          </span>
        )}

        {/* the grid: it wipes up from the foot of the frame, over the logo, and fills it */}
        {count > 0 && (
          <span
            className={`${s.grid} ${on ? s.gridOn : ""}`}
            style={{ gridTemplateRows: `repeat(${Math.ceil(count / 3)}, minmax(0, 1fr))` }}
            aria-hidden="true"
          >
            {Array.from({ length: count }, (_, i) => (
              <span
                key={own[i]?.id ?? i}
                className={`${s.cell} ${own.length ? s.cellOwn : ""}`}
                style={{ transitionDelay: on ? `${0.12 + (i % 3) * 0.05 + Math.floor(i / 3) * 0.07}s` : "0s" }}
                onPointerEnter={() => setPlay(i)}
              >
                {seen &&
                  (own.length ? (
                    <Post post={own[i]} play={on && play === i} />
                  ) : (
                    <ReelMedia reel={listed[i]} live={on && play === i} play={on && play === i} />
                  ))}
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

/** One post from the account's own feed: its picture, and a video playing while it's pointed at. */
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.media} src={post.image} alt="" draggable={false} loading="lazy" referrerPolicy="no-referrer" />
      {post.video && (
        <video
          ref={videoRef}
          className={`${s.media} ${play ? s.mediaOn : s.mediaOff}`}
          src={post.video}
          poster={post.image}
          muted
          loop
          playsInline
          preload="none"
        />
      )}
    </>
  );
}
