"use client";

import { useState } from "react";

const films = [
  { year: 2025, id: "zQKl8S2yNoM", title: "Magical Masquerade", sign: "masquerade" },
  { year: 2023, id: "QfM0xUC0Xng", title: "Ambrosial Arabia", sign: "arabia" },
];

function Courtyard({ backdrop = false }) {
  return (
    <picture id={backdrop ? "bleed" : undefined} aria-hidden="true">
      <source media="(max-aspect-ratio:1/1)" srcSet="/aftermovie/vertical.webp" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img id={backdrop ? undefined : "scene"} src="/aftermovie/original.webp" alt="" />
    </picture>
  );
}

export default function AftermovieClient() {
  const [selection, select] = useState({ index: 0, session: 0 });
  const film = films[selection.index];
  return (
    <section className="sf-cinema" aria-label="Aftermovies">
      <Courtyard backdrop />
      <h1>Aftermovies</h1>
      <div id="stage">
        <Courtyard />
        <div id="screen">
          <iframe
            key={selection.session}
            title={`Spring Fest ${film.year} aftermovie`}
            src={`https://www.youtube-nocookie.com/embed/${film.id}?playsinline=1&rel=0&autoplay=${selection.session ? 1 : 0}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; accelerometer; gyroscope"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <nav aria-label="Play an aftermovie">
          {films.map(({ year, title, sign }, index) => (
            <button type="button" key={year} aria-pressed={selection.index === index}
              onClick={() => select(prev => ({ index, session: prev.session + 1 }))}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/aftermovie/sign-${sign}.webp`} alt={`${year} ${title}`} />
            </button>
          ))}
        </nav>
      </div>
      <div className="sr" aria-live="polite">Spring Fest {film.year} aftermovie selected</div>
    </section>
  );
}
