"use client";

import { SERVICES_9X16, type Service } from "./_shared/data";
import SectionLabel from "./section-label";
import s from "./services.module.css";

// ===========================================================================
// WORK, 9x16 — what we do, under the accounts: the services as our white
// cards, each told in full. Each card is lit a warm white, in ink, as a
// museum's label is: "Service" and a small 9:16 frame — the shape we make
// for — at its head; its name large and light; a few sentences on what we do
// and, under a small label, everything it includes, as a list between fine
// rules. The cards are simply there, as the page reaches them — nothing comes
// in; pointed at, one lifts a little and the frame's corners close round it. Three across, two rows (two across on a tablet,
// one on a phone), each card its name over its words.
// ===========================================================================

export default function Services916() {
  return (
    <section className={s.services} aria-labelledby="services-title">
      {/* there from the start, as the cards are */}
      <SectionLabel no="02" id="services-title" reduce>
        Our services
      </SectionLabel>
      <div className={s.row3}>
        {SERVICES_9X16.map((sv) => (
          <Card key={sv.name.join(" ")} sv={sv} />
        ))}
      </div>
    </section>
  );
}

function Card({ sv }: { sv: Service }) {
  // open from the first frame (.on): nothing on the card comes in
  return (
    <article className={`${s.slot} ${s.on}`}>
      <div className={s.hold}>
        {/* the frame's corners, closing round the card as it's pointed at */}
        <i className={s.corners} aria-hidden="true">
          <b />
          <b />
          <b />
          <b />
        </i>
        <div className={s.card}>
          <div className={s.side}>
            <header className={s.head}>
              <span>Service</span>
              <i className={s.glyph} aria-hidden="true" />
            </header>
            <h3 className={s.name}>
              {sv.name.map((line) => (
                <span key={line} className={s.mask}>
                  <span className={s.rise}>
                    {line}
                  </span>
                </span>
              ))}
            </h3>
          </div>
          <div className={s.body}>
            <p className={s.about}>{sv.about}</p>
            <p className={s.lab}>What&apos;s included</p>
            <ul className={s.includes}>
              {sv.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}
