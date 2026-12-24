"use client";

import { useEffect, useRef } from "react";
import { startSceneMotion, type SceneMotion } from "./sceneMotion";
import "./scene.css";

export type Painting = {
  src: string;
  width: number;
  height: number;
  motion: SceneMotion;
  /** Which part of the painting a narrower screen shows: 0 is the left edge, 1 the right. */
  focus: number;
  /** Where the opening camera move starts on narrower screens. */
  from: number;
};

/** Must match the same query in scene.css. */
const TALL = "(max-width: 600px), (max-aspect-ratio: 3/4)";

/** Animates the painting in `img` onto `canvas`. The second motion is for the upright version of the picture. */
export function useSceneMotion(wideMotion: SceneMotion, tallMotion?: SceneMotion) {
  const img = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const picture = img.current;
    const surface = canvas.current;
    if (!picture || !surface) return;
    let stop = () => {};
    // turning the phone swaps the painting, which fires "load" again
    const start = () => {
      stop();
      stop = startSceneMotion(picture, surface, (picture.naturalHeight > picture.naturalWidth && tallMotion) || wideMotion);
    };
    if (picture.complete && picture.naturalWidth) start();
    picture.addEventListener("load", start);
    return () => {
      picture.removeEventListener("load", start);
      stop();
    };
  }, [wideMotion, tallMotion]);

  return { img, canvas };
}

/** Full-screen painting whose water, fire and smoke move. Without WebGL it is simply the painting.
 *  `tall` is an upright version for phones; only the one in use is downloaded. */
export default function LivingScene({ tall, ...wide }: Painting & { tall?: Painting }) {
  const { img, canvas } = useSceneMotion(wide.motion, tall?.motion);

  const style = {
    "--ratio": wide.width / wide.height, "--focus": wide.focus, "--from": wide.from,
    ...(tall && { "--tall-ratio": tall.width / tall.height, "--tall-focus": tall.focus, "--tall-from": tall.from }),
  } as React.CSSProperties;

  return (
    <div className="lv-scene" aria-hidden="true">
      <div className={"lv-stage" + (tall ? " has-tall" : "")} style={style}>
        <picture>
          {tall && <source media={TALL} srcSet={tall.src} />}
          <img ref={img} src={wide.src} alt="" draggable={false} />
        </picture>
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
