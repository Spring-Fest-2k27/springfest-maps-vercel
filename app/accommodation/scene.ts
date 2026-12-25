import type { SceneMotion } from "../components/scene/sceneMotion";

/** Moving parts of public/scenes/dragon-wheel.webp (1670 x 941). */
export const DRAGON_WHEEL: SceneMotion = {
  gold: false,
  flow: [{ rect: [215, 0, 480, 890], strength: 0.9 }],
  glow: [[1086, 702, 70, 75], [1580, 702, 70, 75], [1039, 722, 26, 30], [1155, 710, 26, 30], [1534, 722, 26, 30], [1625, 722, 26, 30], [1254, 578, 12, 12], [1382, 600, 12, 12], [345, 257, 14, 12]],
  sway: [[1265, 515, 60, 75], [1402, 545, 55, 65], [802, 612, 55, 50], [125, 293, 50, 35], [178, 243, 34, 24]],
  pool: [380, 905, 380, 36],
};

/** Moving parts of public/scenes/dragon-wheel-tall.webp (941 x 1671). */
export const DRAGON_WHEEL_TALL: SceneMotion = {
  gold: false,
  flow: [{ rect: [180, 0, 385, 1240], strength: 0.55 }, { rect: [120, 1070, 60, 100], strength: 0.3 }],
  glow: [[560, 1225, 62, 66], [886, 1225, 62, 66], [516, 1250, 18, 22], [612, 1245, 28, 24], [848, 1250, 18, 22], [924, 1250, 18, 22], [650, 1112, 11, 11], [751, 1137, 11, 11], [283, 602, 13, 11]],
  sway: [[680, 1065, 42, 58], [775, 1080, 36, 56], [120, 580, 45, 48], [55, 635, 40, 34], [665, 945, 48, 50]],
  pool: [185, 1262, 320, 140],
};
