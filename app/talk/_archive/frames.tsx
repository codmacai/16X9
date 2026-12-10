"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import RoomSwitch from "../../hero4/room-switch";
import { Ratio } from "../../hero3/format-hero";
import { Band, EASE, EASE_CINE, rootClass } from "../../work/_shared/chrome";
import { OFFICES, STUDIO } from "../../work/_shared/studio";
import { talkHref, type TalkRoom } from "../href";
import s from "./frames.module.css";

// ===========================================================================
// ARCHIVED — the first Let's talk page (the brief asked in the room's frame), set aside for
// the minimal page (../talk.tsx). Kept for reference; not routed.
//
// LET'S TALK — a page of its own, and it speaks the language of the room you
// came from (?from=16x9 | 9x16 | beyond; with none, the studio as a whole).
//
//   On the left, the line for that room, set large, and what we make there;
//   under it "Talking about", the three frames, to change the subject; at the
//   foot, how to reach us: the e-mail, the studio in Dubai (with its clock, and
//   whether we're in), the partners' phones.
//
//   On the right, the brief: two questions and who you are, asked in the
//   room's own frame. The frame changes shape with the room:
//     · 16x9   — a widescreen monitor, rolling: letterbox bars, REC and a
//                running timecode, the question as a subtitle over the film,
//                your answers on the slate. "That's a wrap."
//     · 9x16   — a phone, and the brief is a DM with the team: they type, you
//                tap a reply, then your name and e-mail in the message box.
//     · Beyond — the frame opens out to the whole stage, corners only, a
//                tracking reticle in a field of points; your answers pinned
//                in space round it. "See you on the other side."
//   With no room, the first question is the room ("A film", "Social
//   content", "An experience") and the frame becomes it.
//
// Sending opens the visitor's mail app with the brief written out to the
// studio; nothing leaves until they press send there. The details live in
// work/_shared/studio.ts.
// ===========================================================================

type Room = TalkRoom | null;
type Ask = { k: string; q: string; opts: string[] };
type Copy = { tag: string; label: string; head: string[]; lede: string; asks: Ask[]; done: string };

const WHEN: Ask = { k: "Timing", q: "When do you need it?", opts: ["This month", "This quarter", "Later this year", "Not sure yet"] };
const FORMAT: Ask = { k: "Format", q: "What are we making?", opts: ["A film", "Social content", "An experience", "Not sure yet"] };
/** the studio's first answer that is a room: the frame becomes it */
const FORMAT_ROOM: Record<string, TalkRoom> = { "A film": "16x9", "Social content": "9x16", "An experience": "beyond" };

const COPY: Record<TalkRoom | "studio", Copy> = {
  studio: {
    tag: "Start a project",
    label: "",
    head: ["Let’s tell", "your story."],
    lede: "Films, social and experiences: concept, strategy and production under one roof. Tell us what you’re making and we’ll take it from there.",
    asks: [FORMAT, WHEN],
    done: "Speak soon.",
  },
  "16x9": {
    tag: "Start a film",
    label: "16x9 — Film",
    head: ["Every film", "starts with a", "conversation."],
    lede: "Brand films, commercials, TVCs and documentaries, from the first idea to the final grade. Tell us what you’re making; we’ll be back within a day.",
    asks: [{ k: "The film", q: "What kind of film?", opts: ["Brand film", "Commercial", "TVC", "Documentary", "Music video", "Something else"] }, WHEN],
    done: "That’s a wrap.",
  },
  "9x16": {
    tag: "Start on social",
    label: "9x16 — Social",
    head: ["Let’s make them", "stop scrolling."],
    lede: "Reels, series and whole accounts, shot vertical from the first frame and made for the feed. Slide into our DMs: we answer every one.",
    asks: [
      { k: "Making", q: "What are we making?", opts: ["Reels for our brand", "Run our account", "A series", "Creators & UGC", "Something else"] },
      { k: "Rhythm", q: "How often?", opts: ["A one-off", "Every week", "Every day", "Not sure yet"] },
    ],
    done: "Talk soon.",
  },
  beyond: {
    tag: "Start an experience",
    label: "Beyond — Experience",
    head: ["Let’s build", "something they", "step into."],
    lede: "Activations, immersive rooms, AR and VR: stories you walk through, not just watch. Tell us what you’re building and where it opens.",
    asks: [
      { k: "Building", q: "What are we building?", opts: ["Activation", "Immersive room", "AR", "VR", "Something else"] },
      { ...WHEN, q: "When does it open?" },
    ],
    done: "See you on the other side.",
  },
};

// the room's own film, behind its frame
const FILM = {
  wide: { src: "/hero14/films/wide-540.mp4", poster: "/hero14/films/wide.webp" },
  beyond: { src: "/hero14/films/beyond-m.mp4", poster: "/hero14/films/beyond-m.webp" },
};

const LOGO_SRC = "/logo-16x9.svg";
const pad2 = (n: number) => String(n).padStart(2, "0");
const valid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** the brief, written out to the studio in the visitor's mail app */
function mailto(room: Room, answers: string[], name: string, email: string) {
  const c = COPY[room ?? "studio"];
  const subject = `New project${room ? ` — ${c.label}` : ""}${room && answers[0] ? ` · ${answers[0]}` : ""}`;
  const lines = [
    "Hello 16x9,",
    "",
    ...(room ? [`Format: ${c.label}`] : []),
    ...c.asks.flatMap((a, i) => (answers[i] ? [`${a.k}: ${answers[i]}`] : [])),
    "",
    "A little more about it:",
    "",
    "",
    "—",
    name.trim(),
    email.trim(),
  ];
  return `mailto:${STUDIO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// motion
const LINE: Variants = {
  out: { y: "108%" },
  in: (i: number) => ({ y: "0%", transition: { duration: 1.05, ease: EASE, delay: 0.2 + i * 0.08 } }),
  gone: (i: number) => ({ y: "-108%", transition: { duration: 0.42, ease: EASE_CINE, delay: i * 0.035 } }),
};
const FADE: Variants = {
  out: { opacity: 0, y: 10 },
  in: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: d } }),
  gone: { opacity: 0, transition: { duration: 0.25 } },
};

type Brief = {
  room: Room;
  c: Copy;
  answers: string[];
  step: number;
  asking: boolean;
  sent: boolean;
  name: string;
  email: string;
  link: string;
  reduce: boolean;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  pick: (a: string) => void;
  send: () => void;
  again: () => void;
};

// ===========================================================================
export default function Talk({ from }: { from: Room }) {
  const reduce = !!useReducedMotion();
  const [room, setRoom] = useState<Room>(from);
  const [answers, setAnswers] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0); // a fresh start: the frame's content begins again

  const c = COPY[room ?? "studio"];
  const step = answers.length;
  const asking = step < c.asks.length;
  const link = mailto(room, answers, name, email);
  const skin = room === "9x16" ? "phone" : room === "beyond" ? "scope" : "screen";

  const goRoom = (k: Room) => {
    setRoom(k);
    setAnswers([]);
    setSent(false);
    try {
      window.history.replaceState(null, "", talkHref(k));
    } catch {}
  };
  const pick = (a: string) => {
    if (!room && step === 0 && FORMAT_ROOM[a]) return goRoom(FORMAT_ROOM[a]);
    setAnswers((v) => (v.length < c.asks.length ? [...v, a] : v));
  };
  const again = () => {
    setAnswers([]);
    setSent(false);
    setRound((r) => r + 1);
  };
  const send = () => {
    window.location.href = link;
    setSent(true);
  };
  const brief: Brief = { room, c, answers, step, asking, sent, name, email, link, reduce, setName, setEmail, pick, send, again };
  const head = room ?? "studio";

  return (
    <main className={`${rootClass} ${s.page}`}>
      <Band section="Studio" crumb="Let’s talk" talk={false} />

      <div className={s.grid}>
        {/* ================= the line, for the room ================= */}
        <section className={s.intro}>
          <AnimatePresence mode="wait" initial={!reduce}>
            <motion.div key={head} className={s.introIn} initial="out" animate="in" exit={reduce ? undefined : "gone"}>
              <motion.p className={s.tag} variants={FADE} custom={0.15}>
                <span>{c.tag}</span>
                <i aria-hidden="true" />
                <span>{room ? <Ratio text={room === "beyond" ? "Beyond" : room} className={s.x} /> : "Any frame"}</span>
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
              <motion.p className={s.lede} variants={FADE} custom={0.5}>
                {c.lede}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          <motion.div
            className={s.about}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.7, duration: 0.8 } }}
          >
            <span className={s.lab}>Talking about</span>
            <div className={s.switch}>
              <RoomSwitch room={room} onSwitch={goRoom} onAgain={again} />
            </div>
          </motion.div>
        </section>

        {/* ================= the brief, in the room's frame ================= */}
        <section className={s.stage} data-skin={skin} aria-label="Your brief">
          <div className={s.screen}>
            <motion.div
              className={s.frame}
              data-skin={skin}
              initial={reduce ? false : { opacity: 0, y: 48 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.4, duration: 1.3, ease: EASE } }}
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={`${skin}-${round}`}
                  className={s.skin}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: reduce ? { duration: 0 } : { delay: 0.8, duration: 0.55 } }}
                  exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.25 } }}
                >
                  {skin === "phone" ? <Phone b={brief} /> : skin === "scope" ? <Scope b={brief} /> : <Screen b={brief} />}
                </motion.div>
              </AnimatePresence>
              <span className={s.corners} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </motion.div>
          </div>

          {/* under a screen, the answers (the phone takes them in the DM) */}
          <motion.div
            className={s.deck}
            data-off={skin === "phone" || undefined}
            inert={skin === "phone"}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.9, duration: 0.8 } }}
          >
            <div className={s.deckIn}>{skin !== "phone" && <Deck b={brief} />}</div>
          </motion.div>
        </section>

        {/* ================= how to reach us ================= */}
        <Reach reduce={reduce} />
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// the line the frame shows now: the question, then who it's from
const lineOf = (b: Brief) => (b.asking ? b.c.asks[b.step].q : "Who’s the brief from?");

// ===========================================================================
// 16x9 — a widescreen monitor, rolling
// ===========================================================================
function Screen({ b }: { b: Brief }) {
  const line = lineOf(b);
  return (
    <div className={s.screenSkin}>
      <video className={s.film} src={FILM.wide.src} poster={FILM.wide.poster} muted loop playsInline autoPlay={!b.reduce} preload="metadata" aria-hidden="true" />
      <span className={s.shade} aria-hidden="true" />
      <div className={s.bar}>
        <span className={s.rec}>
          <i aria-hidden="true" /> Rec
        </span>
        <Timecode reduce={b.reduce} />
        <span className={s.barEnd}>
          Sc {pad2(Math.min(b.step + 1, b.c.asks.length + 1))} · Tk 1
        </span>
      </div>

      {/* the slate: what's been said */}
      <ol className={s.slate} aria-label="Your brief so far">
        {b.answers.map((a, i) => (
          <li key={`${i}-${a}`}>
            <span>{b.c.asks[i].k}</span>
            {a}
          </li>
        ))}
      </ol>

      <div className={s.sub} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {!b.sent && (
            <motion.p
              key={line}
              className={s.subLine}
              initial={b.reduce ? false : { opacity: 0, y: 10, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } }}
              exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.22 } }}
            >
              {line}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>{b.sent && <Wrap b={b} />}</AnimatePresence>

      <div className={`${s.bar} ${s.barFoot}`}>
        <span>16x9 &amp; Beyond</span>
        <span>{b.room ? "16:9 · 24 fps" : "Any frame"}</span>
      </div>
    </div>
  );
}

/** a timecode that runs from the moment the frame opens, at 24 frames a second */
function Timecode({ reduce }: { reduce: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reduce) return;
    const t0 = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const f = Math.floor(((now - t0) * 24) / 1000);
      if (ref.current) ref.current.textContent = [Math.floor(f / 86400), Math.floor(f / 1440) % 60, Math.floor(f / 24) % 60, f % 24].map(pad2).join(":");
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [reduce]);
  return (
    <span ref={ref} className={s.tc} aria-hidden="true">
      00:00:00:00
    </span>
  );
}

/** the last word, set large in the frame */
function Wrap({ b }: { b: Brief }) {
  return (
    <motion.div
      className={s.wrap}
      initial={b.reduce ? false : { opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 1, ease: EASE, delay: 0.15 } }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      <strong>{b.c.done}</strong>
      <span>Your brief is open in your mail app. Press send, and we&apos;ll be back within a day.</span>
    </motion.div>
  );
}

// ===========================================================================
// BEYOND — the frame opens out: corners, a reticle, answers pinned in space
// ===========================================================================
function Scope({ b }: { b: Brief }) {
  const line = lineOf(b);
  return (
    <div className={s.scopeSkin}>
      <video className={`${s.film} ${s.filmDeep}`} src={FILM.beyond.src} poster={FILM.beyond.poster} muted loop playsInline autoPlay={!b.reduce} preload="metadata" aria-hidden="true" />
      <span className={s.points} aria-hidden="true" />
      <span className={s.shade} aria-hidden="true" />
      <div className={s.hud}>
        <span>
          <i className={s.live} aria-hidden="true" /> Tracking
        </span>
        <span>Beyond · 360°</span>
      </div>

      <div className={s.reticle} aria-hidden="true">
        <span className={s.ring} />
        <span className={s.ringDash} />
        <span className={s.cross} />
      </div>

      {b.answers.map((a, i) => (
        <span key={`${i}-${a}`} className={s.pin} data-i={i}>
          <i>{b.c.asks[i].k}</i>
          {a}
        </span>
      ))}

      <div className={s.ask} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {!b.sent && (
            <motion.p
              key={line}
              className={s.askLine}
              initial={b.reduce ? false : { opacity: 0, letterSpacing: "0.12em", filter: "blur(10px)" }}
              animate={{ opacity: 1, letterSpacing: "-0.02em", filter: "blur(0px)", transition: { duration: 0.9, ease: EASE } }}
              exit={{ opacity: 0, filter: "blur(8px)", transition: { duration: 0.22 } }}
            >
              {line}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>{b.sent && <Wrap b={b} />}</AnimatePresence>

      <div className={s.hudFoot}>
        <span>X 0.00 · Y 1.62 · Z 0.00</span>
        <span>Stories you step into</span>
      </div>
    </div>
  );
}

// ===========================================================================
// 9x16 — a phone, and the brief is a DM with the team
// ===========================================================================
type Msg = { id: string; me?: boolean; text: ReactNode };

function Phone({ b }: { b: Brief }) {
  const { c, answers, asking, sent, reduce } = b;
  const [named, setNamed] = useState(false); // the name is in; the e-mail is asked
  const [tries, setTries] = useState<string[]>([]); // e-mails that weren't
  const first = b.name.trim().split(/\s+/)[0] ?? "";

  // the whole conversation so far, as it stands
  const msgs = useMemo<Msg[]>(() => {
    const list: Msg[] = [
      { id: "hi", text: "Hey! You’re through to the 9x16 team." },
      { id: "q0", text: c.asks[0].q },
    ];
    if (answers[0]) {
      const ack = answers[0] === "Something else" ? "Intriguing." : "Love that.";
      list.push({ id: "a0", me: true, text: answers[0] }, { id: "q1", text: `${ack} ${c.asks[1].q}` });
    }
    if (answers[1]) {
      const ack = answers[1] === "Not sure yet" ? "We’ll work it out together." : "Now we’re talking.";
      list.push({ id: "a1", me: true, text: answers[1] }, { id: "who", text: `${ack} Who are we talking to?` });
    }
    if (named) list.push({ id: "name", me: true, text: b.name.trim() }, { id: "mail", text: `Nice to meet you, ${first}. Best e-mail for you?` });
    tries.forEach((x, i) =>
      list.push({ id: `try${i}`, me: true, text: x }, { id: `oops${i}`, text: "Hmm, that doesn’t look like an e-mail. Mind checking it?" })
    );
    if (sent)
      list.push(
        { id: "email", me: true, text: b.email.trim() },
        { id: "done", text: "Perfect. Your brief is open in your mail app: press send and we’ll be in your inbox within a day." },
        {
          id: "again",
          text: (
            <a className={s.msgLink} href={b.link}>
              Open the brief again ↗
            </a>
          ),
        }
      );
    return list;
  }, [c, answers, named, tries, sent, b.name, b.email, b.link, first]);

  // the team's messages arrive one by one, each after a moment of typing; yours at once
  const [shown, setShown] = useState(0);
  const visible = Math.min(shown, msgs.length);
  const coming = visible < msgs.length ? msgs[visible] : null;
  useEffect(() => {
    if (shown >= msgs.length) return;
    const next = msgs[shown];
    const text = typeof next.text === "string" ? next.text : "";
    const ms = reduce || next.me ? 0 : shown === 0 ? 1500 : 520 + Math.min(900, text.length * 12);
    const id = window.setTimeout(() => setShown((n) => n + 1), ms);
    return () => window.clearTimeout(id);
  }, [shown, msgs, reduce]);

  const ready = !coming;
  const choosing = ready && asking;
  const typing = ready && !asking && !sent; // the message box is yours

  // keep the newest message in view
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [visible, coming, choosing, reduce]);

  // with a mouse, the cursor goes to the message box when it's your turn to type
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (typing && window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, [typing, named]);

  const value = named ? b.email : b.name;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typing || !value.trim()) return;
    if (!named) return setNamed(true);
    if (!valid(b.email)) {
      setTries((t) => [...t, b.email.trim()]);
      b.setEmail("");
      return;
    }
    b.send();
  };

  const shownMsgs = msgs.slice(0, visible);
  return (
    <div className={s.phone}>
      <div className={s.status} aria-hidden="true">
        <PhoneClock />
        <span className={s.island} />
        <span className={s.signal}>
          <svg viewBox="0 0 18 11">
            <rect x="0" y="7" width="3" height="4" rx="0.8" />
            <rect x="5" y="5" width="3" height="6" rx="0.8" />
            <rect x="10" y="2.5" width="3" height="8.5" rx="0.8" />
            <rect x="15" y="0" width="3" height="11" rx="0.8" />
          </svg>
          <svg viewBox="0 0 26 12">
            <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.5" />
            <rect x="2.5" y="2.5" width="16" height="7" rx="1.5" />
            <rect x="24" y="4" width="1.6" height="4" rx="0.8" opacity="0.5" />
          </svg>
        </span>
      </div>

      <header className={s.chatHead}>
        <span className={s.avatar}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} alt="" />
        </span>
        <span className={s.who}>
          <b>16x9 studio</b>
          <i>
            <em className={s.online} aria-hidden="true" /> 9x16 team · Active now
          </i>
        </span>
      </header>

      <div className={s.thread} ref={thread} aria-live="polite">
        <span className={s.day}>Today</span>
        {shownMsgs.map((m, i) => {
          const next = shownMsgs[i + 1];
          const tail = next ? !!next.me !== !!m.me : !(coming && !coming.me && !m.me);
          return (
            <div key={m.id} className={`${s.msg} ${m.me ? s.me : s.them}`} data-tail={tail || undefined}>
              {m.text}
            </div>
          );
        })}
        {coming && !coming.me && (
          <div className={`${s.msg} ${s.them} ${s.typingDots}`} data-tail="" role="status" aria-label="16x9 is typing">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>

      <div className={s.replies} data-on={choosing || undefined}>
        {choosing &&
          c.asks[answers.length].opts.map((o, i) => (
            <button key={o} type="button" className={s.reply} style={{ animationDelay: `${i * 45}ms` }} onClick={() => b.pick(o)}>
              {o}
            </button>
          ))}
      </div>

      <form className={s.composer} onSubmit={submit}>
        <input
          ref={input}
          type={named ? "email" : "text"}
          inputMode={named ? "email" : "text"}
          autoComplete={named ? "email" : "name"}
          aria-label={named ? "Your e-mail" : "Your name"}
          placeholder={sent ? "Brief sent to your mail app" : !typing ? (choosing ? "Tap a reply above" : "Message…") : named ? "Your e-mail…" : "Your name…"}
          value={typing ? value : ""}
          onChange={(e) => (named ? b.setEmail(e.target.value) : b.setName(e.target.value))}
          disabled={!typing}
        />
        <button type="submit" aria-label="Send" disabled={!typing || !value.trim()}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
      <span className={s.home} aria-hidden="true" />
    </div>
  );
}

function PhoneClock() {
  const now = useNow();
  return <span suppressHydrationWarning>{now ? dubaiTime(now) : "9:41"}</span>;
}

// ===========================================================================
// THE DECK — under a screen: the replies, then who you are, then done
// ===========================================================================
function Deck({ b }: { b: Brief }) {
  const { c, step, asking, sent, room } = b;
  const total = c.asks.length + 1;
  const at = sent ? total : Math.min(step, c.asks.length) + 1;
  const [tried, setTried] = useState(false);
  const problem = !b.name.trim() ? "Tell us your name first." : !valid(b.email) ? "That e-mail doesn’t look quite right." : "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (problem) return setTried(true);
    setTried(false);
    b.send();
  };

  return (
    <div className={s.deckBody}>
      <div className={s.deckHead}>
        <span className={s.lab}>{sent ? "Brief ready" : asking ? "Your answer" : "Last thing"}</span>
        <span className={s.prog} aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} data-on={i < at || undefined} />
          ))}
        </span>
        <span className={s.lab}>
          {pad2(at)} / {pad2(total)}
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={sent ? "sent" : asking ? `${room}-${step}` : "form"}
          className={s.deckRow}
          initial={b.reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } }}
          exit={{ opacity: 0, y: -8, transition: { duration: b.reduce ? 0 : 0.18 } }}
        >
          {sent ? (
            <>
              <a className={s.send} href={b.link}>
                Open the brief again <i aria-hidden="true">↗</i>
              </a>
              <CopyMail className={s.chip} />
              <button type="button" className={s.ghost} onClick={b.again}>
                Start over
              </button>
            </>
          ) : asking ? (
            c.asks[step].opts.map((o) => (
              <button key={o} type="button" className={s.chip} onClick={() => b.pick(o)}>
                {o}
              </button>
            ))
          ) : (
            <form className={s.form} onSubmit={submit} noValidate>
              <label className={s.field}>
                <span>Your name</span>
                <input value={b.name} onChange={(e) => b.setName(e.target.value)} autoComplete="name" />
              </label>
              <label className={s.field}>
                <span>E-mail</span>
                <input type="email" inputMode="email" value={b.email} onChange={(e) => b.setEmail(e.target.value)} autoComplete="email" />
              </label>
              <button type="submit" className={s.send}>
                Send the brief <i aria-hidden="true">↗</i>
              </button>
              <p className={s.note} data-err={(tried && !!problem) || undefined} aria-live="polite">
                {tried && problem ? problem : "Opens your mail app with the brief written out. Nothing goes until you press send."}
              </p>
            </form>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function CopyMail({ className, label = `Copy ${STUDIO.email}` }: { className?: string; label?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => setDone(false), 1600);
    return () => window.clearTimeout(id);
  }, [done]);
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        navigator.clipboard
          ?.writeText(STUDIO.email)
          .then(() => setDone(true))
          .catch(() => {})
      }
    >
      {done ? "Copied" : label}
    </button>
  );
}

// ===========================================================================
// REACH — the e-mail, the studio and its clock, the partners' phones
// ===========================================================================
function Reach({ reduce }: { reduce: boolean }) {
  const now = useNow();
  const open = now ? studioIn(now) : null;
  return (
    <motion.section
      className={s.reach}
      aria-label="How to reach us"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 1, duration: 0.9 } }}
    >
      <div className={s.reachRow}>
        <div className={s.cell}>
          <span className={s.lab}>Or write to us</span>
          <a className={s.mail} href={`mailto:${STUDIO.email}`}>
            {STUDIO.email}
          </a>
          <CopyMail className={s.copy} label="Copy address" />
        </div>
        <div className={s.cell}>
          <span className={s.lab}>The studio</span>
          <span>{STUDIO.city}</span>
          <span className={s.clock} suppressHydrationWarning>
            <i className={s.dot} data-in={open || undefined} aria-hidden="true" />
            {now ? `${dubaiTime(now)} · ${open ? "In the studio" : "Out of hours"}` : "Dubai time"}
          </span>
        </div>
        <div className={s.cell}>
          <span className={s.lab}>Partners</span>
          {OFFICES.map((o) => (
            <a key={o.name} href={`tel:${o.tel}`} className={s.tel}>
              <span>{o.name.split(" ")[0]}</span>
              {o.phone}
            </a>
          ))}
        </div>
      </div>
      <div className={s.foot}>
        <span suppressHydrationWarning>© {new Date().getFullYear()} 16x9 &amp; Beyond</span>
        <span>Stories beyond the frame</span>
      </div>
    </motion.section>
  );
}
