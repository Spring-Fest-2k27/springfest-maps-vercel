import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const source = JSON.parse(await readFile(resolve(root, "public/data/iitkgp-campus-styled.geojson"), "utf8"));
const roads = source.features.flatMap((feature) => {
  const highway = feature.properties?.highway;
  if (feature.geometry?.type !== "LineString" || !highway) return [];
  return [{ highway, foot: feature.properties.foot, access: feature.properties.access, coordinates: feature.geometry.coordinates }];
});
await writeFile(resolve(root, "src/server/routing-network.json"), JSON.stringify(roads));
const landmarks = JSON.parse(await readFile(resolve(root, "public/data/festival-landmarks.geojson"), "utf8"));
const venues = landmarks.features.flatMap((feature) => {
  if (feature.geometry?.type !== "Polygon" && feature.geometry?.type !== "MultiPolygon") return [];
  return [{ id: feature.id, name: feature.properties.name, venueIds: feature.properties.venue_ids ?? [], geometry: feature.geometry }];
});
await writeFile(resolve(root, "src/server/routing-venues.json"), JSON.stringify(venues));
console.log(`Wrote ${roads.length} road/path segments and ${venues.length} venue areas for offline routing`);
