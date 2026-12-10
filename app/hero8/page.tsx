"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resolveVariant, type HeroVariant } from "@/components/Hero-config";
import { HOME_KEY } from "../work/_shared/chrome";
import { WALL_16X9 } from "../work/_shared/data";
import { leaveDoor } from "../work/_shared/door";
import { type FormatKey } from "../hero13/formats";
import Chooser, { EASE, EASE_CINE, LOGO_T } from "../hero2/chooser";
import Drawer from "../hero11/drawer";
import { talkHref } from "../talk/href";
import styles from "../hero2/hero2.module.css";
import own from "../hero7/hero7.module.css";
import nav from "./nav.module.css";

// ===========================================================================
// HERO 8 — hero 7, in Beyond's dark. 16x9 and 9x16 open on their walls of
// films in a black room: each tile (or column of reels) opens from a hairline
// across its middle, out from the centre, as the wall settles in, and every
// film rests low while one at a time takes the light. No smoke: the line of
// words steps back to a hairline outline in paper over the films, as on hero
// 9's screens (Beyond's door too), in a soft shadow across the middle
// (CSS, .stageLine).
// Every preview, Beyond's door too, comes in the same way — the room fades to
// black over the one before, then it opens — so moving between them is never a cut.
// Beyond, the studio's top service, is an entrance: the screen goes black,
// the other words fall away and BEYOND turns to paper, and a single hairline
// of light — its film, seen through the gap — draws down the middle of the
// dark like a door left ajar onto a lit room. Click BEYOND and the words step
// aside as the line reaches the full height; Beyond's page arrives as that same
// dark and line, and the dark parts from it like a door onto the projects and
// their categories (work/beyond.tsx): through the door, straight into the work.
//
// Clicking a word goes on to that format's work (/work?format=…), as in hero 7.
//
// At the top, nothing behind them: the logo comes to rest in the corner, and
// "Let's talk" (/talk) and the menu come in across from it as it lands.
// ===========================================================================

const HEADLINE = "Stories beyond the frame";
// Beyond's caption: the way in — click, and step through the door
const BEYOND_LINE = "Click to experience Beyond";
// from here the page answers
const SETTLE_S = LOGO_T.names + 0.9;
// touch screens have no hover: on the index the formats take turns
const AUTO_MS = 3400;
const AUTO_SEQ: (FormatKey | null)[] = ["16x9", "9x16", "beyond", null];
// ms from the click to the work page: the preview has filled the screen by then
const GO_MS = 1050;
// ...and for Beyond, once its line has reached the full height (its page opens the door)
const GO_BEYOND_MS = 650;

// The variant depends on the URL and today's date, so it's read on the client only.
const noopSubscribe = () => () => {};
export default function HeroEight() {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const variant = useMemo<HeroVariant | null>(
    () => (isClient ? resolveVariant(new Date(), new URLSearchParams(window.location.search).get("hero")) : null),
    [isClient]
  );
  if (!variant) return <section className={`${styles.page} ${own.brand}`} aria-hidden="true" />;
  return <Home key={variant.id} variant={variant} />;
}

function Home({ variant }: { variant: HeroVariant }) {
  const clips = variant.clips;
  // the films the words draw from as they open
  const pool = useMemo(() => clips.map((c) => c.src), [clips]);
  const reduce = !!useReducedMotion();
  const touch = useSyncExternalStore(noopSubscribe, () => !window.matchMedia("(hover: hover)").matches, () => false);

  // nothing answers until the words have risen in
  const [ready, setReady] = useState(reduce);
  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setReady(true), SETTLE_S * 1000);
    return () => window.clearTimeout(t);
  }, [reduce]);

  // the word pointed at (or taking its turn on a touch screen), and the room that's open
  const [fmtHover, setFmtHover] = useState<FormatKey | null>(null);
  const [fmtAuto, setFmtAuto] = useState<FormatKey | null>(null);
  const [room, setRoom] = useState<FormatKey | null>(null);
  const [launch, setLaunch] = useState<FormatKey | null>(null);
  const indexFmt = room ? null : (fmtHover ?? fmtAuto);
  // the page goes dark under every format's films
  const dark = (room ?? indexFmt) !== null;

  // touch screens: the formats take turns on the index
  useEffect(() => {
    if (!touch || !ready || reduce || room) return;
    let i = AUTO_SEQ.indexOf(null);
    const id = window.setInterval(() => {
      i = (i + 1) % AUTO_SEQ.length;
      setFmtAuto(AUTO_SEQ[i]);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [touch, ready, reduce, room]);

  const hover = useCallback((k: FormatKey | null) => setFmtHover(k), []);
  const router = useRouter();
  // the preview fills the screen, then the page goes on to that format's work
  const openRoom = useCallback(
    (k: FormatKey) => {
      if (!ready || room) return;
      setLaunch(k);
      setRoom(k);
      setFmtHover(null);
      setFmtAuto(null);
      router.prefetch(`/work?format=${k}`);
      try {
        sessionStorage.setItem(HOME_KEY, "/hero8");
      } catch {}
      if (k === "beyond") leaveDoor();
      window.setTimeout(() => router.push(`/work?format=${k}`), reduce ? 0 : k === "beyond" ? GO_BEYOND_MS : GO_MS);
    },
    [ready, reduce, room, router]
  );

  // the menu: the drawer over the page; Esc closes it
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  return (
    <section
      className={`${styles.page} ${own.brand}`}
      aria-label="16x9 & Beyond"
      data-room={room ? "" : undefined}
      data-dark={dark ? "" : undefined}
    >
      <h1 className={styles.sr}>16x9 &amp; Beyond. {HEADLINE}.</h1>

      {/* ================= the index ================= */}
      <Chooser
        beyondLine={BEYOND_LINE}
        open={room !== null}
        launch={launch}
        show={room === null}
        first
        reduce={reduce}
        ready={ready}
        active={indexFmt}
        onHover={hover}
        onOpen={openRoom}
        pool={pool}
        logo
        grid
        refined
        wall={WALL_16X9}
        band
        plainBeyond
        doorBeyond
        luxe
        outline
      />

      {/* ================= the way on: Let's talk and the menu, level with the logo ================= */}
      <motion.nav
        className={nav.end}
        aria-label="Studio"
        initial={reduce ? false : { opacity: 0, y: -8 }}
        // in as the logo glides to its corner; out with the words as a format is gone into
        animate={
          room
            ? { opacity: 0, y: 0, transition: { duration: 0.4, ease: EASE } }
            : { opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { delay: LOGO_T.dock + 0.35, duration: 0.9, ease: EASE } }
        }
        style={{ pointerEvents: room ? "none" : undefined }}
      >
        <Link href={talkHref(null)} className={nav.talk}>
          <span className={nav.talkRoll}>
            <span>Let&apos;s talk</span>
            <span aria-hidden="true">Let&apos;s talk</span>
          </span>
          <span className={nav.talkArrow} aria-hidden="true">
            ↗
          </span>
        </Link>
        <button
          type="button"
          className={nav.burger}
          onClick={() => setMenu(true)}
          aria-label="Open menu"
          aria-expanded={menu}
          aria-controls="hero12-menu"
        >
          <span />
          <span />
        </button>
      </motion.nav>

      <AnimatePresence>
        {menu && (
          <motion.div
            key="menu"
            className={nav.menu}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduce ? false : { clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.9, ease: EASE_CINE } }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: reduce ? 0 : 0.7, ease: EASE_CINE } }}
          >
            <Drawer onClose={closeMenu} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
