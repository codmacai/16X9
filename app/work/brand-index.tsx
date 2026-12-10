"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useInView, useMotionValue, useScroll, useSpring, type MotionStyle, type Transition, type Variants } from "framer-motion";
import { EASE, EASE_CINE } from "./_shared/chrome";
import type { Project } from "./_shared/data";
import { brandsFrom, OPTICAL, pad2, reelOf, startMuted, type Brand } from "./brand-shared";
import FileView, { frontPicture } from "./file-view";
import type { Drawer } from "./file-view";
import f from "./file.module.css";
import s from "./brand.module.css";

// ===========================================================================
// BRAND FILMS — THE BRAND WALL. The room itself is the wall: six equal tiles
// from edge to edge of the screen, joined with no line between them, each
// playing its brand's own films under the brand's logo in its own colours —
// in black and white at rest, the films shifting a little against the pointer
// as if seen through windows, a fine grain over the whole wall.
// A brand with several films cuts from one to the next on its own beat, a
// fine bar under its name counting them through.
//
// The wall comes in like a sequence being cut together: each tile wipes up
// into place, its logo rising after it. Point at one and it takes the light:
// its film comes into colour, lifts and pushes in, its brand's colour glows from where the
// pointer is, its logo leans toward the pointer on a spring, and its name,
// the film now showing and its count come up at its foot — while the rest of
// the wall falls back into the dark. On a touch screen the light moves from
// brand to brand on its own. Click, and the tile flies, film and all, straight
// into the frame at the front of the brand's line of films, its logo going as
// it comes; it lands exactly where that film stands, and the brand's other
// films rise into the line round it (file-view.tsx) — one move, no cut.
//
// Every brand we've made films for is on the wall: those with their logo
// first, then those still without one, set in type by name until its file
// comes in (data.ts BRAND_LOGOS). Two ways through them:
//   · the queue (the default): six at a time. A small capsule floating at the
//     wall's foot, in the middle — back, which six of how many, on — (or the
//     arrow keys) turns it on to the next six: they wipe up over the last, one
//     after another across the wall from corner to corner, their films
//     settling into place and their logos rising after them, while the last
//     six drift on and go dark under them (back runs it all downward). The
//     count rolls over as it turns.
//   · the scrolled wall (/work?format=16x9&brands=scroll): the whole wall,
//     two rows to a screen, scrolled; each tile wipes in as it comes into
//     view, a hairline down the wall's edge filling as you go.
// ===========================================================================

type Opened = { label: string; no: string; films: Project[]; at: number };

const LEAN = { stiffness: 150, damping: 15, mass: 0.5 }; // the logo after the pointer
const LIGHT = { stiffness: 120, damping: 22, mass: 0.6 }; // the light after the pointer
const RISE: Transition = { type: "spring", stiffness: 80, damping: 15, mass: 1 };
const FLY: Transition = { duration: 0.95, ease: EASE_CINE }; // a tile into the front of its line
const LIVE_MS = 1100; // the films start once the wall has come in
const CUT_MS = 3800; // a brand with several films cuts to the next this often...
const CUT_STEP_MS = 650; // ...each tile on its own beat
const FEATURE_MS = 3400; // on a touch screen, the light moves on this often
const OPEN_MS = 950; // the tile has landed: the line comes up round it...
const LAND_MS = 420; // ...and the flown tile gives way to the film in front underneath
const LEAVE_MS = 420;
const maskOf = (src: string) => ({ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` });
// the light a tile takes on: its brand's colour, lifted where that colour is too deep to glow on black
const GLOW: Record<string, string> = {
  "/brands/rolls-royce.svg": "#8e74c4",
  "/brands/masdar.png": "#4f8fd0",
};

const noop = () => () => {};
const useFine = () => useSyncExternalStore(noop, () => window.matchMedia("(hover: hover) and (pointer: fine)").matches, () => true);
// a phone short of power or on saved data plays only the brand in the light
const useLowPower = () =>
  useSyncExternalStore(
    noop,
    () => {
      const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
      return !!nav.connection?.saveData || (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
    },
    () => false
  );

// the wall cut together: each tile wipes up into place, its logo rising after it. On to the next
// brands in the queue, the next six wipe up over the last (down, going back), one after another
// across the wall from corner to corner, their films settling into place and their logos rising after
// them, while the last six drift on and go dark under them.
/** how each tile moves: its place on the wall (0-5), which way the queue went, and whether it came in
 *  with the wall or on a turn of the queue */
type Cue = { i: number; dir: number; turn: boolean };
const delayOf = (i: number) => 0.2 + (i % 3) * 0.1 + Math.floor(i / 3) * 0.14;
// a turn of the queue sweeps the wall corner to corner, the way it's going
const sweepOf = (i: number, dir: number) => 0.06 * (dir > 0 ? (i % 3) + Math.floor(i / 3) : 2 - (i % 3) + (1 - Math.floor(i / 3)));
const tiles: Variants = {
  hidden: { clipPath: "inset(100% 0% 0% 0%)" },
  below: ({ dir }: Cue) => ({ clipPath: dir > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }),
  shown: ({ i, dir, turn }: Cue) => ({
    clipPath: "inset(0% 0% 0% 0%)",
    transition: turn ? { duration: 1.05, ease: EASE_CINE, delay: sweepOf(i, dir) } : { duration: 1.1, ease: EASE_CINE, delay: delayOf(i) },
  }),
  gone: { clipPath: "inset(0% 0% 0% 0%)" },
  away: ({ i }: Cue) => ({ opacity: 0, transition: { duration: 0.3, ease: EASE, delay: i * 0.025 } }),
};
const marks: Variants = {
  hidden: { opacity: 0, scale: 0.88, y: 30 },
  below: ({ dir }: Cue) => ({ opacity: 0, scale: 0.9, y: dir * 36 }),
  shown: ({ i, dir, turn }: Cue) => ({ opacity: 1, scale: 1, y: 0, transition: { ...RISE, delay: turn ? sweepOf(i, dir) + 0.42 : delayOf(i) + 0.45 } }),
  gone: ({ i, dir }: Cue) => ({ opacity: 0, scale: 0.96, y: -dir * 28, transition: { duration: 0.45, ease: EASE, delay: sweepOf(i, dir) * 0.6 } }),
  away: { opacity: 0, scale: 0.96, transition: { duration: 0.25, ease: EASE } },
};
// the films: on a turn, the next settle into place from the way the queue went; the last drift on
const depth: Variants = {
  hidden: { y: "0%", scale: 1 },
  below: ({ dir }: Cue) => ({ y: `${dir * 14}%`, scale: 1.12 }),
  shown: ({ i, dir, turn }: Cue) => ({ y: "0%", scale: 1, transition: turn ? { duration: 1.5, ease: EASE_CINE, delay: sweepOf(i, dir) } : { duration: 0 } }),
  gone: ({ i, dir }: Cue) => ({ y: `${-dir * 9}%`, scale: 1.04, transition: { duration: 1.3, ease: EASE_CINE, delay: sweepOf(i, dir) } }),
  away: {},
};
const dusk: Variants = {
  hidden: { opacity: 0 },
  below: { opacity: 0 },
  shown: { opacity: 0 },
  gone: ({ i, dir }: Cue) => ({ opacity: 0.85, transition: { duration: 1, ease: EASE, delay: sweepOf(i, dir) } }),
  away: { opacity: 0 },
};

const PER = 6; // brands on the wall at once, in the queue
const SWAP_MS = 1500; // a turn of the queue, until the last six are gone
const NAME_GLOW = "#d8cfc1"; // a brand without its logo yet takes a warm light

export default function BrandIndex({
  drawer,
  pool,
  start,
  reduce,
  onPlay,
  onCursor,
  onClosed,
}: {
  /** the Brand Films drawer */
  drawer: Drawer;
  /** every film in this format: a brand's other work (its TVCs) comes from here */
  pool: Project[];
  start: number;
  reduce: boolean;
  onPlay: (film: Project, el: HTMLElement) => void;
  onCursor: (label: string | null) => void;
  onClosed: (index: number) => void;
}) {
  const brands = useMemo(() => brandsFrom(drawer.films, pool), [drawer, pool]);
  const n = brands.length;
  const fine = useFine();
  const lowPower = useLowPower();
  // two ways through the brands: six at a time, on to the next six in the queue (the default), or the
  // whole wall, scrolled (/work?format=16x9&brands=scroll)
  const scroll = useSearchParams().get("brands") === "scroll";

  const [hover, setHover] = useState<number | null>(null);
  const [feature, setFeature] = useState<number | null>(null); // the brand in the light on a touch screen
  const [opened, setOpened] = useState<Opened | null>(null);
  const [opening, setOpening] = useState<{ brand: Brand; at: number; rect: DOMRect; landed: boolean } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const up = opened === null && opening === null && !leaving;

  // the queue: which six are on the wall, which way it last went, and the six going under them
  const pages = Math.max(1, Math.ceil(n / PER));
  const [view, setView] = useState({ page: 0, dir: 1, turn: 0 });
  const [gone, setGone] = useState<{ page: number; turn: number } | null>(null);
  // a page's brands: six in the queue's order, the last page filled from its start
  const pageOf = useCallback((page: number) => Array.from({ length: Math.min(PER, n) }, (_, i) => (page * PER + i) % n), [n]);
  const turning = useRef(false);
  const turn = useCallback(
    (d: 1 | -1) => {
      if (turning.current || pages < 2) return;
      turning.current = true;
      setHover(null);
      setFeature(null);
      setView((v) => {
        setGone({ page: v.page, turn: v.turn });
        return { page: (v.page + d + pages) % pages, dir: d, turn: v.turn + 1 };
      });
      window.setTimeout(
        () => {
          setGone(null);
          turning.current = false;
        },
        reduce ? 0 : SWAP_MS
      );
    },
    [pages, reduce]
  );

  // the films play once the wall is up, and stop while a brand's films are out over it
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setStarted(true), LIVE_MS);
    return () => window.clearTimeout(t);
  }, [reduce]);
  const playing = started && up;
  const onWall = scroll ? null : pageOf(view.page);
  // the tile in the light: the one pointed at; on a touch screen (in the queue), the one the light has moved to
  const spot = up ? (hover ?? (!fine && started && onWall ? (feature ?? onWall[0]) : null)) : null;

  // on a touch screen, the light moves from brand to brand on the wall on its own
  useEffect(() => {
    if (fine || !playing || !onWall || onWall.length < 2) return;
    const id = window.setInterval(
      () => setFeature((k) => onWall[(Math.max(0, onWall.indexOf(k ?? onWall[0])) + 1) % onWall.length]),
      FEATURE_MS
    );
    return () => window.clearInterval(id);
  }, [fine, playing, onWall]);

  const live = useRef({ busy: false, leaving: false });
  useEffect(() => {
    live.current.busy = !up;
    live.current.leaving = leaving;
  }, [up, leaving]);

  const leave = useCallback(() => {
    if (live.current.leaving) return;
    live.current.leaving = true;
    setLeaving(true);
    setHover(null);
    onCursor(null);
    window.setTimeout(() => onClosed(start), reduce ? 0 : LEAVE_MS);
  }, [onClosed, onCursor, reduce, start, setHover]);

  // Esc (and the band's Back) closes the wall — unless a brand is open: its line takes that one.
  // In the queue, the arrow keys go on to the next brands and back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (live.current.busy || document.body.style.overflow === "hidden") return;
      if (e.key === "Escape") leave();
      else if (!scroll && e.key === "ArrowRight") turn(1);
      else if (!scroll && e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave, scroll, turn]);

  // the light over the wall, after the pointer
  const lx = useMotionValue(-600);
  const ly = useMotionValue(-600);
  const lightX = useSpring(lx, LIGHT);
  const lightY = useSpring(ly, LIGHT);
  const [lit, setLit] = useState(false);
  // the films' depth: they shift a little against the pointer, as if seen through windows
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const depthX = useSpring(dx, LIGHT);
  const depthY = useSpring(dy, LIGHT);
  const follow = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    lx.set(e.clientX - r.left);
    ly.set(e.clientY - r.top);
    if (!reduce) {
      dx.set((e.clientX - r.left) / r.width - 0.5);
      dy.set((e.clientY - r.top) / r.height - 0.5);
    }
    if (!lit) setLit(true);
  };
  const unfollow = () => {
    setLit(false);
    dx.set(0);
    dy.set(0);
  };

  // into the brand: the tile flies, on the film it's showing, into the front of the brand's line;
  // once it's there the line comes up round it, and then it gives way to the film in front
  const enter = (k: number, at: number, el: HTMLElement) => {
    if (!up || turning.current) return;
    const b = brands[k];
    const open = () => setOpened({ label: b.name, no: pad2(k + 1), films: b.films, at });
    onCursor(null);
    if (reduce) return open();
    setOpening({ brand: b, at, rect: el.getBoundingClientRect(), landed: false });
    window.setTimeout(() => {
      open();
      setOpening((o) => (o ? { ...o, landed: true } : o));
      setHover(null);
    }, OPEN_MS);
    window.setTimeout(() => setOpening(null), OPEN_MS + LAND_MS);
  };

  const state = up ? "shown" : "away";
  /** one brand's place on the wall */
  const tileOf = (k: number, i: number, motionProps: Record<string, unknown>, still = false) => {
    const b = brands[k];
    return (
      <motion.li
        key={`${b.name}-${i}`}
        custom={{ i, dir: view.dir, turn: view.turn > 0 } satisfies Cue}
        variants={tiles}
        {...motionProps}
        className={spot === k && !still ? s.on : undefined}
        style={{ ["--glow" as string]: (b.logo && (GLOW[b.logo.src] ?? b.logo.hex)) ?? NAME_GLOW } as CSSProperties}
      >
        <Tile
          brand={b}
          k={k}
          cue={{ i, dir: view.dir, turn: view.turn > 0 }}
          // every brand's films run (the six going under the next keep theirs as they go dark); a
          // phone short of power runs only the one in the light
          playing={playing && (fine || !lowPower || spot === k)}
          // the scrolled wall holds many more than a screen: only those on screen run
          watch={scroll}
          tabbable={up && !still}
          reduce={reduce}
          onEnter={() => up && !turning.current && setHover(k)}
          onLeave={() => setHover((h) => (h === k ? null : h))}
          onOpen={(at, el) => enter(k, at, el)}
        />
      </motion.li>
    );
  };

  return (
    <>
      <div className={`${f.view} ${s.view} ${leaving ? s.viewLeave : ""}`} role="dialog" aria-modal="true" aria-label={`${drawer.label}: the brands`}>
        {/* the drawer (the way back is the band's Back, or Esc); the scrolled wall says how many */}
        <motion.div
          className={`${f.head} ${s.head}`}
          style={{ top: "var(--band)" }}
          initial={{ opacity: 0, y: -8 }}
          animate={up ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: up ? 0.9 : 0.25, delay: up ? 0.9 : 0, ease: EASE }}
        >
          <span className={f.drawer}>
            <i>{drawer.no}</i> {drawer.label}
          </span>
          {scroll && (
            <span className={s.total}>
              {pad2(n)} brands <i aria-hidden="true">↓</i>
            </span>
          )}
        </motion.div>

        <motion.div
          className={s.stage}
          style={{ "--px": depthX, "--py": depthY } as MotionStyle}
          onPointerMove={follow}
          onPointerLeave={unfollow}
        >
          {scroll ? (
            // the whole wall, two rows to a screen, scrolled; each tile wipes in as it comes into view
            <Scrolled>
              {(reach) => (
                <ul className={`${s.wall} ${s.wallScroll} ${spot !== null ? s.wallFocus : ""}`} onPointerLeave={() => setHover(null)}>
                  {brands.map((_, k) =>
                    // the first screen comes in as the wall does; after it, each row across from the left
                    tileOf(k, k < PER ? k : k % 3, {
                      initial: reduce ? false : "hidden",
                      animate: !up ? "away" : reduce || k < reach ? "shown" : "hidden",
                    })
                  )}
                </ul>
              )}
            </Scrolled>
          ) : (
            // the six on the wall, and on a turn the six going under them: one list, so the six going
            // are the same tiles that were on the wall, their films still running as they go dark
            (gone ? [gone, { page: view.page, turn: view.turn }] : [{ page: view.page, turn: view.turn }]).map((w) =>
              w.turn === view.turn ? (
                <ul key={`wall-${w.turn}`} className={`${s.wall} ${spot !== null ? s.wallFocus : ""}`} onPointerLeave={() => setHover(null)}>
                  {pageOf(w.page).map((k, i) => tileOf(k, i, { initial: reduce ? false : view.turn > 0 ? "below" : "hidden", animate: state }))}
                </ul>
              ) : (
                <ul key={`wall-${w.turn}`} className={`${s.wall} ${s.wallGone}`} aria-hidden="true">
                  {pageOf(w.page).map((k, i) => tileOf(k, i, { initial: false, animate: "gone" }, true))}
                </ul>
              )
            )
          )}
          {/* a soft light after the pointer, over the wall */}
          <motion.span className={`${s.light} ${lit && up ? s.lightOn : ""}`} style={{ x: lightX, y: lightY }} aria-hidden="true" />
          <span className={s.vignette} aria-hidden="true" />
          {/* the queue: the way through it, at the wall's foot */}
          {!scroll && pages > 1 && <Queue page={view.page} pages={pages} dir={view.dir} up={up} reduce={reduce} onTurn={turn} />}
        </motion.div>
      </div>

      {/* into the brand: the tile flies into the front of its line */}
      <AnimatePresence>
        {opening && <Opening key="opening" brand={opening.brand} at={opening.at} rect={opening.rect} landed={opening.landed} />}
      </AnimatePresence>

      {/* the brand's films, as the folders' line */}
      {opened && (
        <FileView
          key={opened.label}
          drawer={{ no: opened.no, label: opened.label, short: opened.label, films: opened.films, cat: drawer.cat }}
          start={opened.at}
          arrive={!reduce}
          reduce={reduce}
          onPlay={onPlay}
          onCursor={onCursor}
          onClosed={() => setOpened(null)}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// the scrolled wall: the tiles come in row by row as the wall is scrolled to
// them (measured from where they stand: a tile clipped shut never counts as
// in view to the browser), a hairline down its edge filling as it goes, and
// the way on at its foot until it has moved
// ---------------------------------------------------------------------------
function Scrolled({ children }: { children: (reach: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: ref });
  // how many tiles, in order, the wall has been scrolled to (they stay once they've come in)
  const [reach, setReach] = useState(0);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const line = el.scrollTop + el.clientHeight;
      let r = 0;
      for (const li of el.querySelectorAll<HTMLElement>(":scope > ul > li")) if (li.offsetTop + li.offsetHeight * 0.25 < line) r++;
      setReach((v) => Math.max(v, r));
      setMoved(el.scrollTop > 24);
    };
    const first = requestAnimationFrame(measure);
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(first);
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);
  return (
    <>
      <div ref={ref} className={s.scroller} data-lenis-prevent>
        {children(reach)}
      </div>
      <span className={s.track} aria-hidden="true">
        <motion.b style={{ scaleY: scrollYProgress }} />
      </span>
      <span className={`${s.cue} ${moved ? s.cueGone : ""}`} aria-hidden="true">
        Scroll for more brands <i />
      </span>
    </>
  );
}

// ---------------------------------------------------------------------------
// the way through the queue: a small capsule floating at the wall's foot, in
// the middle — back, which six of how many (the number rolling over as it
// turns), on. Nothing else: no words, no bars.
// ---------------------------------------------------------------------------
const ROLL: Variants = {
  below: (d: number) => ({ y: d > 0 ? "100%" : "-100%" }),
  in: { y: "0%", transition: { duration: 0.8, ease: EASE_CINE } },
  gone: (d: number) => ({ y: d > 0 ? "-100%" : "100%", transition: { duration: 0.8, ease: EASE_CINE } }),
};

function Queue({
  page,
  pages,
  dir,
  up,
  reduce,
  onTurn,
}: {
  page: number;
  pages: number;
  dir: number;
  /** the wall is up (not under a brand's films) */
  up: boolean;
  reduce: boolean;
  onTurn: (d: 1 | -1) => void;
}) {
  return (
    <motion.nav
      className={s.queue}
      aria-label="More brands"
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={up ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
      transition={{ duration: up ? 0.9 : 0.25, delay: up ? 1.1 : 0, ease: EASE }}
      style={{ pointerEvents: up ? "auto" : "none" }}
    >
      <button type="button" className={`${s.qArrow} ${s.qPrev}`} onClick={() => onTurn(-1)} aria-label="The brands before">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" />
        </svg>
      </button>
      <span className={s.qCount} aria-live="polite">
        <span className={s.qRoll}>
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.span key={page} custom={dir} variants={reduce ? undefined : ROLL} initial="below" animate="in" exit="gone">
              {pad2(page + 1)}
            </motion.span>
          </AnimatePresence>
        </span>
        <i>/ {pad2(pages)}</i>
      </span>
      <button type="button" className={`${s.qArrow} ${s.qNext}`} onClick={() => onTurn(1)} aria-label="The next brands">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </button>
    </motion.nav>
  );
}

// ---------------------------------------------------------------------------
// one tile: its brand's films, cut on its own beat, under its logo, in black
// and white at rest; in the light, the film comes into colour and lifts, the
// logo leans toward the pointer, and its cuts and count come up at its foot
// ---------------------------------------------------------------------------
function Tile({
  brand,
  k,
  cue,
  playing: running,
  watch,
  tabbable,
  reduce,
  onEnter,
  onLeave,
  onOpen,
}: {
  brand: Brand;
  k: number;
  /** how it moves with the wall (its place, which way the queue went) */
  cue: Cue;
  /** its films are running */
  playing: boolean;
  /** run them only while it's on screen */
  watch: boolean;
  tabbable: boolean;
  reduce: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onOpen: (at: number, el: HTMLElement) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reels = useMemo(() => brand.films.map(reelOf), [brand]);
  const n = reels.length;
  // on the scrolled wall its films run only while it's on screen; in the queue they start as it
  // comes, so they're running by the time it has wiped into place
  const seen = useInView(ref, { amount: 0.05 });
  const playing = running && (!watch || seen);

  // the film showing: a brand with several cuts from one to the next on its own beat
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing || n < 2) return;
    let id = 0;
    const t = window.setTimeout(() => {
      setAt((i) => (i + 1) % n);
      id = window.setInterval(() => setAt((i) => (i + 1) % n), CUT_MS);
    }, CUT_MS + k * CUT_STEP_MS);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [playing, n, k]);
  // the one showing, and the next already running out of sight, so a cut lands on a playing film
  // (keyed by file: the next becomes the one showing without reloading)
  const shown = [at, (at + 1) % n].filter((j, i, a) => a.indexOf(j) === i);

  // the logo leans toward the pointer
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, LEAN);
  const y = useSpring(my, LEAN);
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    // where the brand's colour glows from
    e.currentTarget.style.setProperty("--x", `${(px * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty("--y", `${(py * 100).toFixed(1)}%`);
    if (reduce) return;
    mx.set((px - 0.5) * Math.min(r.width * 0.07, 34));
    my.set((py - 0.5) * Math.min(r.height * 0.07, 26));
  };
  const leave = () => {
    mx.set(0);
    my.set(0);
    onLeave();
  };

  return (
    <button
      ref={ref}
      type="button"
      className={s.tile}
      tabIndex={tabbable ? 0 : -1}
      onPointerEnter={(e) => {
        move(e);
        if (e.pointerType === "mouse") onEnter();
      }}
      onPointerMove={move}
      onPointerLeave={leave}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onEnter()}
      onBlur={onLeave}
      onClick={() => ref.current && onOpen(at, ref.current)}
      aria-label={`${brand.name}: ${n} ${n === 1 ? "film" : "films"}`}
    >
      {/* its films, behind the logo (settling into place as the queue turns) */}
      <motion.span className={s.depth} variants={depth} custom={cue} aria-hidden="true">
      <span className={s.media}>
        {reels[at].still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={reels[at].still} className={s.still} src={reels[at].still} alt="" draggable={false} decoding="async" />
        )}
        {playing &&
          shown.map((j, i) => (
            <video
              key={reels[j].clip}
              ref={startMuted}
              className={`${s.film} ${i === 0 ? s.filmOn : ""}`}
              src={reels[j].clip}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
            />
          ))}
      </span>
      </motion.span>
      {/* black and white at rest: it comes into colour in the light */}
      <span className={s.mono} aria-hidden="true" />
      <span className={s.shade} aria-hidden="true" />

      {/* its logo; until we have its file, its name set in type */}
      <motion.span
        className={s.logoBox}
        data-wide={brand.logo?.wide || undefined}
        data-word={!brand.logo || undefined}
        style={{ x, y }}
        aria-hidden="true"
      >
        <motion.span className={s.rise} variants={marks} custom={cue}>
          {brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={s.logo} src={brand.logo.dark} alt="" draggable={false} style={{ scale: String(OPTICAL[brand.logo.src] ?? 1) }} />
          ) : (
            <span className={s.word}>{brand.name}</span>
          )}
        </motion.span>
      </motion.span>
      {/* going under the next six: it goes dark */}
      <motion.span className={s.dusk} variants={dusk} custom={cue} aria-hidden="true" />

      {/* in the light, quiet at its foot: its cuts and its count (the logo is its name) */}
      <span className={s.caption} aria-hidden="true">
        {/* a brand with several films: a fine bar for each, the one showing filling */}
        {n > 1 ? (
          <span className={s.bars}>
            {reels.map((r, i) => (
              <i key={r.clip} className={i < at ? s.barDone : undefined}>
                {i === at && playing && <b key={at} style={{ animationDuration: `${CUT_MS}ms` }} />}
              </i>
            ))}
          </span>
        ) : (
          <span />
        )}
        <span className={s.capCount}>
          {pad2(n)} {n === 1 ? "film" : "films"} <i>→</i>
        </span>
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// the tile flies, film and all, into the frame at the front of the brand's
// line: from where it stood to exactly where that film's picture stands, its
// corners rounding as the card's are, the picture cropped as the card crops
// it all the way; its logo goes as it comes. Once it has landed the film
// itself gives way to its still (the card in front shows the still), and it
// fades over the card underneath.
// ---------------------------------------------------------------------------
function Opening({ brand, at, rect, landed }: { brand: Brand; at: number; rect: DOMRect; landed: boolean }) {
  const to = frontPicture();
  const reel = reelOf(brand.films[at]);
  const optical = brand.logo ? (OPTICAL[brand.logo.src] ?? 1) : 1;
  return (
    <motion.div
      className={s.fly}
      initial={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderRadius: 0 }}
      animate={{ left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 14 }}
      exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
      transition={FLY}
      aria-hidden="true"
    >
      <span className={s.flyArt}>
        {reel.still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.flyStill} src={reel.still} alt="" draggable={false} />
        )}
        <motion.video
          ref={startMuted}
          className={s.flyStill}
          src={reel.clip}
          autoPlay
          muted
          loop
          playsInline
          animate={{ opacity: landed ? 0 : 1 }}
          transition={{ duration: 0.3, ease: EASE }}
        />
      </span>
      {/* the card's own shade, coming up as it lands */}
      <motion.span className={s.flyShade} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.45, ease: EASE }} />
      {/* its logo (or its name), going as it comes */}
      {brand.logo ? (
        <motion.span
          className={s.flyMark}
          data-wide={brand.logo.wide || undefined}
          style={maskOf(brand.logo.src)}
          initial={{ opacity: 1, scale: optical }}
          animate={{ opacity: 0, scale: optical * 0.82 }}
          transition={{ duration: 0.45, ease: EASE }}
        />
      ) : (
        <motion.span
          className={`${s.flyMark} ${s.flyWord}`}
          initial={{ opacity: 1, scale: 1 }}
          animate={{ opacity: 0, scale: 0.86 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {brand.name}
        </motion.span>
      )}
    </motion.div>
  );
}
