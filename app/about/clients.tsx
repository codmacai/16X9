"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { EASE } from "../work/_shared/chrome";
import s from "./clients.module.css";

// ===========================================================================
// CLIENTS — who has trusted us, as a wall in a dark room full of haze. A
// light moves through the smoke after the pointer, a little behind it the way
// a light carried through a room is, its glow catching the smoke round it and
// a fainter wake trailing where it's been. Where it falls on the wall the
// wall is lit, and the names there come up in their own colours; outside it
// they wait in the dark, pale outlines of themselves. Leave the room and the
// light drifts across the wall on its own (on a phone, it always does).
// As the room comes into view the light comes up and the names come in, row
// by row.
//
// The smoke and the light are one small WebGL shader, drawn at half size (it's
// all soft); the names are two layers laid one over the other, the pale and
// the coloured (public/about/clients/colour, scripts/colour-logos.py), the
// coloured one shown only inside the light through a mask that moves with it.
// The old room, with its hanging lamp, is kept in ./_archive/clients-lamp.tsx.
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
  // the haze: rising slowly and curling on itself
  vec2 q = p / uR * 1.3;
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.07)), fbm(q + vec2(5.2, 1.3) - vec2(t * 0.05, 0.0)));
  float smoke = fbm(q * 0.85 + 1.9 * w + vec2(-t * 0.03, t * 0.09));

  // where the light falls on the wall: a soft pool, its edge broken by the smoke
  float d = length(p - uLight) / uR;
  float pool = 1.0 - smoothstep(0.3, 1.05, d + (smoke - 0.5) * 0.4);
  // the light in the air: its glow through the smoke round it, and its wake
  float halo = exp(-d * d * 0.5);
  float dt = length(p - uTrail) / uR;
  float wake = exp(-dt * dt * 0.8);
  float air = (halo * 0.6 + wake * 0.35) * smoothstep(0.28, 0.9, smoke);

  vec3 warm = vec3(0.965, 0.94, 0.9);
  vec3 col = warm * (pool * (0.62 + 0.22 * smoke) + air * 0.4 + smoke * 0.03) * uOn;
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0; // no banding in the dark
  gl_FragColor = vec4(col, 1.0);
}`;

type Smoke = { draw: (light: [number, number], trail: [number, number], r: number, t: number, on: number) => void; size: (w: number, h: number) => void };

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
  const [uRes, uLight, uTrail, uR, uTime, uOn] = ["uRes", "uLight", "uTrail", "uR", "uTime", "uOn"].map(u);
  return {
    size(w, h) {
      canvas.width = Math.max(1, Math.round(w * SCALE));
      canvas.height = Math.max(1, Math.round(h * SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    },
    draw(light, trail, r, t, on) {
      gl.uniform2f(uLight, light[0] * SCALE, light[1] * SCALE);
      gl.uniform2f(uTrail, trail[0] * SCALE, trail[1] * SCALE);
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
  const on = useInView(ref, { once: true, amount: 0.35 });

  useEffect(() => {
    const room = ref.current;
    const canvas = canvasRef.current;
    const wall = wallRef.current;
    if (!room || !canvas || !wall || !on) return;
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
      const goal = pointer ?? (reduce ? start : drift(t));
      const k = reduce ? 1 : 1 - Math.exp(-dt / FOLLOW_MS);
      const kt = reduce ? 1 : 1 - Math.exp(-dt / TRAIL_MS);
      light[0] += (goal[0] - light[0]) * k;
      light[1] += (goal[1] - light[1]) * k;
      trail[0] += (light[0] - trail[0]) * kt;
      trail[1] += (light[1] - trail[1]) * kt;
      const up = reduce ? 1 : Math.min(1, (now - t0) / RISE_MS);
      const strength = up * up * (3 - 2 * up);

      smoke?.draw(light, trail, r, reduce ? 0 : t, strength);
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
