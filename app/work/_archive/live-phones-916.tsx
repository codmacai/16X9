"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, type Transition, type Variants } from "framer-motion";
import { EASE } from "../_shared/chrome";
import { ACCOUNTS, instagramOf, profileEmbed, type Account } from "../_shared/data";
import s from "./live-phones.module.css";

// ===========================================================================
// WORK, 9x16 — the opening: the accounts we run, live. "Made for the scroll."
// over a line of phones in the dark, each one showing an account's own
// Instagram feed as it is right now (Instagram's profile embed, read live
// each time the page opens): its picture, its counts and its latest posts.
// Each phone is a black bezel round the feed, the room's light falling on it
// from above and its shadow on the floor; over it, its number and a red
// "Live" dot that breathes; under it, the account's name and handle.
//
// The phones rise into place one after another as the page opens. Point at
// one and it lifts toward you, its edge catches the light and "Open on
// Instagram" comes up at the foot of its screen; click it (anywhere on it) and
// the account opens on Instagram, in a new tab. The feeds themselves aren't
// touched: they're for looking at, the click takes you to the real thing.
//
// More phones than fit go on sideways: swipe, scroll sideways, or use the
// arrows at the line's foot, where a hairline fills as you go.
// Only real accounts are shown (demo ones have no feed to show).
// ===========================================================================

const LIVE = ACCOUNTS.filter((a) => !a.demo);
/** the feed's own size inside the phone, scaled to fit it (Instagram lays the embed out at this width) */
const FEED_W = 360;
const FEED_H = 640;
const pad2 = (n: number) => String(n).padStart(2, "0");

const RISE: Transition = { type: "spring", stiffness: 70, damping: 16, mass: 1 };
const HEAD: Variants = { out: {}, in: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } };
const LINE: Variants = { out: { y: "110%" }, in: { y: "0%", transition: { duration: 1.3, ease: EASE } } };
const FADE: Variants = { out: { opacity: 0, y: 10 }, in: { opacity: 1, y: 0, transition: { duration: 1, ease: EASE } } };

export default function Live916({ reduce }: { reduce: boolean }) {
  const railRef = useRef<HTMLUListElement>(null);
  // how far along the line is, and whether there's more of it either way
  const [line, setLine] = useState({ p: 0, back: false, on: false });
  const measure = useCallback(() => {
    const r = railRef.current;
    if (!r) return;
    const max = r.scrollWidth - r.clientWidth;
    setLine({ p: max > 1 ? r.scrollLeft / max : 1, back: r.scrollLeft > 1, on: r.scrollLeft < max - 1 });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);
  const step = (d: 1 | -1) => {
    const r = railRef.current;
    const item = r?.querySelector("li");
    if (!r || !item) return;
    const gap = parseFloat(getComputedStyle(r).columnGap) || 0;
    r.scrollBy({ left: d * (item.getBoundingClientRect().width + gap), behavior: reduce ? "auto" : "smooth" });
  };
  const fits = !line.back && !line.on;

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
          Vertical films, reels and series for the screen in every hand. These are the accounts we run, as they are right now:
          open one to see it on Instagram.
        </motion.p>
      </motion.header>

      <ul ref={railRef} className={s.rail} onScroll={measure}>
        {LIVE.map((a, i) => (
          <li key={a.handle}>
            <Phone account={a} i={i} reduce={reduce} />
          </li>
        ))}
      </ul>

      <div className={`${s.foot} ${fits ? s.footFits : ""}`}>
        <span className={s.count}>
          {pad2(LIVE.length)} <i>accounts, live</i>
        </span>
        <span className={s.track} aria-hidden="true">
          <b style={{ scale: `${Math.max(0.08, line.p)} 1` }} />
        </span>
        <span className={s.arrows}>
          <button type="button" className={s.arrow} onClick={() => step(-1)} disabled={!line.back} aria-label="The accounts before">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <button type="button" className={s.arrow} onClick={() => step(1)} disabled={!line.on} aria-label="More accounts">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </span>
      </div>
    </section>
  );
}

/** One account: a phone showing its live feed; the whole of it opens the account on Instagram. */
function Phone({ account: a, i, reduce }: { account: Account; i: number; reduce: boolean }) {
  const screenRef = useRef<HTMLSpanElement>(null);
  // the feed scaled to the screen (0 until the screen's been measured)
  const [k, setK] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / FEED_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <motion.a
      className={s.item}
      href={instagramOf(a)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${a.name} on Instagram (@${a.handle}), opens in a new tab`}
      initial={reduce ? false : { opacity: 0, y: 90, rotateX: 14 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ ...RISE, delay: 0.55 + i * 0.09 }}
    >
      <span className={s.top} aria-hidden="true">
        <span className={s.no}>{pad2(i + 1)}</span>
        <span className={s.live}>
          <i className={s.dot} /> Live
        </span>
      </span>

      <span className={s.phone}>
        <span ref={screenRef} className={s.screen}>
          {/* until the feed is in: the account's logo, or its name */}
          <span className={s.wait} aria-hidden="true">
            {a.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.logo} alt="" draggable={false} />
            ) : (
              <b>{a.name}</b>
            )}
            <i>@{a.handle}</i>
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
              aria-hidden="true"
              style={{ transform: `scale(${k})` }}
              onLoad={() => setLoaded(true)}
            />
          )}
          <span className={s.open} aria-hidden="true">
            Open on Instagram <i>↗</i>
          </span>
          <span className={s.glass} aria-hidden="true" />
        </span>
      </span>

      <span className={s.name}>{a.name}</span>
      <span className={s.handle}>
        @{a.handle} <i aria-hidden="true">↗</i>
      </span>
    </motion.a>
  );
}
