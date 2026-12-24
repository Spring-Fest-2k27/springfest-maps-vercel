import type { SceneMotion } from "../components/scene/sceneMotion";

/** Moving parts of public/scenes/cave-fall.webp (1670 x 942). */
export const CAVE_FALL: SceneMotion = {
  gold: false,
  flow: [{ rect: [655, 88, 350, 610], strength: 0.8, ends: true }],
  glow: [[409, 650, 46, 42], [423, 855, 34, 60, 0.7], [1020, 850, 44, 66, 0.7], [1131, 830, 26, 56, 0.7], [1237, 840, 44, 62, 0.7], [934, 820, 18, 46, 0.6]],
  sway: [[414, 570, 36, 62]],
  pool: [300, 772, 1300, 170],
};

/** Moving parts of public/scenes/cave-fall-tall.webp (941 x 1672). */
export const CAVE_FALL_TALL: SceneMotion = {
  gold: false,
  flow: [{ rect: [318, 345, 350, 730], strength: 0.55, ends: true }],
  glow: [[282, 1100, 46, 42], [152, 1385, 32, 70, 0.7], [252, 1300, 30, 60, 0.7], [667, 1260, 44, 100, 0.7], [763, 1230, 26, 60, 0.7], [856, 1255, 34, 70, 0.7]],
  sway: [[286, 1025, 32, 62]],
  pool: [60, 1165, 881, 420],
};
