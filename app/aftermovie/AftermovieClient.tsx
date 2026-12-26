"use client";

import { useLayoutEffect, useRef, useState } from "react";

const films = [
  { year: 2025, id: "zQKl8S2yNoM", title: "Magical Masquerade", sign: "masquerade" },
  { year: 2023, id: "QfM0xUC0Xng", title: "Ambrosial Arabia", sign: "arabia" },
];

function Courtyard() {
  return (
    <picture aria-hidden="true">
      <source media="(max-aspect-ratio:1/1)" srcSet="/aftermovie/vertical.webp" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img id="scene" src="/aftermovie/original.webp" alt="" />
    </picture>
  );
}

export default function AftermovieClient() {
  const [selection, select] = useState({ index: 0, session: 0, visit: 0 });
  const film = films[selection.index];
  const screen = useRef<HTMLDivElement>(null);

  // Visited pages stay alive in the background, and the player would keep playing there.
  // Leaving empties it at once and puts a fresh, paused player in place for the next visit.
  useLayoutEffect(() => {
    const box = screen.current;
    return () => {
      box?.querySelector("iframe")?.contentWindow?.location.replace("about:blank");
      select((prev) => ({ index: prev.index, session: 0, visit: prev.visit + 1 }));
    };
  }, []);

  return (
    <section className="sf-cinema" aria-label="Aftermovies">
      <h1>Aftermovies</h1>
      <div id="stage">
        <Courtyard />
        <div id="screen" ref={screen}>
          <iframe
            key={`${selection.visit}-${selection.session}`}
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
              onClick={() => select(prev => ({ ...prev, index, session: prev.session + 1 }))}>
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
