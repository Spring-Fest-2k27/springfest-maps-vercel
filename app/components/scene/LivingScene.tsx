"use client";

import { useEffect, useRef } from "react";
import { startSceneMotion, type SceneMotion } from "./sceneMotion";
import "./scene.css";

type Props = {
  src: string;
  width: number;
  height: number;
  motion: SceneMotion;
  /** Which part of the painting a narrow screen shows: 0 is the left edge, 1 the right. */
  focus: number;
  /** Where the opening camera move starts on narrow screens. */
  from: number;
};

/** Full-screen painting whose water, fire and smoke move. Without WebGL it is simply the painting. */
export default function LivingScene({ src, width, height, motion, focus, from }: Props) {
  const img = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!img.current || !canvas.current) return;
    return startSceneMotion(img.current, canvas.current, motion);
  }, [motion]);

  return (
    <div className="lv-scene" aria-hidden="true" style={{ "--ratio": width / height, "--focus": focus, "--from": from } as React.CSSProperties}>
      <div className="lv-stage">
        <img ref={img} src={src} width={width} height={height} alt="" draggable={false} />
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
