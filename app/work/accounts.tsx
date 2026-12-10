"use client";

import { useState } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import RoomSwitch from "../hero4/room-switch";
import { Band, rootClass, toRoom } from "./_shared/chrome";
import { WORKS_9X16 } from "./_shared/data";
import Footer from "./_shared/footer";
import Intro916 from "./intro-916";
import Accounts916 from "./accounts-916";
import Services916 from "./services-916";
import { Player } from "./profile";
import styles from "./accounts.module.css";
import { useSmoothWheel } from "./smooth-wheel";

// ===========================================================================
// WORK, 9x16 — it opens on one vertical frame in the dark, our reels playing
// in it (intro-916.tsx); a click on the frame plays the reel whole. The scroll
// brings up, over it, the accounts we run: black cards, each a 9:16 frame
// with the brand's logo, where the account's posts come up as a grid as you
// point at it, and each opening the account on Instagram (accounts-916.tsx).
// Then what we do: the services, as cards, three across (services-916.tsx);
// then the footer.
// ===========================================================================

export default function Accounts() {
  const reduce = !!useReducedMotion();
  const router = useRouter();
  // a reel in the opening's frame clicked: it plays full height, the others a scroll away
  const [work, setWork] = useState<number | null>(null);
  // the page glides on the wheel, except while a reel plays over it
  useSmoothWheel(work === null);
  return (
    <main className={`${rootClass} ${styles.page}`}>
      <Band
        crumb="Index"
        room="9x16"
        /* a reel playing: Back closes it first */
        onBack={work !== null ? () => setWork(null) : undefined}
        center={<RoomSwitch room="9x16" onSwitch={(k) => toRoom(router, k)} onAgain={() => toRoom(router, "9x16")} tone="light" />}
      />
      <Intro916 reduce={reduce} onOpen={setWork} />
      <Accounts916 reduce={reduce} />
      <Services916 />
      <Footer room="9x16" />
      <AnimatePresence>
        {work !== null && <Player key="work" reels={WORKS_9X16.slice(0, 5)} start={work} onClose={() => setWork(null)} dark />}
      </AnimatePresence>
    </main>
  );
}
