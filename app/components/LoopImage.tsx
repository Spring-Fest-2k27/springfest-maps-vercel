"use client";
import { useEffect, useState } from "react";
import { siteOpen } from "./preloader/siteOpen";

type Props = {
  /** Without the ending: "/navbar/lantern" shows lantern-still.webp, then lantern.webp. */
  path: string;
  /** Screens that should get the moving version at all. */
  media?: string;
  className?: string;
  width: number;
  height: number;
  lazy?: boolean;
};

/**
 * A painted loop. The light still shows at once; the moving version is fetched after the page has opened, and
 * never for people who ask for less motion. WebP only: Safari on iPhone fills the see-through parts of a moving
 * AVIF with black.
 */
export function LoopImage({ path, media = "all", className, width, height, lazy }: Props) {
  const [moving, setMoving] = useState("");
  useEffect(() => {
    const wanted = window.matchMedia(media);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = false;
    const update = async () => {
      const ok = () => !stopped && wanted.matches && !calm.matches;
      if (!ok()) { if (!stopped) setMoving(""); return; }
      await siteOpen;
      if (!ok()) return;
      const img = new Image();
      img.src = `${path}.webp`;
      // if it does not arrive, the still simply stays
      await img.decode().then(() => { if (ok()) setMoving(path); }, () => {});
    };
    void update();
    wanted.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => { stopped = true; wanted.removeEventListener("change", update); calm.removeEventListener("change", update); };
  }, [path, media]);
  return <img className={className} src={`${path}${moving === path ? "" : "-still"}.webp`} width={width} height={height} alt="" loading={lazy ? "lazy" : undefined} draggable={false} />;
}
