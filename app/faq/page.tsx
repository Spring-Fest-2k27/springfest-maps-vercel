"use client";

import { useEffect, useState } from "react";

const papers = [
  { id: "events", className: "faq-infographic faq-infographic-3", src: "/assets/paper-events.webp", alt: "Events info" },
  { id: "registration", className: "faq-infographic faq-infographic-2", src: "/assets/paper-registration.webp", alt: "Registration guide" },
  { id: "support", className: "faq-infographic faq-infographic-5", src: "/assets/paper-support.webp", alt: "Support guide" },
  { id: "accommodation", className: "faq-infographic faq-infographic-4", src: "/assets/paper-accommodation.webp", alt: "Accommodation info" },
  { id: "general", className: "faq-infographic", src: "/assets/paper-general.webp", alt: "Spring Fest FAQ" },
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
      <img className="envelope" src="/assets/envelope-back.webp" alt="Envelope" />
      <img className="faq-title" src="/assets/title.webp" alt="FAQ" />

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

      <img className="envelope envelope-front" src="/assets/envelope-front.webp" alt="Envelope front" />
    </div>
  );
}
