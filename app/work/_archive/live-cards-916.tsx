"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView, type Transition, type Variants } from "framer-motion";
import { EASE } from "../_shared/chrome";
import { ACCOUNTS, instagramOf, profileEmbed, type Account } from "../_shared/data";
import s from "./live-cards.module.css";

// ===========================================================================
// WORK, 9x16 — the opening: the accounts we run. "Made for the scroll." over
// the accounts, each a black card with a slim 9:16 frame inset in it, outlined
// in a hairline, holding the brand's logo at its centre (its Instagram picture,
// in a circle) and its followers and posts at the foot; name and handle
// underneath. Three to a row (two on a phone), each card rising into place as
// it comes into view.
//
// Point at one and the card lifts, its edge catches the light, and the account's
// own Instagram feed, as it is right now (Instagram's profile embed, read live
// each time the page opens), wipes up in its frame over the logo, "Live" at its
// top and "Open on Instagram" at its foot. Click it and the account opens on
// Instagram, in a new tab. The feed itself isn't touched: it's for looking at,
// the click takes you to the real thing. On a phone, where nothing is pointed
// at, a card shows its feed while it's well in view.
// Only real accounts are shown (demo ones have no feed to show). The phones
// this opened on before are kept in ./_archive/live-phones-916.tsx.
// ===========================================================================

const LIVE = ACCOUNTS.filter((a) => !a.demo);
/** the feed's own size inside the frame, scaled to fit it (Instagram lays the embed out at this width) */
const FEED_W = 360;
const FEED_H = 640;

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

const RISE: Transition = { type: "spring", stiffness: 80, damping: 17, mass: 1 };
const HEAD: Variants = { out: {}, in: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } };
const LINE: Variants = { out: { y: "110%" }, in: { y: "0%", transition: { duration: 1.3, ease: EASE } } };
const FADE: Variants = { out: { opacity: 0, y: 10 }, in: { opacity: 1, y: 0, transition: { duration: 1, ease: EASE } } };

export default function Live916({ reduce }: { reduce: boolean }) {
  return (
    <section className={s.hero} aria-labelledby="live-title">
      <span className={s.light} aria-hidden="true" />

      <motion.header className={s.head} variants={HEAD} initial={reduce ? false : "out"} animate="in">
        <motion.p className={s.eyebrow} variants={FADE}>
          <span className={s.no}>01</span>
          <i className={s.rule} aria-hidden="true" />
          <span>The accounts we run</span>
          <span className={s.live}>
            <i className={s.dot} aria-hidden="true" /> Live
          </span>
        </motion.p>
        <h1 id="live-title" className={s.title}>
          <span className={s.mask}>
            <motion.span className={s.word} variants={LINE}>
              Made for
            </motion.span>
          </span>{" "}
          <span className={s.mask}>
            <motion.span className={s.word} variants={LINE}>
              the scroll.
            </motion.span>
          </span>
        </h1>
        <motion.p className={s.lede} variants={FADE}>
          Vertical films, reels and series for the screen in every hand. These are the accounts we run: point at one to see its
          feed as it is right now, open it to see it on Instagram.
        </motion.p>
      </motion.header>

      <ul className={s.row}>
        {LIVE.map((a, i) => (
          <motion.li
            key={a.handle}
            initial={reduce ? false : { opacity: 0, y: 70, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ ...RISE, delay: 0.4 + (i % 3) * 0.09 }}
          >
            <Card account={a} />
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

/** One account: a black card, its logo in the frame; pointed at, its live feed comes up in the frame. */
function Card({ account: a }: { account: Account }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  // the feed scaled to the frame (0 until the frame's been measured)
  const [k, setK] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [pointed, setPointed] = useState(false);
  // on a phone (nothing to point with), the feed shows while the card is well in view
  const touch = !usePoints();
  const inView = useInView(ref, { amount: 0.6 });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / FEED_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const on = pointed || (touch && inView);

  return (
    <a
      ref={ref}
      className={`${s.item} ${on ? s.itemOn : ""}`}
      href={instagramOf(a)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${a.name} on Instagram (@${a.handle}), opens in a new tab`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPointed(false)}
      onFocus={() => setPointed(true)}
      onBlur={() => setPointed(false)}
    >
      <span ref={frameRef} className={s.frame}>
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

        {/* the live feed: it wipes up from the foot of the frame, over the logo */}
        <span className={`${s.feedWrap} ${on ? s.feedOn : ""}`} aria-hidden="true">
          <span className={`${s.wait} ${loaded ? s.waitGone : ""}`}>
            <i className={s.dot} /> Loading the feed
          </span>
          {k > 0 && (
            <iframe
              className={`${s.feed} ${loaded ? s.feedIn : ""}`}
              src={profileEmbed(a.handle)}
              title={`${a.name}'s latest posts on Instagram`}
              width={FEED_W}
              height={FEED_H}
              loading="lazy"
              scrolling="no"
              tabIndex={-1}
              style={{ transform: `scale(${k})` }}
              onLoad={() => setLoaded(true)}
            />
          )}
          <span className={s.tag}>
            <i className={s.dot} /> Live
          </span>
          <span className={s.open}>
            Open on Instagram <i>↗</i>
          </span>
        </span>
      </span>

      <span className={s.name}>{a.name}</span>
      <span className={s.handle}>
        @{a.handle} <i aria-hidden="true">↗</i>
      </span>
    </a>
  );
}
