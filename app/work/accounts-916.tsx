"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView, type Transition } from "framer-motion";
import { ACCOUNTS, instagramOf, type Account } from "./_shared/data";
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
// The posts are each account's `reels` in data.ts: a reel on Instagram (its
// id, shown through Instagram's own embed of it) or a video we host.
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

export default function Accounts916({ reduce }: { reduce: boolean }) {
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
            <Card account={a} />
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

/** One account: a black card, its logo in the frame; pointed at, its posts fill the frame as a grid. */
function Card({ account: a }: { account: Account }) {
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
  const posts = (a.reels ?? []).slice(0, MAX);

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
        {posts.length > 0 && (
          <span
            className={`${s.grid} ${on ? s.gridOn : ""}`}
            style={{ gridTemplateRows: `repeat(${Math.ceil(posts.length / 3)}, minmax(0, 1fr))` }}
            aria-hidden="true"
          >
            {posts.map((r, i) => (
              <span
                key={i}
                className={s.cell}
                style={{ transitionDelay: on ? `${0.12 + (i % 3) * 0.05 + Math.floor(i / 3) * 0.07}s` : "0s" }}
                onPointerEnter={() => setPlay(i)}
              >
                {seen && <ReelMedia reel={r} live={on && play === i} play={on && play === i} />}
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
