"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
import { EASE, FilmStill } from "../_shared/chrome";
import { posterFor, type Project } from "../_shared/data";
import ScreenBar from "./screen-bar";
import d from "./bts-screen.module.css";

// ===========================================================================
// BEHIND THE SCENES — archived from a film's page (detail.tsx), where it came
// after the case. The film in an old television's curved glass, growing into
// place as you reach it while the picture settles inside, and "Watch behind the
// scenes" over it: press it and the behind-the-scenes film (film.bts, else the
// film itself) plays in the glass, with its bar under it (screen-bar.tsx).
// To bring it back, render <BtsScreen film={film} root={scrollRef} reduce={reduce} />
// after <Story /> in detail.tsx.
// ===========================================================================

const SMOOTH = { stiffness: 140, damping: 30, mass: 0.6 }; // how the scroll-tied motion follows the scroll

export default function BtsScreen({ film, root, reduce }: { film: Project; root: RefObject<HTMLElement | null>; reduce: boolean }) {
  const still = posterFor(film);
  const screenRef = useRef<HTMLDivElement>(null);

  // the screen: grows into place as it comes up the page
  const { scrollYProgress: screenRaw } = useScroll({ container: root, target: screenRef, offset: ["start end", "center center"] });
  const screen = useSpring(screenRaw, SMOOTH);
  const screenScale = useTransform(screen, [0, 1], [0.76, 1]);
  const screenY = useTransform(screen, [0, 1], ["10%", "0%"]);
  const pictureScale = useTransform(screen, [0, 1], [1.4, 1.04]);
  const watchFade = useTransform(screen, [0.55, 1], [0, 1]);
  const watchScale = useTransform(screen, [0.55, 1], [0.7, 1]);

  // behind the scenes plays in the curved screen itself, in its own shape
  const btsVideo = useRef<HTMLVideoElement>(null);
  const [bts, setBts] = useState(false);
  const screenInView = useInView(screenRef, { root, amount: 0.2 });
  useEffect(() => {
    if (!screenInView) btsVideo.current?.pause();
  }, [screenInView]);
  const pressScreen = () => {
    if (!bts) return setBts(true);
    const v = btsVideo.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div ref={screenRef} className={d.screenWrap}>
      {/* the old television's glass: a rounded rectangle that bulges a little on every side */}
      <svg className={d.defs} aria-hidden="true">
        <defs>
          <clipPath id="tv-glass" clipPathUnits="objectBoundingBox">
            <path d="M0.045 0.018 Q0.5 -0.018 0.955 0.018 Q0.997 0.022 0.99 0.09 Q1.01 0.5 0.99 0.91 Q0.997 0.978 0.955 0.982 Q0.5 1.018 0.045 0.982 Q0.003 0.978 0.01 0.91 Q-0.01 0.5 0.01 0.09 Q0.003 0.022 0.045 0.018 Z" />
          </clipPath>
        </defs>
      </svg>
      <motion.button
        type="button"
        className={d.screen}
        style={reduce ? undefined : { scale: screenScale, y: screenY }}
        onClick={pressScreen}
        aria-label={bts ? `Pause or play: ${film.title}, behind the scenes` : `Watch behind the scenes: ${film.title}`}
      >
        <span className={d.glass}>
          <motion.span className={d.picture} style={reduce ? undefined : { scale: pictureScale }}>
            <FilmStill film={film} />
          </motion.span>
          {/* the film itself, in the glass */}
          <AnimatePresence>
            {bts && (
              <motion.video
                key="bts"
                ref={btsVideo}
                className={d.btsVideo}
                src={film.bts ?? film.src}
                poster={still}
                autoPlay
                playsInline
                preload="auto"
                onCanPlay={(e) => {
                  const v = e.currentTarget;
                  if (v.paused)
                    v.play().catch(() => {
                      v.muted = true;
                      v.play().catch(() => {});
                    });
                }}
                onEnded={() => setBts(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.8, ease: EASE } }}
                exit={{ opacity: 0, transition: { duration: 0.5, ease: EASE } }}
              />
            )}
          </AnimatePresence>
          <span className={d.vignette} aria-hidden="true" />
          <span className={d.sheen} aria-hidden="true" />
        </span>
        {/* in the brand's own colours: a paper disc, an ink play mark, paper type,
            and the live dot from the band's clock */}
        <motion.span
          className={`${d.watch} ${bts ? d.watchAway : ""}`}
          style={reduce ? undefined : { opacity: watchFade, scale: watchScale }}
          aria-hidden="true"
        >
          <span className={d.playDisc}>
            <svg className={d.play} viewBox="0 0 24 28">
              <path d="M3 2.2 Q3 0.6 4.4 1.4 L22 12.4 Q23.4 14 22 15.6 L4.4 26.6 Q3 27.4 3 25.8 Z" />
            </svg>
          </span>
          <span className={d.action}>
            <i className={d.dot} /> Action
          </span>
          <span className={d.watchLabel}>Watch behind the scenes</span>
        </motion.span>
      </motion.button>
      <ScreenBar video={btsVideo} open={bts} onClose={() => setBts(false)} />
    </div>
  );
}
