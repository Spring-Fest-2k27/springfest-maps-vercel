"use client";

import { useEffect, useState } from "react";
import eventsPaper from "./assets/paper-events.webp";
import registrationPaper from "./assets/paper-registration.webp";
import supportPaper from "./assets/paper-support.webp";
import accommodationPaper from "./assets/paper-accommodation.webp";
import generalPaper from "./assets/paper-general.webp";
import envelopeBack from "./assets/envelope-back.webp";
import envelopeFront from "./assets/envelope-front.webp";
import title from "./assets/title.webp";

const papers = [
  { id: "events", className: "faq-infographic faq-infographic-3", src: eventsPaper.src, alt: "Events info" },
  { id: "registration", className: "faq-infographic faq-infographic-2", src: registrationPaper.src, alt: "Registration guide" },
  { id: "support", className: "faq-infographic faq-infographic-5", src: supportPaper.src, alt: "Support guide" },
  { id: "accommodation", className: "faq-infographic faq-infographic-4", src: accommodationPaper.src, alt: "Accommodation info" },
  { id: "general", className: "faq-infographic", src: generalPaper.src, alt: "Spring Fest FAQ" },
];

export default function FaqPage() {
  // id of the currently raised paper (replaces the `active` variable)
  const [active, setActive] = useState<string | null>(null);

  // original <body class="faq-page"> -> add the class to body while this page is mounted
  useEffect(() => {
    document.body.classList.add("faq-page");
    return () => document.body.classList.remove("faq-page");
  }, []);

  // click anywhere else (background) drops the raised paper
  useEffect(() => {
    const drop = () => setActive(null);
    document.addEventListener("click", drop);
    return () => document.removeEventListener("click", drop);
  }, []);

  return (
    <div className="stage faq-stage">
      <img className="envelope" src={envelopeBack.src} alt="Envelope" />
      <img className="faq-title" src={title.src} alt="FAQ" />

      {papers.map((p) => (
        <img
          key={p.id}
          className={`${p.className}${active === p.id ? " paper-active" : ""}`}
          src={p.src}
          alt={p.alt}
          onClick={(e) => {
            e.stopPropagation();
            setActive((prev) => (prev === p.id ? null : p.id));
          }}
        />
      ))}

      <img className="envelope envelope-front" src={envelopeFront.src} alt="Envelope front" />
    </div>
  );
}
