"use client";
import { useEffect, useState } from "react";

/**
 * A painted loop from /public/navbar. The light still shows at once; the moving version replaces it when the
 * page is idle, and never loads on screens that hide the scroll or for people who ask for less motion.
 */
export function LoopImage({ name, className, width, height }: { name: "scroll" | "lantern"; className: string; width: number; height: number }) {
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const wanted = window.matchMedia("(min-width:1181px) and (prefers-reduced-motion:no-preference)");
    let stopped = false;
    let timer = 0;
    const update = () => {
      window.clearTimeout(timer);
      if (!wanted.matches) return setMoving(false);
      timer = window.setTimeout(() => {
        const img = new Image();
        img.src = `/navbar/${name}.webp`;
        img.decode().then(() => { if (!stopped && wanted.matches) setMoving(true); }, () => {});
      }, 1200);
    };
    update();
    wanted.addEventListener("change", update);
    return () => { stopped = true; window.clearTimeout(timer); wanted.removeEventListener("change", update); };
  }, [name]);
  return <img className={className} src={`/navbar/${name}${moving ? "" : "-still"}.webp`} width={width} height={height} alt="" loading="lazy" draggable={false} />;
}
