"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform, type Transition, type Variants } from "framer-motion";
import { EASE, FilmStill } from "./_shared/chrome";
import { posterFor, type Project } from "./_shared/data";
import Footer from "./_shared/footer";
import Story from "./story";
import Theatre, { type Rect } from "./theatre";
import { useHeavyScroll } from "./heavy";
import d from "./detail.module.css";

// ===========================================================================
// A FILM'S PAGE — slides up over the open file. It scrolls on its own, and
// everything on it is tied to that scroll (smoothed by a spring, so even a
// notchy mouse wheel moves it like film through a gate):
//   · the cover: black above, paper below, and the film's card standing in
//     the middle across the two — its still for a cover, its category and
//     name set on it. Behind it on the black, the film's words in big faint
//     rows that slide apart as you scroll; along the paper, a slow ticker.
//     The card lifts and settles back a touch as you go;
//   · a round cue that bobs, fades as you go, and takes you down to the case;
//   · the case (story.tsx): client, task, solution;
//   · then the footer (_shared/footer.tsx). Each section simply follows the
//     last as you scroll: no edge dragging it up, nothing sinking back.
// (The behind-the-scenes screen that came after the case — the film in an old
// television's curved glass — is kept in ./_archive/bts-screen.tsx.)
// Opened from the line, the page doesn't slide up: the card stays exactly
// where it was and the page is built around it — the line falls away into
// the black, the paper rises from the foot of the screen to the card's
// waist, the words come up behind. The card never moves or changes size. Opened from "Next film", it slides up over the last.
// The band's Back (or Esc) lets the page slide down again: it has no back
// button of its own.
// ===========================================================================

const IN: Transition = { type: "spring", stiffness: 70, damping: 17, mass: 1 };
const OUT: Transition = { duration: 0.6, ease: [0.7, 0, 0.84, 0] };
const SMOOTH = { stiffness: 140, damping: 30, mass: 0.6 }; // how the scroll-tied motion follows the scroll
const ROWS = 5; // rows of words behind the card

/** How the sheet leaves: down out of sight when closed; held in place while
    the next film's page slides up over it. */
const SHEET: Variants = {
  hidden: { y: "100%" },
  shown: { y: 0, transition: IN },
  gone: (mode: "close" | "next") => (mode === "next" ? { y: 0, transition: { duration: 1.2 } } : { y: "100%", transition: OUT }),
};

export default function Detail({
  films,
  k,
  label,
  band,
  layer,
  rect,
  fromLine,
  reduce,
}: {
  films: Project[];
  k: number;
  label: string;
  band: number;
  /** stacking: each new page slides up over the last */
  layer: number;
  /** the front card's picture on screen: the cover card takes exactly its size and place */
  rect: DOMRect | null;
  /** opened from the line (the page builds around the card), or from "Next film" (it slides up) */
  fromLine: boolean;
  reduce: boolean;
  /** (no longer used: the band's Back, or Esc, closes the page) */
  onClose?: () => void;
  /** (no longer used: the page ends on the footer, no next film) */
  onNext?: () => void;
  /** (no longer used: behind the scenes is archived, ./_archive/bts-screen.tsx) */
  onPlay?: (film: Project, el: HTMLElement) => void;
}) {
  const film = films[k];
  const still = posterFor(film);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);

  // the cover: the rows slide apart, the card lifts and settles back
  const { scrollYProgress: heroRaw } = useScroll({ container: scrollRef, target: heroRef, offset: ["start start", "end start"] });
  const hero = useSpring(heroRaw, SMOOTH);
  const rowLeft = useTransform(hero, [0, 1], ["0%", "-22%"]);
  const rowRight = useTransform(hero, [0, 1], ["-12%", "10%"]);
  const cardY = useTransform(hero, [0, 1], ["0%", "-16%"]);
  const cueFade = useTransform(hero, [0, 0.15], [1, 0]);

  // the cover card is the clicked card: same size, same place, never resized
  const anchored = fromLine && !!rect && !reduce;
  const [box] = useState(() => rect); // the card's rect at the moment of the click, kept
  const coverBox = box
    ? { left: box.left, top: box.top - band, width: box.width, height: box.height, marginLeft: 0 }
    : undefined;

  // the film, played in its own cover: the card grows into a screen across the hero
  const coverRef = useRef<HTMLDivElement>(null);
  const [theatre, setTheatre] = useState<{ from: Rect; to: Rect; closing: boolean } | null>(null);
  const openFilm = () => {
    const heroEl = heroRef.current;
    const card = coverRef.current;
    const box = scrollRef.current;
    if (!heroEl || !card || theatre) return;
    box?.scrollTo({ top: 0, behavior: "smooth" });
    const h = heroEl.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const W = heroEl.clientWidth;
    const H = heroEl.clientHeight;
    const width = Math.min(W * (W < 700 ? 0.94 : 0.84), H * 0.72 * (16 / 9));
    const height = width * (9 / 16);
    setTheatre({
      from: { left: c.left - h.left, top: c.top - h.top, width: c.width, height: c.height },
      to: { left: (W - width) / 2, top: Math.max(16, (H - height - 60) / 2), width, height },
      closing: false,
    });
  };
  const closeFilm = useCallback(() => setTheatre((th) => (th && !th.closing ? { ...th, closing: true } : th)), []);
  // scrolling on down the page closes the film
  useEffect(() => heroRaw.on("change", (v) => v > 0.3 && closeFilm()), [heroRaw, closeFilm]);

  // the page has weight: the wheel sets where it's going, it glides there
  useHeavyScroll(scrollRef, reduce);

  // keyboard scrolling lands on the page
  useEffect(() => {
    scrollRef.current?.focus({ preventScroll: true });
  }, []);

  const toCase = () => {
    const box = scrollRef.current;
    const el = caseRef.current;
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  };

  const words = film.title.toUpperCase().split(" ");
  const starts = words.map((_, i) => words.slice(0, i).join("").length);
  const phrase = [label, film.client, film.title, film.year].filter(Boolean).join(". ") + ". ";
  const tick = ["New film", film.title, film.client, label, film.year, film.duration].filter(Boolean).join(" · ") + " · ";

  return (
    <motion.section
      className={`${d.sheet} ${anchored ? d.anchored : ""}`}
      style={{ top: band, zIndex: 5 + layer }}
      role="dialog"
      aria-label={film.title}
      variants={SHEET}
      initial={reduce || anchored ? false : "hidden"}
      animate="shown"
      exit="gone"
    >
      <div ref={scrollRef} className={d.scroll} tabIndex={-1}>
        {/* ================= the cover ================= */}
        <header ref={heroRef} className={d.hero}>
          {/* black above, with the film's words in faint rows behind the card */}
          <motion.div
            className={d.night}
            initial={{ opacity: anchored ? 0 : 1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.2 }}
            aria-hidden="true"
          >
            {Array.from({ length: ROWS }, (_, i) => (
              <motion.div
                key={i}
                className={d.row}
                style={{ marginLeft: `${-((i * 17) % 40)}%`, ...(reduce ? {} : { x: i % 2 ? rowRight : rowLeft }) }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.4, ease: EASE, delay: reduce ? 0 : 0.35 + i * 0.07 }}
              >
                {phrase.repeat(4)}
              </motion.div>
            ))}
          </motion.div>

          {/* the paper half of the cover: rises from the foot of the screen to the card's waist */}
          <motion.div
            className={d.dawn}
            initial={{ y: anchored ? "100%" : "0%" }}
            animate={{ y: "0%" }}
            transition={{ type: "spring", stiffness: 60, damping: 16, mass: 1, delay: 0.15 }}
            aria-hidden="true"
          />

          {/* along the top of the paper, a slow ticker */}
          <motion.div
            className={d.ticker}
            initial={{ opacity: anchored ? 0 : 1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.8 }}
            aria-hidden="true"
          >
            <div className={d.tickerTrack}>
              <span>{tick.repeat(4)}</span>
              <span>{tick.repeat(4)}</span>
            </div>
          </motion.div>

          {/* the card, across the two */}
          <motion.div
            ref={coverRef}
            className={d.coverWrap}
            style={{ ...(reduce ? coverBox : { ...coverBox, y: cardY }), visibility: theatre ? "hidden" : "visible" }}
          >
            <motion.div
              className={d.cover}
              onClick={openFilm}
              role="button"
              tabIndex={0}
              aria-label={`Play ${film.title}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openFilm();
                }
              }}
              initial={reduce || anchored ? false : { y: 90, opacity: 0, rotate: -1.5 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 60, damping: 15, delay: 0.25 }}
            >
              <FilmStill film={film} className={d.coverImg} />
              <span className={d.coverShade} aria-hidden="true" />
              <span className={d.coverType}>
                <motion.span
                  className={d.kicker}
                  initial={anchored ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, ease: EASE, delay: reduce ? 0 : 0.7 }}
                >
                  {label}
                </motion.span>
                <h2 className={d.title} aria-label={film.title}>
                  {words.map((w, wi) => (
                    <span key={wi} className={d.word} aria-hidden="true">
                      {[...w].map((ch, ci) => (
                        <motion.span
                          key={ci}
                          className={d.letter}
                          initial={reduce || anchored ? false : { y: "108%" }}
                          animate={{ y: "0%" }}
                          transition={{ duration: 1, ease: EASE, delay: 0.75 + (starts[wi] + ci) * 0.03 }}
                        >
                          {ch}
                        </motion.span>
                      ))}
                    </span>
                  ))}
                </h2>
                <motion.span
                  className={d.playFilm}
                  initial={anchored || reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, ease: EASE, delay: reduce ? 0 : 1.1 }}
                  aria-hidden="true"
                >
                  <i>
                    <svg viewBox="0 0 12 14">
                      <path d="M1 0l11 7-11 7z" />
                    </svg>
                  </i>
                  Play film
                </motion.span>
              </span>
            </motion.div>
          </motion.div>

          {theatre && (
            <Theatre
              src={film.film ?? film.src}
              poster={still}
              title={film.title}
              from={theatre.from}
              to={theatre.to}
              closing={theatre.closing}
              onClose={closeFilm}
              onClosed={() => setTheatre(null)}
            />
          )}

          <motion.button
            type="button"
            className={d.cue}
            onClick={toCase}
            style={reduce ? undefined : { opacity: cueFade }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18, delay: reduce ? 0 : 1.1 }}
            aria-label="Down to the case"
          >
            <span className={d.cueArrow} aria-hidden="true">
              ↓
            </span>
          </motion.button>
        </header>

        {/* ================= the case: client, task, solution ================= */}
        <motion.div ref={caseRef} className={d.paper}>
          <Story film={film} root={scrollRef} reduce={reduce} />
        </motion.div>

        {/* ================= the footer ================= */}
        <Footer room="16x9" />
      </div>
    </motion.section>
  );
}
