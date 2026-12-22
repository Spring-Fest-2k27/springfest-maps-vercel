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

        <img
          className="envelope envelope-front"
          src="/assets/envelope-front.webp"
          alt="Envelope front"
        />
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
.faq-page,
.faq-page * {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
.faq-page {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  background: url(/assets/bg.webp) center / cover no-repeat fixed;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.faq-stage {
  position: relative;
  flex-shrink: 0;
  aspect-ratio: 1670 / 941;
  width: max(100vw, calc(100vh * 1670 / 941));
  overflow: hidden;
}
.faq-stage .envelope {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  display: block;
  /* let clicks pass through the envelope art to the papers behind it */
  pointer-events: none;
}
.faq-stage .envelope-front {
  position: absolute;
  inset: 0;
}
.faq-title {
  position: absolute;
  left: 50%;
  top: 13%;
  width: 15%;
  transform: translateX(-50%);
  pointer-events: none;
}

/* papers tucked into the envelope, behind the front flap */
.faq-infographic {
  position: absolute;
  left: 50%;
  top: 40%;
  width: 30%;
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
  left: 38%;
  top: 42%;
  width: 27%;
  transform: translateX(-50%) rotate(-6deg);
}
.faq-infographic-3 {
  left: 29%;
  top: 36%;
  width: 26%;
  transform: translateX(-50%) rotate(-11deg);
}
.faq-infographic-4 {
  left: 59%;
  top: 40%;
  transform: translateX(-50%) rotate(6deg);
}
.faq-infographic-5 {
  left: 71%;
  top: 36%;
  width: 26%;
  transform: translateX(-50%) rotate(11deg);
}
/* clicked paper lifts to the center-front, upright and enlarged */
.faq-infographic.paper-active {
  left: 50%;
  top: 13%;
  width: 31%;
  transform: translateX(-50%) rotate(0deg);
  z-index: 50;
  filter: drop-shadow(0 22px 40px rgba(0, 0, 0, 0.55));
}

.faq-viewer {
  display: none;
}

/* phones and portrait screens: one fixed screen, no page scroll */
@media (max-width: 760px), (max-height: 500px), (orientation: portrait) {
  html:has(.faq-page),
  html:has(.faq-page) body {
    height: 100%;
    overflow: hidden;
    overscroll-behavior: none;
  }
  .faq-page {
    height: 100vh;
    height: 100dvh;
    min-height: 0;
    background-attachment: scroll; /* "fixed" misbehaves on iOS */
  }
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

/* portrait: the envelope takes about 88% of the screen width */
@media (orientation: portrait) {
  .faq-stage {
    width: min(115vw, 960px);
    /* soften the flat bottom edge of the envelope art */
    -webkit-mask-image: linear-gradient(to bottom, #000 86%, transparent);
    mask-image: linear-gradient(to bottom, #000 86%, transparent);
  }
}

/* landscape phones: fit the whole stage inside the short screen */
@media (orientation: landscape) and (max-height: 500px) {
  .faq-stage {
    width: min(100vw, calc(100dvh * 1670 / 941));
  }
}
`;
