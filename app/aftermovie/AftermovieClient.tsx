"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { mountFilm } from "./film-player";

const films = [
  { year: 2025, name: "Magical Masquerade", id: "zQKl8S2yNoM", artwork: "/aftermovie/2025-panorama.webp" },
  { year: 2023, name: "Ambrosial Arabia", id: "QfM0xUC0Xng", artwork: "/aftermovie/archive-2023.webp" },
] as const;
type Film = (typeof films)[number];

function PlayIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 3l15 9-15 9z" /></svg>;
}

export default function AftermovieClient() {
  const [film, setFilm] = useState<Film>(films[0]);
  const [playing, setPlaying] = useState(false);
  const [session, setSession] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!playing || !host.current) return;
    return mountFilm(host.current, film.id, `Spring Fest ${film.year} official aftermovie`, () => setPlaying(false));
  }, [playing, film, session]);

  function play(next: Film) {
    setFilm(next);
    setPlaying(true);
    setSession(value => value + 1);
  }

  return (
    <section className="sf-cinema" id="aftermovie" aria-labelledby="sf-cinema-title" onKeyDown={event => {
      if (event.key === "Escape" && playing) {
        setPlaying(false);
        requestAnimationFrame(() => playButton.current?.focus({ preventScroll: true }));
      }
    }}>
      <picture className="sf-cinema__art" aria-hidden="true">
        <source media="(max-width:700px) and (orientation:portrait)" srcSet="/aftermovie/mobile-amphitheatre.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/aftermovie/amphitheatre.webp" alt="" fetchPriority="high" decoding="async" />
      </picture>
      <div className="sf-cinema__content">
        <h1 className="sf-cinema__heading" id="sf-cinema-title">Aftermovie</h1>
        <div className="sf-cinema__frame" aria-label="Aftermovie player" style={{ "--fallback": `url(${film.artwork})` } as CSSProperties}>
          {playing ? <div className="sf-cinema__player-host" ref={host} /> : (
            <button ref={playButton} className="sf-cinema__poster" type="button" onClick={() => play(film)} aria-label={`Play Spring Fest ${film.year} aftermovie`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={film.id} src={`https://i.ytimg.com/vi/${film.id}/hqdefault.jpg`} alt="" onError={event => { event.currentTarget.hidden = true; }} />
              <span className="sf-cinema__play"><PlayIcon /></span>
            </button>
          )}
        </div>
        <div className="sf-cinema__grid" role="group" aria-label="Choose a film">
          {films.map(edition => (
            <button key={edition.year} type="button" className="sf-cinema__card" data-year={edition.year} aria-pressed={film.year === edition.year} onClick={() => play(edition)} style={{ "--card": `url(${edition.artwork})` } as CSSProperties}>
              <span className="sf-cinema__card-year">{edition.year}</span>
              <span className="sf-cinema__card-name">{edition.name}</span>
              <span className="sf-cinema__card-action">Watch film <PlayIcon /></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
