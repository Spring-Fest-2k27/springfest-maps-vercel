import type { SceneMotion } from "../components/scene/sceneMotion";

/** Moving parts of public/scenes/cauldron.webp (1668 x 943). */
export const CAULDRON: SceneMotion = {
  gold: true,
  flow: [
    { rect: [1135, 0, 200, 312], strength: 1 },
    { rect: [1018, 724, 40, 146], strength: 0.6 },
    { rect: [1148, 724, 40, 146], strength: 0.6 },
    { rect: [1277, 724, 40, 146], strength: 0.6 },
  ],
  glow: [[673, 592, 60, 65], [1442, 562, 60, 65], [1546, 700, 65, 75], [1568, 203, 65, 75], [1507, 447, 34, 34, 0.8], [1190, 555, 230, 60, 0.6], [1165, 860, 240, 40, 0.5]],
  sway: [[1060, 223, 44, 44], [1105, 184, 30, 30], [1086, 284, 44, 44], [1373, 264, 44, 44], [1401, 217, 32, 32], [1358, 183, 30, 30], [1336, 306, 34, 34]],
  pool: [560, 882, 900, 61],
};

/** Moving parts of public/scenes/cauldron-tall.webp (941 x 1672). Also the picture beside the sign-in form. */
export const CAULDRON_TALL: SceneMotion = {
  gold: true,
  flow: [
    { rect: [455, 0, 255, 630], strength: 0.6 },
    { rect: [360, 1066, 36, 190], strength: 0.35 },
    { rect: [483, 1066, 36, 190], strength: 0.35 },
    { rect: [606, 1066, 36, 190], strength: 0.35 },
  ],
  glow: [[846, 488, 58, 66], [762, 895, 52, 62], [74, 916, 52, 62], [853, 1030, 56, 66], [828, 764, 34, 34, 0.8], [525, 850, 190, 60, 0.6], [505, 1262, 230, 34, 0.5]],
  sway: [[404, 535, 38, 38], [450, 496, 28, 28], [430, 596, 38, 38], [697, 502, 26, 26], [738, 535, 28, 28], [711, 584, 38, 38], [70, 1230, 46, 34]],
  pool: [200, 1282, 741, 240],
};
