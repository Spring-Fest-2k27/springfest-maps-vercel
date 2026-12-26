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

const nights = ["Anubhav", "EDM", "Pal"]; // day 1, 2 and 3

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
    <section className="sf-artist-wall" aria-labelledby={id + "-title"}>
      <div className="sf-wall-stage">
        <h1 id={id + "-title"} className="sf-wall-title"><span>Spring Fest</span>{" "}<strong>Artists</strong></h1>
        <div className="sf-wall-tabs" role="tablist" aria-label="Festival days">
          {artists.map((_, index) => (
            <button type="button" role="tab" key={index} className="sf-wall-tab"
              id={id + "-day-" + index} aria-controls={id + "-artist-" + index}
              aria-selected={selectedDay === index} tabIndex={selectedDay === index ? 0 : -1}
              ref={(button) => { tabs.current[index] = button; }}
              onClick={() => setSelectedDay(index)} onKeyDown={(event) => handleTabKey(event, index)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/artist-assets/wall-demo-day-${index + 1}.webp`} alt={`Day ${index + 1}: ${nights[index]} Night`} />
            </button>
          ))}
        </div>
        <div className="sf-wall-panels">
          {artists.map((artist, index) => (
            <article className="sf-wall-panel" key={index} id={id + "-artist-" + index}
              role="tabpanel" aria-labelledby={id + "-day-" + index} tabIndex={0} hidden={selectedDay !== index}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="sf-wall-poster" src={artist.poster} alt={artist.alt} />
              <div className="sf-wall-poster-shade" aria-hidden="true" />
              <div className="sf-wall-copy">
                <p>Day {index + 1}</p>
                <h2>{nights[index]}<br /><em>Night</em></h2>
                <p className="sf-wall-artist">{artist.name || "Artist to be announced"}</p>
                {artist.teaser && <button className="sf-wall-play" type="button"
                  onClick={(event) => openVideo(artist.teaser!, event.currentTarget)}>Watch teaser</button>}
              </div>
            </article>
          ))}
        </div>
      </div>
      <dialog className="sf-video-dialog" ref={dialog} onClose={closeVideo} aria-label="Artist video">
        <button className="sf-video-close" type="button" onClick={() => dialog.current?.close()}>Close video</button>
        <video ref={video} controls playsInline preload="none" />
      </dialog>
    </section>
  );
}
