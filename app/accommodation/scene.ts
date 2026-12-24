import type { SceneMotion } from "../components/scene/sceneMotion";

/** Moving parts of public/scenes/dragon-wheel.webp (1670 x 941). */
export const DRAGON_WHEEL: SceneMotion = {
  gold: false,
  flow: [{ rect: [215, 0, 480, 890], strength: 0.9 }],
  glow: [[1086, 702, 70, 75], [1580, 702, 70, 75], [1039, 722, 26, 30], [1155, 710, 26, 30], [1534, 722, 26, 30], [1625, 722, 26, 30], [1254, 578, 12, 12], [1382, 600, 12, 12], [345, 257, 14, 12]],
  sway: [[1265, 515, 60, 75], [1402, 545, 55, 65], [802, 612, 55, 50], [125, 293, 50, 35], [178, 243, 34, 24]],
  pool: [380, 905, 380, 36],
};
