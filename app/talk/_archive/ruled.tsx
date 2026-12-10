"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Band, rootClass } from "../../work/_shared/chrome";
import { OFFICES, STUDIO } from "../../work/_shared/studio";
import type { TalkRoom } from "../href";
import s from "./ruled.module.css";

// ===========================================================================
// LET'S TALK — a ruled page. In the middle, a small label, then the line of
// the room you came from (?from=16x9 | 9x16 | beyond; with none, the studio
// as a whole) set as large as the screen allows, each line of it sitting
// between hairlines that run the full width, the capitals touching both. At
// the foot, the e-mail and the phone, set large between rules of their own,
// each with its small label; under them, a quiet line: the other office,
// Dubai and its clock, the rights.
//
// The rules draw out from the middle, then the lines rise into them. The
// headline is fitted to the screen (its widest line to a set share of the
// width, never taller than the screen can hold).
// ARCHIVED — the third Let's talk page (ruled, on ink), set aside for the paper page
// (../talk.tsx). Kept for reference; not routed.
// ===========================================================================

type Room = TalkRoom | null;
type Copy = { tag: string; head: string[]; subject: string };

const COPY: Record<TalkRoom | "studio", Copy> = {
  studio: { tag: "Let’s talk", head: ["Let’s tell", "your", "story."], subject: "New project" },
  "16x9": { tag: "Let’s talk — 16x9", head: ["Every film", "starts with", "a hello."], subject: "New project — 16x9 film" },
  "9x16": { tag: "Let’s talk — 9x16", head: ["Let’s make", "them stop", "scrolling."], subject: "New project — 9x16 social" },
  beyond: { tag: "Let’s talk — Beyond", head: ["Let’s build", "what they", "step into."], subject: "New project — Beyond" },
};

// the time in Dubai
function useDubai() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" });
    const tick = () => setTime(fmt.format(new Date()));
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return time;
}

/** fit the headline: its widest line to a share of the width, and no taller than the screen allows */
function useFit() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = ref.current;
    if (!h) return;
    const fit = () => {
      const lines = Array.from(h.querySelectorAll<HTMLElement>("[data-line]"));
      const widest = Math.max(0, ...lines.map((l) => l.offsetWidth));
      if (!widest) return;
      const size = parseFloat(getComputedStyle(h).fontSize);
      const w = h.clientWidth;
      const byWidth = (size * w * (w < 700 ? 0.92 : 0.78)) / widest;
      const byHeight = window.innerHeight * (w < 700 ? 0.13 : 0.17);
      h.style.setProperty("--size", `${Math.min(byWidth, byHeight).toFixed(1)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(h);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, []);
  return ref;
}

export default function Talk({ from }: { from: Room }) {
  const c = COPY[from ?? "studio"];
  const head = useFit();
  const time = useDubai();
  const [la, kyiv] = OFFICES;
  const mail = `mailto:${STUDIO.email}?subject=${encodeURIComponent(c.subject)}`;

  return (
    <main className={`${rootClass} ${s.page}`}>
      <Band section="Studio" crumb="Let’s talk" talk={false} />

      <section className={s.hero}>
        <p className={s.tag}>{c.tag}</p>
        <h1 ref={head} className={s.head}>
          {c.head.map((line, i) => (
            <span key={line} className={s.row} style={{ "--i": i } as CSSProperties}>
              <span className={s.line} data-line="">
                {line}
              </span>
            </span>
          ))}
        </h1>
      </section>

      <footer className={s.foot}>
        <div className={s.reach}>
          <a className={s.item} href={mail}>
            <span className={s.itemLab}>Project inquiries</span>
            <span className={s.itemVal}>{STUDIO.email}</span>
          </a>
          <a className={s.item} href={`tel:${la.tel}`}>
            <span className={s.itemLab}>Phone</span>
            <span className={s.itemVal}>{la.phone}</span>
          </a>
        </div>
        <div className={s.quiet}>
          <a href={`tel:${kyiv.tel}`}>
            <span>Kyiv</span> {kyiv.phone}
          </a>
          <span suppressHydrationWarning>
            {STUDIO.city}
            {time ? ` · ${time}` : ""}
          </span>
          <span suppressHydrationWarning>© {new Date().getFullYear()} 16x9 &amp; Beyond</span>
        </div>
      </footer>
    </main>
  );
}
