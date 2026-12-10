"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { Band, EASE, EASE_CINE, rootClass } from "../work/_shared/chrome";
import { OFFICES, STUDIO } from "../work/_shared/studio";
import { ROOMS, talkHref, type TalkRoom } from "./href";
import s from "./talk.module.css";

// ===========================================================================
// LET'S TALK — a sheet of paper, set like an editorial page on a twelve-
// column grid, in the language of the room you came from (?from=16x9 | 9x16
// | beyond; with none, the studio as a whole).
//
//   Left column: the label, and the three rooms as a small index (pick one
//   and the page speaks its language).
//   Right: one sentence for the room, set large in sentence case; a line on
//   what we make there; and the e-mail, the page's one action (its subject
//   names the room), underlined as you point at it.
//   At the foot, over a hairline: where we are, in three quiet columns (the
//   studio in Dubai with its clock, and the two partnership offices), then
//   the rights.
// Motion is kept to the minimum: the sentence rises line by line, the
// hairline draws, the rest fades up. No form; nothing else on the page.
// (The earlier versions are in ./_archive.)
// ===========================================================================

type Room = TalkRoom | null;
type Copy = { head: string[]; lede: string; subject: string };

const COPY: Record<TalkRoom | "studio", Copy> = {
  studio: {
    head: ["Tell us what", "you’re making."],
    lede: "Films, social and experiences: concept, strategy and production under one roof. Write to us and we’ll answer within a day.",
    subject: "New project",
  },
  "16x9": {
    head: ["Every film starts", "with a conversation."],
    lede: "Brand films, commercials, TVCs and documentaries, from the first idea to the final grade. Tell us about yours; we’ll answer within a day.",
    subject: "New project — 16x9 film",
  },
  "9x16": {
    head: ["Let’s make them", "stop scrolling."],
    lede: "Reels, series and whole accounts, shot vertical from the first frame and made for the feed. Tell us about your brand; we’ll answer within a day.",
    subject: "New project — 9x16 social",
  },
  beyond: {
    head: ["Let’s build something", "they step into."],
    lede: "Activations, immersive rooms, AR and VR: stories you walk through, not just watch. Tell us where it opens; we’ll answer within a day.",
    subject: "New project — Beyond",
  },
};

const ROOM_NAME: Record<TalkRoom, string> = { "16x9": "16x9", "9x16": "9x16", beyond: "Beyond" };
const ROOM_LINE: Record<TalkRoom, string> = { "16x9": "Film", "9x16": "Social", beyond: "Experience" };

// the time in Dubai, and whether the studio is in (Mon–Fri, 9 till 7)
function useDubai() {
  const [now, setNow] = useState<{ time: string; open: boolean } | null>(null);
  useEffect(() => {
    const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" });
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", weekday: "short", hour: "numeric", hourCycle: "h23" });
    const tick = () => {
      const d = new Date();
      const p = parts.formatToParts(d);
      const day = p.find((x) => x.type === "weekday")?.value;
      const hour = Number(p.find((x) => x.type === "hour")?.value);
      setNow({ time: time.format(d), open: day !== "Sat" && day !== "Sun" && hour >= 9 && hour < 19 });
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return now;
}

const LINE: Variants = {
  out: { y: "110%" },
  in: (i: number) => ({ y: "0%", transition: { duration: 1.1, ease: EASE, delay: 0.25 + i * 0.09 } }),
  gone: (i: number) => ({ y: "-110%", transition: { duration: 0.42, ease: EASE_CINE, delay: i * 0.04 } }),
};
const FADE: Variants = {
  out: { opacity: 0, y: 12 },
  in: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: d } }),
  gone: { opacity: 0, transition: { duration: 0.2 } },
};

export default function Talk({ from }: { from: Room }) {
  const reduce = !!useReducedMotion();
  const now = useDubai();
  const [room, setRoom] = useState<Room>(from);
  const [copied, setCopied] = useState(false);
  const c = COPY[room ?? "studio"];
  const mail = `mailto:${STUDIO.email}?subject=${encodeURIComponent(c.subject)}`;

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const goRoom = (k: TalkRoom) => {
    if (k === room) return;
    setRoom(k);
    try {
      window.history.replaceState(null, "", talkHref(k));
    } catch {}
  };
  const copy = () =>
    navigator.clipboard
      ?.writeText(STUDIO.email)
      .then(() => setCopied(true))
      .catch(() => {});

  // fades in after the sentence, a beat apart
  const after = (k: number): CSSProperties | undefined => (reduce ? undefined : { animationDelay: `${0.7 + k * 0.1}s` });

  return (
    <main className={`${rootClass} ${s.page}`}>
      <Band section="Studio" crumb="Let’s talk" talk={false} />

      <section className={s.top}>
        {/* ================= the label, and the rooms ================= */}
        <div className={s.side}>
          <p className={`${s.lab} ${s.in}`} style={after(0)}>
            Let&apos;s talk
          </p>
          <nav className={`${s.rooms} ${s.in}`} style={after(1)} aria-label="Talking about">
            {ROOMS.map((k) => (
              <button key={k} type="button" className={s.room} aria-pressed={room === k} onClick={() => goRoom(k)}>
                <span>{ROOM_NAME[k]}</span>
                <i>{ROOM_LINE[k]}</i>
              </button>
            ))}
          </nav>
        </div>

        {/* ================= the sentence, and the e-mail ================= */}
        <div className={s.say}>
          <AnimatePresence mode="wait" initial={!reduce}>
            <motion.div key={room ?? "studio"} className={s.sayIn} initial="out" animate="in" exit={reduce ? undefined : "gone"}>
              <h1 className={s.head}>
                {c.head.map((line, i) => (
                  <span key={line} className={s.mask}>
                    <motion.span className={s.line} variants={LINE} custom={i}>
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p className={s.lede} variants={FADE} custom={0.55}>
                {c.lede}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          <div className={`${s.reach} ${s.in}`} style={after(3)}>
            <a className={s.mail} href={mail}>
              <span className={s.mailText}>{STUDIO.email}</span>
              <span className={s.mailArrow} aria-hidden="true">
                ↗
              </span>
            </a>
            <button type="button" className={s.copy} onClick={copy} aria-live="polite">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      </section>

      {/* ================= where we are ================= */}
      <footer className={s.foot}>
        <span className={s.rule} aria-hidden="true" />
        <div className={`${s.places} ${s.in}`} style={after(5)}>
          <p className={s.lab}>Where we are</p>
          <address className={s.place}>
            <span className={s.placeName}>Studio — {STUDIO.city}</span>
            <span suppressHydrationWarning className={s.clock}>
              <i className={s.dot} data-in={now?.open || undefined} aria-hidden="true" />
              {now ? `${now.time} · ${now.open ? "In the studio" : "Out of hours"}` : "Dubai time"}
            </span>
            <a href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a>
          </address>
          {OFFICES.map((o) => (
            <address key={o.name} className={s.place}>
              <span className={s.placeName}>{o.name.replace(/ Headquarter$/, "")}</span>
              <span>
                {o.address}
                {o.note ? `. ${o.note}` : ""}
              </span>
              <a href={`tel:${o.tel}`}>{o.phone}</a>
              <a href={`mailto:${o.email}`}>{o.email}</a>
            </address>
          ))}
        </div>
        <div className={`${s.rights} ${s.in}`} style={after(6)}>
          <span suppressHydrationWarning>© {new Date().getFullYear()} 16x9 &amp; Beyond</span>
          <span>Stories beyond the frame</span>
        </div>
      </footer>
    </main>
  );
}
