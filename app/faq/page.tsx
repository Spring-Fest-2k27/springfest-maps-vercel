"use client";

import { useState, type MouseEvent } from "react";

// DOM order matters: later papers are painted on top of earlier ones.
const PAPERS = [
  { id: "events", variant: "faq-infographic-3", alt: "Events info" },
  { id: "registration", variant: "faq-infographic-2", alt: "Registration guide" },
  { id: "support", variant: "faq-infographic-5", alt: "Support guide" },
  { id: "accommodation", variant: "faq-infographic-4", alt: "Accommodation info" },
  { id: "general", variant: "", alt: "Spring Fest FAQ" },
] as const;

type PaperId = (typeof PAPERS)[number]["id"];

export default function FaqPage() {
  const [active, setActive] = useState<PaperId | null>(null);

  const togglePaper = (e: MouseEvent<HTMLImageElement>, id: PaperId) => {
    e.stopPropagation(); // keep the background handler from dropping it again
    setActive((current) => (current === id ? null : id));
  };

  return (
    // click anywhere else (background) drops the raised paper
    <div className="faq-page" onClick={() => setActive(null)}>
      <style>{styles}</style>

      {/* eslint-disable @next/next/no-img-element */}
      <div className="faq-stage">
        <img className="envelope" src="/assets/envelope-back.webp" alt="Envelope" />
        <img className="faq-title" src="/assets/title.webp" alt="FAQ" />

        {PAPERS.map(({ id, variant, alt }) => (
          <img
            key={id}
            className={`faq-infographic ${variant} ${active === id ? "paper-active" : ""}`}
            src={`/assets/paper-${id}.webp`}
            alt={alt}
            onClick={(e) => togglePaper(e, id)}
          />
        ))}

        <img className="envelope" src="/assets/envelope-front.webp" alt="" />
      </div>

      {/* phones and portrait screens: full-size reader; tap anywhere to close */}
      {active && (
        <div className="faq-viewer">
          <img
            src={`/assets/paper-${active}.webp`}
            alt={PAPERS.find((p) => p.id === active)?.alt}
          />
        </div>
      )}
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

const styles = `
.sf-shell.sf-faq-route > .sf-content {
  margin: 0;
  padding: 0;
  width: 100%;
  max-width: none;
}
.sf-shell.sf-faq-route > .topbar {
  z-index: 60;
  justify-content: center;
  background: linear-gradient(to bottom, rgba(28, 2, 9, .94), rgba(28, 2, 9, .78) 68%, transparent);
}
@media (max-width: 1180px) {
  .sf-shell.sf-faq-route > .topbar { justify-content: flex-end; }
}

/* no page scroll on any screen */
html:has(.faq-page),
html:has(.faq-page) body {
  height: 100%;
  overflow: hidden;
  overscroll-behavior: none;
}

.faq-page,
.faq-page * {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
.faq-page {
  --nav-h: 104px; /* space kept clear for the navbar */
  --gap: 0px;    /* breathing room under the envelope */
  --scale: 1.2;   /* envelope size: 1 = fill the free height */
  width: 100%;
  height: 100vh;
  height: 100dvh;
  padding: var(--nav-h) 0 var(--gap);
  background: url(/assets/bg.webp) center / cover no-repeat;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
/* same shape as the cropped art, as large as fits below the navbar */
.faq-stage {
  position: relative;
  flex-shrink: 0;
  aspect-ratio: 1160 / 972;
  width: min(96vw, calc((100vh - var(--nav-h) - var(--gap)) * 1160 / 972 * var(--scale)));
  width: min(96vw, calc((100dvh - var(--nav-h) - var(--gap)) * 1160 / 972 * var(--scale)));
  overflow: hidden;
}
.faq-stage .envelope {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  /* let clicks pass through the envelope art to the papers behind it */
  pointer-events: none;
}
.faq-title {
  position: absolute;
  left: 50%;
  top: 10%;
  width: 16%;
  transform: translateX(-50%);
  pointer-events: none;
}

/* papers tucked into the envelope, behind the front flap */
.faq-infographic {
  position: absolute;
  left: 50%;
  top: 33%;
  width: 30.8%;
  transform: translateX(-50%);
  filter: drop-shadow(2px 4px 4px rgba(0, 0, 0, 0.25));
  cursor: pointer;
  transition: left 0.55s cubic-bezier(0.22, 0.8, 0.24, 1),
              top 0.55s cubic-bezier(0.22, 0.8, 0.24, 1),
              width 0.55s cubic-bezier(0.22, 0.8, 0.24, 1),
              transform 0.55s cubic-bezier(0.22, 0.8, 0.24, 1),
              filter 0.4s ease;
}
.faq-infographic-2 {
  left: 38.3%;
  top: 34.5%;
  width: 27.7%;
  transform: translateX(-50%) rotate(-6deg);
}
.faq-infographic-3 {
  left: 29.3%;
  top: 30%;
  width: 26.5%;
  transform: translateX(-50%) rotate(-11deg);
}
.faq-infographic-4 {
  left: 60.1%;
  top: 33%;
  transform: translateX(-50%) rotate(6deg);
}
.faq-infographic-5 {
  left: 71.1%;
  top: 30%;
  width: 26.5%;
  transform: translateX(-50%) rotate(11deg);
}

/* clicked paper lifts to the center-front, upright and enlarged */
.faq-infographic.paper-active {
  left: 50%;
  top: 0%;
  width: 60%;
  transform: translateX(-50%) rotate(0deg);
  z-index: 50;
  filter: drop-shadow(0 22px 40px rgba(0, 0, 0, 0.55));
}

.faq-viewer {
  display: none;
}

/* phones */
@media (max-width: 760px) {
  .faq-page { --nav-h: 72px; }
}

/* phones and portrait screens: full-size reader */
@media (max-width: 760px), (max-height: 500px), (orientation: portrait) {
  .faq-viewer {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 16px;
    background: rgba(0, 0, 0, 0.8);
    cursor: pointer;
  }
  .faq-viewer img {
    display: block;
    width: min(100%, 560px);
    height: auto;
    margin: auto; /* centres short papers, lets tall ones scroll from the top */
  }
}

/* short landscape phones */
@media (orientation: landscape) and (max-height: 700px) {
  .faq-page { --nav-h: 56px; --gap: 8px; --scale: 1; }
}
`;
