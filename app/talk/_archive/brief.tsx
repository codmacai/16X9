"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { Band, EASE, EASE_CINE, rootClass } from "../../work/_shared/chrome";
import { OFFICES, STUDIO } from "../../work/_shared/studio";
import { ROOMS, talkHref, type TalkRoom } from "../href";
import s from "./brief.module.css";

// ===========================================================================
// LET'S TALK — a quiet page of its own, in the language of the room you came
// from (?from=16x9 | 9x16 | beyond; with none, the studio as a whole).
//
//   Left: the three rooms as words (to change the subject), then the room's
//   line set large, and one sentence on what we make there.
//   Right: the brief — what we're making (one tap), your name, your e-mail,
//   anything else — and Send, which opens your mail app with it written out
//   to the studio (nothing leaves until you press send there).
//   Along the foot, over a hairline: the e-mail, Dubai and its clock, the
//   partners' phones. The details live in work/_shared/studio.ts.
// ARCHIVED — the second Let's talk page (a brief beside the line), set aside for the
// ruled page (../talk.tsx). Kept for reference; not routed.
// ===========================================================================

type Room = TalkRoom | null;
type Copy = { tag: string; label: string; head: string[]; lede: string; ask: string; opts: string[] };

const COPY: Record<TalkRoom | "studio", Copy> = {
  studio: {
    tag: "Start a project",
    label: "",
    head: ["Let’s tell", "your story."],
    lede: "Films, social and experiences: concept, strategy and production under one roof.",
    ask: "What are we making?",
    opts: ["A film", "Social content", "An experience", "Not sure yet"],
  },
  "16x9": {
    tag: "Start a film",
    label: "16x9 — Film",
    head: ["Every film", "starts with a", "conversation."],
    lede: "Brand films, commercials, TVCs and documentaries, from the first idea to the final grade.",
    ask: "What kind of film?",
    opts: ["Brand film", "Commercial", "TVC", "Documentary", "Music video", "Something else"],
  },
  "9x16": {
    tag: "Start on social",
    label: "9x16 — Social",
    head: ["Let’s make them", "stop scrolling."],
    lede: "Reels, series and whole accounts, shot vertical from the first frame and made for the feed.",
    ask: "What are we making?",
    opts: ["Reels for our brand", "Run our account", "A series", "Creators & UGC", "Something else"],
  },
  beyond: {
    tag: "Start an experience",
    label: "Beyond — Experience",
    head: ["Let’s build", "something they", "step into."],
    lede: "Activations, immersive rooms, AR and VR: stories you walk through, not just watch.",
    ask: "What are we building?",
    opts: ["Activation", "Immersive room", "AR", "VR", "Something else"],
  },
};

const ROOM_NAME: Record<TalkRoom, string> = { "16x9": "16x9", "9x16": "9x16", beyond: "Beyond" };
const valid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** the brief, written out to the studio in the visitor's mail app */
function mailto(room: Room, what: string | null, name: string, email: string, note: string) {
  const c = COPY[room ?? "studio"];
  const subject = ["New project", room ? c.label : "", what ?? ""].filter(Boolean).join(" · ");
  const lines = [
    "Hello 16x9,",
    "",
    ...(room ? [`Format: ${c.label}`] : []),
    ...(what ? [`${c.ask} ${what}`] : []),
    ...(note.trim() ? ["", note.trim()] : []),
    "",
    "—",
    name.trim(),
    email.trim(),
  ];
  return `mailto:${STUDIO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

// the time in Dubai, and whether the studio is in (Mon–Fri, 9 till 7)
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return now;
}
const dubaiTime = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" }).format(d);
function studioIn(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(d);
  const day = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  return day !== "Sat" && day !== "Sun" && hour >= 9 && hour < 19;
}

const LINE: Variants = {
  out: { y: "108%" },
  in: (i: number) => ({ y: "0%", transition: { duration: 1.05, ease: EASE, delay: 0.2 + i * 0.08 } }),
  gone: (i: number) => ({ y: "-108%", transition: { duration: 0.4, ease: EASE_CINE, delay: i * 0.03 } }),
};
const FADE: Variants = {
  out: { opacity: 0, y: 10 },
  in: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: d } }),
  gone: { opacity: 0, transition: { duration: 0.2 } },
};

// ===========================================================================
export default function Talk({ from }: { from: Room }) {
  const reduce = !!useReducedMotion();
  const now = useNow();
  const [room, setRoom] = useState<Room>(from);
  const [what, setWhat] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);

  const c = COPY[room ?? "studio"];
  const link = mailto(room, what, name, email, note);
  const problem = !name.trim() ? "Tell us your name." : !valid(email) ? "That e-mail doesn’t look quite right." : "";
  const open = now ? studioIn(now) : null;

  const goRoom = (k: TalkRoom) => {
    if (k === room) return;
    setRoom(k);
    setWhat(null);
    setSent(false);
    try {
      window.history.replaceState(null, "", talkHref(k));
    } catch {}
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (problem) return setTried(true);
    setTried(false);
    window.location.href = link;
    setSent(true);
  };

  return (
    <main className={`${rootClass} ${s.page}`}>
      <Band section="Studio" crumb="Let’s talk" talk={false} />

      <div className={s.grid}>
        {/* ================= the line, for the room ================= */}
        <section className={s.intro}>
          <motion.nav
            className={s.rooms}
            aria-label="Talking about"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.8 } }}
          >
            {ROOMS.map((k) => (
              <button key={k} type="button" className={s.room} aria-pressed={room === k} onClick={() => goRoom(k)}>
                {ROOM_NAME[k]}
              </button>
            ))}
          </motion.nav>

          <AnimatePresence mode="wait" initial={!reduce}>
            <motion.div key={room ?? "studio"} className={s.introIn} initial="out" animate="in" exit={reduce ? undefined : "gone"}>
              <motion.p className={s.tag} variants={FADE} custom={0.15}>
                {c.tag}
              </motion.p>
              <h1 className={s.big}>
                {c.head.map((line, i) => (
                  <span key={line} className={s.mask}>
                    <motion.span className={s.line} variants={LINE} custom={i}>
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p className={s.lede} variants={FADE} custom={0.45}>
                {c.lede}
              </motion.p>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* ================= the brief ================= */}
        <motion.section
          className={s.brief}
          aria-label="Your brief"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.55, duration: 1, ease: EASE } }}
        >
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.div
                key="sent"
                className={s.sent}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <p className={s.sentBig}>Thank you{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ""}.</p>
                <p className={s.lede}>Your brief is open in your mail app. Press send there, and we&apos;ll be back within a day.</p>
                <div className={s.sentRow}>
                  <a className={s.textLink} href={link}>
                    Open it again
                  </a>
                  <button type="button" className={s.textLink} onClick={() => setSent(false)}>
                    Edit the brief
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                className={s.form}
                onSubmit={submit}
                noValidate
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.5 } }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <fieldset className={s.choose}>
                  <legend className={s.lab}>{c.ask}</legend>
                  <div className={s.opts}>
                    {c.opts.map((o) => (
                      <button key={o} type="button" className={s.opt} aria-pressed={what === o} onClick={() => setWhat(what === o ? null : o)}>
                        {o}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className={s.pair}>
                  <label className={s.field}>
                    <span className={s.lab}>Your name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                  </label>
                  <label className={s.field}>
                    <span className={s.lab}>E-mail</span>
                    <input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  </label>
                </div>
                <label className={s.field}>
                  <span className={s.lab}>Anything else (optional)</span>
                  <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Brand, timing, budget, a link…" />
                </label>

                <div className={s.sendRow}>
                  <button type="submit" className={s.send}>
                    Send <i aria-hidden="true">↗</i>
                  </button>
                  <p className={s.note} data-err={(tried && !!problem) || undefined} aria-live="polite">
                    {tried && problem ? problem : "Opens your mail app with the brief written out."}
                  </p>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.section>

        {/* ================= how to reach us ================= */}
        <motion.footer
          className={s.foot}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.9, duration: 0.9 } }}
        >
          <a className={s.mail} href={`mailto:${STUDIO.email}`}>
            {STUDIO.email}
          </a>
          <span className={s.clock} suppressHydrationWarning>
            <i className={s.dot} data-in={open || undefined} aria-hidden="true" />
            {STUDIO.city}
            {now ? ` · ${dubaiTime(now)}${open ? "" : " · Out of hours"}` : ""}
          </span>
          <span className={s.tels}>
            {OFFICES.map((o) => (
              <a key={o.name} href={`tel:${o.tel}`} className={s.tel}>
                <span>{o.name.split(" ")[0]}</span> {o.phone}
              </a>
            ))}
          </span>
          <span className={s.rights} suppressHydrationWarning>
            © {new Date().getFullYear()} 16x9 &amp; Beyond
          </span>
        </motion.footer>
      </div>
    </main>
  );
}
