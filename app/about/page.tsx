"use client";

import { useReducedMotion } from "framer-motion";
import { Band, rootClass } from "../work/_shared/chrome";
import { useHeavyWindowScroll } from "../work/heavy";
import Opening from "./opening";
import Clients from "./clients";
import Footer from "../work/_shared/footer";
import s from "./page.module.css";

// ===========================================================================
// WHO WE ARE — the studio, told as one long scroll in two movements:
//   1. Opening    — who we are: the line, with films set into it (paper)
//   2. Clients    — who trusted us: a dark room, a smoky light you move
//                   through it, the logos in their own colours where it falls
//   (The team and How we work are kept in ./_archive, off the page.)
//   then the footer, as on every page that scrolls (work/_shared/footer.tsx):
//   the selling line, Let's talk and how to reach us (#contact)
// The page has weight: the wheel sets where it's going and it glides there.
// ===========================================================================

export default function About() {
  const reduce = !!useReducedMotion();
  useHeavyWindowScroll(reduce);
  return (
    <main className={`${rootClass} ${s.page}`}>
      <Band section="About" crumb="Who we are" />
      <Opening />
      <Clients />
      <Footer />
    </main>
  );
}
