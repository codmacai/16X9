"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { EASE } from "../work/_shared/chrome";
import s from "./clients.module.css";

// ===========================================================================
// CLIENTS — who has trusted us, as a wall in a dark room with a faint haze. A
// small lamp hangs at the top in the middle, and a fine, smooth ray comes down
// from it. The lamp turns after the pointer, a little behind it, the way a
// heavy lamp swings, and where its ray lands the smoke there is lit from
// inside, curling slowly round the spot behind the names, and the names there
// come up in their own colours; outside it they wait in the
// dark, pale outlines of themselves. A fainter glow trails where the light has
// just been. Leave the room and the beam sweeps the wall on its own (on a
// phone, it always does). As the room comes into view the lamp comes on and
// the names come in, row by row.
//
// The smoke, the beam and the light on the wall are one small WebGL shader,
// drawn at half size (it's all soft); the lamp itself is drawn in CSS and
// turned toward where the beam lands. The names are two layers laid one over
// the other, the pale and the coloured (public/about/clients/colour,
// scripts/colour-logos.py), the coloured one shown only inside the light
// through a mask that moves with it. The earlier room, the lamp and a plain
// cone of light without the smoke, is kept in ./_archive/clients-lamp.tsx.
// ===========================================================================

const CLIENTS = [
  ["zarina", "Zarina"],
  ["dm", "DM"],
  ["24print", "24print"],
  ["gms", "GMS"],
  ["fedoriv", "Fedoriv"],
  ["watsons", "Watsons"],
  ["softserve", "SoftServe"],
  ["readdle", "Readdle"],
  ["macpaw", "MacPaw"],
  ["ajax", "Ajax"],
  ["nova-poshta", "Nova Poshta"],
  ["oschadbank", "Oschadbank"],
  ["olx", "OLX"],
  ["google", "Google"],
  ["coca-cola", "Coca-Cola"],
  ["pg", "P&G"],
  ["avon", "Avon"],
  ["gsk", "GSK"],
  ["yodezeen", "YODEZEEN"],
  ["colgate", "Colgate"],
] as const;

const SCALE = 0.5; // the shader's pixels per CSS pixel
const FOLLOW_MS = 190; // how closely the light follows the pointer
const TRAIL_MS = 620; // ...and its wake, further behind
const RISE_MS = 1800; // the light coming up as the room comes into view

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform vec2 uLight;
uniform vec2 uTrail;
uniform vec2 uLamp;
uniform float uLampW;
uniform float uR;
uniform float uTime;
uniform float uOn;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float t = uTime;
  // the room's haze: faint and even, drifting slowly up
  vec2 q = p / uR * 1.1;
  vec2 w = vec2(fbm(q * 0.6 + vec2(0.0, t * 0.05)), fbm(q * 0.6 + vec2(5.2, 1.3) - vec2(t * 0.04, 0.0)));
  float n = fbm(q + 1.2 * w + vec2(-t * 0.025, t * 0.07));
  float haze = 0.48 + 0.52 * smoothstep(0.22, 0.78, n);

  // the beam: a fine, smooth ray from the lamp's face to where it lands, widening only a little
  vec2 v = uLight - uLamp;
  float len = max(length(v), 1.0);
  vec2 dir = v / len;
  vec2 rel = p - uLamp;
  float k = dot(rel, dir) / len; // 0 at the lamp, 1 where it lands
  float kk = clamp(k, 0.0, 1.0);
  float across = abs(rel.x * dir.y - rel.y * dir.x);
  float x = across / mix(uLampW * 0.55, uR * 0.38, kk);
  float shaft = exp(-x * x * 2.6) * smoothstep(-0.02, 0.06, k) * (1.0 - smoothstep(0.8, 1.15, k));
  float beam = shaft * mix(0.2, 0.11, kk) * mix(1.0, haze, 0.3);

  // where it lands: smoke lit from inside, curling round the spot behind the name — a cloud,
  // not a disc; brightest at its heart, so the name there reads in its colours
  vec2 c = p - uLight;
  float d = length(c) / uR;
  float a = t * 0.12 + (1.0 - clamp(d, 0.0, 1.0)) * 0.5; // it turns a little, slower further out
  vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * c / uR;
  vec2 cw = vec2(fbm(r * 1.6 + vec2(0.0, t * 0.12)), fbm(r * 1.6 + vec2(3.7, 8.1) - vec2(t * 0.09, 0.0)));
  float puff = fbm(r * 2.2 + 1.6 * cw + vec2(0.0, -t * 0.1));
  float cloud = exp(-d * d * 1.25) * (0.2 + 0.95 * smoothstep(0.3, 0.8, puff));
  float heart = exp(-d * d * 4.5);
  // and a smoky wake where it's just been
  float dt = length(p - uTrail) / uR;
  float wake = exp(-dt * dt * 1.1) * smoothstep(0.35, 0.85, n) * 0.12;
  // the lamp's own glow, round its face
  float dl = length(p - uLamp) / uLampW;
  float glow = exp(-dl * dl * 0.35) * 0.32;

  vec3 warm = vec3(0.965, 0.94, 0.9);
  float light = cloud * 0.58 + heart * 0.36 + beam + wake + glow + 0.03 * haze * haze;
  vec3 col = warm * light * uOn;
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0; // no banding in the dark
  gl_FragColor = vec4(col, 1.0);
}`;

type Pt = [number, number];
type Smoke = { draw: (light: Pt, trail: Pt, lamp: Pt, lampW: number, r: number, t: number, on: number) => void; size: (w: number, h: number) => void };

/** The haze and the light, in WebGL; null where there's no WebGL (the CSS light takes over). */
function smokeOn(canvas: HTMLCanvasElement): Smoke | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const shader = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VERT);
  const fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uRes, uLight, uTrail, uLamp, uLampW, uR, uTime, uOn] = ["uRes", "uLight", "uTrail", "uLamp", "uLampW", "uR", "uTime", "uOn"].map(u);
  return {
    size(w, h) {
      canvas.width = Math.max(1, Math.round(w * SCALE));
      canvas.height = Math.max(1, Math.round(h * SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    },
    draw(light, trail, lamp, lampW, r, t, on) {
      gl.uniform2f(uLight, light[0] * SCALE, light[1] * SCALE);
      gl.uniform2f(uTrail, trail[0] * SCALE, trail[1] * SCALE);
      gl.uniform2f(uLamp, lamp[0] * SCALE, lamp[1] * SCALE);
      gl.uniform1f(uLampW, (lampW / 2) * SCALE);
      gl.uniform1f(uR, r * SCALE);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uOn, on);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** The names on the wall: pale (`colour` false) or in their own colours. */
function Names({ on, reduce, colour }: { on: boolean; reduce: boolean; colour?: boolean }) {
  return (
    <ul className={`${s.names} ${colour ? s.colour : s.pale}`} aria-hidden={colour || undefined}>
      {CLIENTS.map(([file, name], i) => (
        <motion.li
          key={file}
          className={s.name}
          initial={{ opacity: 0, y: 14 }}
          animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={reduce ? { duration: 0 } : { duration: 1, ease: EASE, delay: 0.9 + Math.floor(i / 5) * 0.12 + (i % 5) * 0.05 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={colour ? `/about/clients/colour/${file}.webp` : `/about/clients/${file}.webp`}
            alt={colour ? "" : name}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </motion.li>
      ))}
    </ul>
  );
}

export default function Clients() {
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null); // the lamp: where it hangs, and turns
  const on = useInView(ref, { once: true, amount: 0.35 });

  useEffect(() => {
    const room = ref.current;
    const canvas = canvasRef.current;
    const wall = wallRef.current;
    const rig = rigRef.current;
    if (!room || !canvas || !wall || !rig || !on) return;
    const smoke = smokeOn(canvas);
    if (!smoke) room.classList.add(s.noGl);

    let w = 0;
    let h = 0;
    let r = 180; // the light's reach on the wall, px
    const fit = () => {
      w = room.clientWidth;
      h = room.clientHeight;
      r = Math.max(130, Math.min(230, w * 0.13));
      smoke?.size(w, h);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(room);

    // where the light is heading: the pointer, while it's in the room; else a slow drift over the wall
    let pointer: [number, number] | null = null;
    const drift = (t: number): [number, number] => {
      const cx = wall.offsetLeft + wall.offsetWidth / 2;
      const cy = wall.offsetTop + wall.offsetHeight / 2;
      return [cx + Math.sin(t * 0.21) * wall.offsetWidth * 0.4, cy + Math.sin(t * 0.33 + 1.2) * wall.offsetHeight * 0.42];
    };
    const start = drift(0);
    const light: [number, number] = [...start];
    const trail: [number, number] = [...start];
    const move = (e: PointerEvent) => {
      const box = room.getBoundingClientRect();
      pointer = [e.clientX - box.left, e.clientY - box.top];
    };
    const leave = () => (pointer = null);
    const fine = window.matchMedia("(hover: hover)").matches;
    if (fine) {
      room.addEventListener("pointermove", move, { passive: true });
      room.addEventListener("pointerleave", leave);
    }

    let seen = true;
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(room);

    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const t = (now - t0) / 1000;
      // the lamp's face, and where its beam is heading (never above it: it only turns so far)
      const lamp: Pt = [w / 2, rig.offsetTop + 7];
      const lampW = (rig.firstElementChild as HTMLElement | null)?.offsetWidth ?? 100;
      const aim = pointer ?? (reduce ? start : drift(t));
      const goal: Pt = [aim[0], Math.max(lamp[1] + 160, aim[1])];
      const k = reduce ? 1 : 1 - Math.exp(-dt / FOLLOW_MS);
      const kt = reduce ? 1 : 1 - Math.exp(-dt / TRAIL_MS);
      light[0] += (goal[0] - light[0]) * k;
      light[1] += (goal[1] - light[1]) * k;
      trail[0] += (light[0] - trail[0]) * kt;
      trail[1] += (light[1] - trail[1]) * kt;
      const up = reduce ? 1 : Math.min(1, (now - t0) / RISE_MS);
      const strength = up * up * (3 - 2 * up);

      smoke?.draw(light, trail, lamp, lampW, r, reduce ? 0 : t, strength);
      // the lamp turned toward where its beam lands
      const tilt = (-Math.atan2(light[0] - lamp[0], light[1] - lamp[1]) * 180) / Math.PI;
      rig.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
      rig.parentElement!.style.opacity = strength.toFixed(3);
      // the names in their colours inside the light, pale outside it
      room.style.setProperty("--lx", `${light[0].toFixed(1)}px`);
      room.style.setProperty("--ly", `${light[1].toFixed(1)}px`);
      wall.style.setProperty("--lx", `${(light[0] - wall.offsetLeft).toFixed(1)}px`);
      wall.style.setProperty("--ly", `${(light[1] - wall.offsetTop).toFixed(1)}px`);
      wall.style.setProperty("--r", `${(r * strength).toFixed(1)}px`);

      // still: draw again only when the pointer moves; else every frame while the room is on screen
      if (seen && !(reduce && !pointer)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const nudge = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    if (reduce) room.addEventListener("pointermove", nudge, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      room.removeEventListener("pointermove", move);
      room.removeEventListener("pointerleave", leave);
      room.removeEventListener("pointermove", nudge);
    };
  }, [on, reduce]);

  return (
    <section ref={ref} id="clients" className={s.room} aria-labelledby="clients-title">
      <canvas ref={canvasRef} className={s.smoke} aria-hidden="true" />
      <span className={s.pool} aria-hidden="true" />
      {/* the lamp, hanging at the top: its stem stays, the lamp turns */}
      <div className={s.lamp} aria-hidden="true">
        <span className={s.stem} />
        <div ref={rigRef} className={s.rig}>
          <span className={s.box} />
        </div>
      </div>

      <div className={s.head}>
        <motion.p
          className={s.label}
          initial={{ opacity: 0 }}
          animate={{ opacity: on ? 0.6 : 0 }}
          transition={{ duration: reduce ? 0 : 1, delay: reduce ? 0 : 0.5 }}
        >
          Clients
        </motion.p>
        <h2 id="clients-title" className={s.title}>
          <span className={s.mask}>
            <motion.span
              className={s.titleIn}
              initial={{ y: "105%" }}
              animate={{ y: on ? 0 : "105%" }}
              transition={reduce ? { duration: 0 } : { duration: 1.2, ease: EASE, delay: 0.6 }}
            >
              Who trusted us
            </motion.span>
          </span>
        </h2>
        <motion.p
          className={s.hint}
          initial={{ opacity: 0 }}
          animate={{ opacity: on ? 0.5 : 0 }}
          transition={{ duration: reduce ? 0 : 1, delay: reduce ? 0 : 1.6 }}
        >
          Bring the light to a name
        </motion.p>
      </div>

      <div ref={wallRef} className={s.wall}>
        <Names on={on} reduce={reduce} />
        <Names on={on} reduce={reduce} colour />
      </div>

      <span className={s.grain} aria-hidden="true" />
    </section>
  );
}
