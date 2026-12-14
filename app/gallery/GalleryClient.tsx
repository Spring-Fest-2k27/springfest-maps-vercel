"use client";

import { useEffect, useState } from "react";

const photos = [
  { src: "/aftermovie/2025-panorama.webp", title: "Festival panorama", group: "Festival" },
  { src: "/aftermovie/amphitheatre.webp", title: "Amphitheatre", group: "Campus" },
  { src: "/aftermovie/archive-2023.webp", title: "Archive 2023", group: "Archive" },
  { src: "/aftermovie/mobile-amphitheatre.webp", title: "Amphitheatre portrait", group: "Campus" },
  { src: "/day-1.webp", title: "Day one artwork", group: "Artwork" },
  { src: "/day-2.webp", title: "Day two artwork", group: "Artwork" },
  { src: "/day-3.webp", title: "Day three artwork", group: "Artwork" },
] as const;

type Photo = (typeof photos)[number];
const categories = ["All", "Festival", "Campus", "Archive", "Artwork"] as const;

export default function GalleryClient() {
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [view, setView] = useState<"grid" | "index">("grid");
  const [selected, setSelected] = useState<Photo | null>(null);
  const visible = photos.filter((photo) => category === "All" || photo.group === category);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return <section className="sf-gallery" aria-labelledby="gallery-title">
    <div className="gallery-intro">
      <p className="gallery-eyebrow">Crimson Coruscation · The visual archive</p>
      <h1 id="gallery-title">Gallery</h1>
      <p>A glimpse of Spring Fest through moments and artwork already featured on this website.</p>
    </div>
    <div className="gallery-toolbar">
      <div className="gallery-categories" role="group" aria-label="Filter gallery">
        {categories.map((item) => <button type="button" key={item} className={category === item ? "active" : ""} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      <div className="gallery-views" role="group" aria-label="Gallery view">
        <button type="button" className={view === "grid" ? "active" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
        <button type="button" className={view === "index" ? "active" : ""} aria-pressed={view === "index"} onClick={() => setView("index")}>Index</button>
      </div>
    </div>
    {view === "grid" ? <div className="gallery-grid">
      {visible.map((photo, index) => <button type="button" className={`gallery-card ${index === 0 ? "gallery-wide" : ""}`} key={photo.src} onClick={() => setSelected(photo)} aria-label={`View ${photo.title}`}>
        <img src={photo.src} alt={photo.title} loading={index < 3 ? "eager" : "lazy"} />
        <span className="gallery-card-caption"><span>{photo.title}</span><small>{photo.group}</small></span>
      </button>)}
    </div> : <div className="gallery-index">
      {visible.map((photo, index) => <button type="button" key={photo.src} onClick={() => setSelected(photo)}>
        <span>{String(index + 1).padStart(2, "0")}</span><strong>{photo.title}</strong><span>{photo.group}</span><span aria-hidden="true">↗</span>
      </button>)}
    </div>}
    <p className="gallery-footnote">{visible.length} images · More festival photographs will appear here when supplied by the team.</p>
    {selected && <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={selected.title} onClick={() => setSelected(null)}>
      <button type="button" className="gallery-close" aria-label="Close image" onClick={() => setSelected(null)}>×</button>
      <img src={selected.src} alt={selected.title} onClick={(event) => event.stopPropagation()} />
      <div className="gallery-lightbox-caption">{selected.title}<span>{selected.group}</span></div>
    </div>}
  </section>;
}
