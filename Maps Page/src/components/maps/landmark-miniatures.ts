import type { Map as MapLibreMap } from "maplibre-gl";

// Photo-informed, stylised facade silhouettes. They are visual markers, not surveyed 3D models.
const buildings: Record<string, string> = {
  main_tower: `<rect x="8" y="43" width="112" height="43" fill="#e9dcc0" stroke="#684c42" stroke-width="2"/><path d="M8 43 27 30h74l19 13M44 30V19h40v11M55 19V7h18v12" fill="#cbb996" stroke="#684c42" stroke-width="2"/><rect x="59" y="10" width="10" height="10" fill="#674d40"/><path d="M24 51v26m12-26v26m13-26v26m30-26v26m13-26v26m13-26v26" stroke="#b59e82" stroke-width="5"/><rect x="57" y="57" width="14" height="29" fill="#70524b"/><path d="M4 87h120" stroke="#c69d55" stroke-width="4"/>`,
  gymkhana_arches: `<path d="M8 36 25 24h78l17 12v50H8Z" fill="#d5b961" stroke="#703b35" stroke-width="2"/><path d="M16 37h104" stroke="#a4483a" stroke-width="5"/><path d="M23 78V57a10 10 0 0 1 20 0v21M54 78V57a10 10 0 0 1 20 0v21M85 78V57a10 10 0 0 1 20 0v21" fill="#3b4850" stroke="#87433e" stroke-width="4"/><path d="M4 88h120" stroke="#c9a45c" stroke-width="5"/>`,
  vikramshila_entrance: `<path d="M7 36 30 24h68l23 12v48H7Z" fill="#e5d8bb" stroke="#79645b" stroke-width="2"/><path d="M17 38h94" stroke="#9e6a51" stroke-width="4"/><path d="M31 47v30m15-30v30m36-30v30m15-30v30" stroke="#f5e9d0" stroke-width="7"/><rect x="53" y="48" width="22" height="30" fill="#65615a"/><path d="M24 82h80M17 87h94M9 92h110" stroke="#a95442" stroke-width="5"/><circle cx="18" cy="50" r="3" fill="#e8c980"/><circle cx="110" cy="50" r="3" fill="#e8c980"/>`,
  cse_facade: `<path d="M7 31 22 21h84l15 10v55H7Z" fill="#a66350" stroke="#513c39" stroke-width="2"/><path d="M7 31h114" stroke="#dbcfb8" stroke-width="6"/><rect x="18" y="43" width="90" height="29" fill="#39515d"/><path d="M36 43v29m18-29v29m18-29v29m18-29v29M18 58h90" stroke="#c7b9a6" stroke-width="3"/><rect x="51" y="72" width="26" height="14" fill="#292e32"/><path d="M4 88h120" stroke="#c9a45c" stroke-width="4"/>`,
};

export async function addLandmarkMiniatures(map: MapLibreMap) {
  await Promise.all(Object.entries(buildings).map(async ([name, body]) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="104" viewBox="0 0 128 104"><path d="M8 96 28 87h78l15 9-19 5H27Z" fill="#0b0909" opacity=".35"/>${body}</svg>`;
    const image = new Image(); image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    if (!map.getImage(name)) map.addImage(name, image, { pixelRatio: 2 });
  }));
  if (!map.getLayer("landmark-miniatures")) map.addLayer({ id: "landmark-miniatures", type: "symbol", source: "festival-landmarks", filter: ["all", ["==", ["get", "rendering_category"], "building"], ["has", "architecture_style"]], minzoom: 15, layout: { "icon-image": ["get", "architecture_style"], "icon-size": ["interpolate", ["linear"], ["zoom"], 15, 0.8, 17, 1.4], "icon-allow-overlap": true, "icon-anchor": "bottom", "icon-offset": [0, -4] } });
}
