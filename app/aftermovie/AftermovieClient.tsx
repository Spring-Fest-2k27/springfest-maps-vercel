"use client";
import { useState, useRef } from "react";

// Replace videoId with the official 2027 YouTube ID and set sourceYear to 2027 when released.
const featured = { year: 2027, title: "Crimson Coruscation", videoId: "zQKl8S2yNoM", sourceYear: 2025 };
const editions = [
  { year: 2025, title: "Magical Masquerade", id: "zQKl8S2yNoM" },
  { year: 2023, title: "Ambrosial Arabia", id: "QfM0xUC0Xng" },
];
const youtube = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export default function AftermovieClient() {
  const [playing, setPlaying] = useState(false);
  const [thumbReady, setThumbReady] = useState(false);
  const playerButton = useRef<HTMLButtonElement>(null);
  const close = () => { setPlaying(false); requestAnimationFrame(() => playerButton.current?.focus()); };
  const previewLabel = featured.sourceYear === featured.year ? null : `${featured.sourceYear} preview`;
  return (
    <section className="sf-cinema" aria-labelledby="sf-cinema-title" onKeyDown={(event) => { if (event.key === "Escape" && playing) close(); }}>

      <div className="sf-cinema__content">
        <h1 className="sf-cinema__heading" id="sf-cinema-title">Aftermovie</h1>
        <div className="sf-cinema__feature">
          <div className="sf-cinema__frame">
            {playing ? <iframe src={`https://www.youtube-nocookie.com/embed/${featured.videoId}?autoplay=1&rel=0&playsinline=1`} title={`Spring Fest ${featured.sourceYear} aftermovie`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> :
              <button ref={playerButton} type="button" className="sf-cinema__poster" onClick={() => setPlaying(true)} aria-label={`Play ${featured.sourceYear} aftermovie${previewLabel ? ` as the ${featured.year} preview` : ""}`}>
                {/* A local artwork fallback remains visible if YouTube's thumbnail is unavailable. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={`sf-cinema__thumb${thumbReady ? " is-ready" : ""}`} src={`https://i.ytimg.com/vi/${featured.videoId}/hqdefault.jpg`} alt="" onLoad={() => setThumbReady(true)} onError={() => setThumbReady(false)} />
                <span className="sf-cinema__shade" />
                <span className="sf-cinema__film-copy"><span className="sf-cinema__year">SPRING FEST {featured.year}</span><span className="sf-cinema__film-name">{featured.title}</span></span>
                <span className="sf-cinema__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg></span>
              </button>}
          </div>
          {playing && <div className="sf-cinema__controls"><button type="button" onClick={close}>Close film</button><a href={youtube(featured.videoId)} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a></div>}
        </div>
        <section className="sf-cinema__archive" aria-label="Previous editions">
          <h2>Previous editions</h2>
          <div className="sf-cinema__grid">{editions.map((edition) => <a key={edition.year} className={`sf-cinema__card sf-cinema__card--${edition.year}`} href={youtube(edition.id)} target="_blank" rel="noopener noreferrer" aria-label={`Watch Spring Fest ${edition.year}: ${edition.title}`}><span className="sf-cinema__card-year">{edition.year}</span><span className="sf-cinema__card-name">{edition.title}</span><span className="sf-cinema__card-action">Watch film <span aria-hidden="true">↗</span></span></a>)}</div>
        </section>
      </div>

    </section>
  );
}
