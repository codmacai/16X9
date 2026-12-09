"use client";

import { useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import RoomSwitch from "../hero4/room-switch";
import { Band, rootClass } from "./_shared/chrome";
import Footer from "./_shared/footer";
import Live916 from "./live-916";
import Services916 from "./services-916";
import styles from "./accounts.module.css";
import { useSmoothWheel } from "./smooth-wheel";

// ===========================================================================
// WORK, 9x16 — it opens on the accounts we run: black cards, each a 9:16
// frame with the brand's logo, where the account's own Instagram feed comes
// up, live, as you point at it, and each opening the account on Instagram
// (live-916.tsx). Then what we do: the services, as cards, three across
// (services-916.tsx); then the footer.
// ===========================================================================

export default function Accounts() {
  const reduce = !!useReducedMotion();
  const router = useRouter();
  // the page glides on the wheel
  useSmoothWheel(true);
  return (
    <main className={`${rootClass} ${styles.page}`}>
      <Band crumb="Index" center={<RoomSwitch room="9x16" onSwitch={(k) => router.replace(`/work?format=${k}`, { scroll: false })} tone="light" />} />
      <Live916 reduce={reduce} />
      <Services916 reduce={reduce} />
      <Footer />
    </main>
  );
}
