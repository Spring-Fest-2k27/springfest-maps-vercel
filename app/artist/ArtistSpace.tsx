"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

type Artist = {
  name: string;
  poster: string;
  alt: string;
  teaser?: string;
};

export const defaultLineup: Artist[] = [
  { name: "", poster: "/artist-assets/day-1.webp", alt: "" },
  { name: "", poster: "/artist-assets/day-2.webp", alt: "" },
  { name: "", poster: "/artist-assets/day-3.webp", alt: "" },
];

const nights = ["One", "Two", "Three"];

export default function ArtistSpace({ lineup = defaultLineup }: { lineup?: Artist[] }) {
  const [selectedDay, setSelectedDay] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const artists = defaultLineup.map((fallback, index) => ({ ...fallback, ...lineup[index] }));

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + artists.length - 1) % artists.length; break;
      case "ArrowRight": next = (index + 1) % artists.length; break;
      case "Home": next = 0; break;
      case "End": next = artists.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelectedDay(next);
    tabs.current[next]?.focus();
  }

  function openVideo(source: string, button: HTMLButtonElement) {
    if (!video.current || !dialog.current || dialog.current.open) return;
    trigger.current = button;
    video.current.src = source;
    dialog.current.showModal();
    void video.current.play().catch(() => {});
  }

  function closeVideo() {
    if (video.current) {
      video.current.pause();
      video.current.removeAttribute("src");
      video.current.load();
    }
    trigger.current?.focus();
    trigger.current = null;
  }

  return (
    <section className="sf-lineup" data-sf-artists="" aria-labelledby={id + "-title"}>
      <div className="sf-scenery" aria-hidden="true">
        {/* Decorative artwork supplied with the artist page. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="sf-dragon" src="/artist-assets/courtyard-dragon.webp" alt="" width={1024} height={1536} />
      </div>
      <div className="sf-embers" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => <i key={index} />)}
      </div>
      <div className="sf-lineup-content">
        <header className="sf-lineup-intro">
          <div className="sf-intro-copy">
            <p className="sf-theme"><span aria-hidden="true" /> Crimson Coruscation <span aria-hidden="true" /></p>
            <h1 id={id + "-title"}>Meet the Artists</h1>
            <p className="sf-lineup-description">Three nights of live music at Spring Fest 2027.</p>
          </div>
        </header>
        <div className="sf-lineup-stage">
          <div className="sf-days" role="tablist" aria-label="Festival days">
            {artists.map((_, index) => (
              <button className="sf-day" type="button" role="tab" key={index}
                id={id + "-day-" + index} aria-controls={id + "-artist-" + index}
                aria-selected={selectedDay === index} tabIndex={selectedDay === index ? 0 : -1}
                ref={(button) => { tabs.current[index] = button; }}
                onClick={() => setSelectedDay(index)} onKeyDown={(event) => handleTabKey(event, index)}>
                <span className="sf-lantern" aria-hidden="true"><span className="sf-lantern-paper"><span /></span></span>
                <span className="sf-day-label">Day {index + 1}</span>
              </button>
            ))}
          </div>
          <div className="sf-panels">
            {artists.map((artist, index) => (
              <article className={`sf-panel sf-panel-${nights[index].toLowerCase()}`} key={index}
                id={id + "-artist-" + index} role="tabpanel" aria-labelledby={id + "-day-" + index}
                tabIndex={0} hidden={selectedDay !== index}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="sf-panel-art" src={artist.poster} alt={artist.alt} width={1672} height={941}
                  decoding="async" />
                <div className="sf-panel-shading" aria-hidden="true" />
                <div className="sf-panel-copy">
                  <p className="sf-night">Night {nights[index]}</p>
                  <h2>{artist.name || <>Artist to be<br /> <em>announced</em></>}</h2>
                  {artist.teaser && <button className="sf-play" type="button"
                    onClick={(event) => openVideo(artist.teaser!, event.currentTarget)}>Watch teaser</button>}
                </div>
                {artist.poster === defaultLineup[index].poster && <span className="sf-art-credit">Preview artwork</span>}
                <div className="sf-frame" aria-hidden="true"><i /><i /><i /><i /></div>
              </article>
            ))}
          </div>
        </div>
        <dialog className="sf-video-dialog" ref={dialog} onClose={closeVideo} aria-label="Artist video">
          <button className="sf-video-close" type="button" onClick={() => dialog.current?.close()}>Close video</button>
          <video ref={video} controls playsInline preload="none" />
        </dialog>
      </div>
    </section>
  );
}
