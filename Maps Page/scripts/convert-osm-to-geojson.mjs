import { mkdir, readFile, writeFile } from "node:fs/promises";

const inputPath = process.argv[2] ?? "data/sources/iitkgp-map.osm";
const outputPath = process.argv[3] ?? "data/geo/iitkgp-campus.geojson";
const xml = await readFile(inputPath, "utf8");
const nodes = new Map();
const nodeTags = new Map();
const nodePattern = /<node\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/node>)/g;
let match;
while ((match = nodePattern.exec(xml))) {
  const attrs = attributes(match[1]);
  if (!attrs.id || !attrs.lat || !attrs.lon) continue;
  nodes.set(attrs.id, [Number(attrs.lon), Number(attrs.lat)]);
  nodeTags.set(attrs.id, tags(match[2] ?? ""));
}

const features = [];
const wayPattern = /<way\s+([^>]*?)>([\s\S]*?)<\/way>/g;
while ((match = wayPattern.exec(xml))) {
  const attrs = attributes(match[1]);
  const body = match[2];
  const tagsObject = tags(body);
  const refs = [...body.matchAll(/<nd\s+ref="([^"]+)"\s*\/>/g)].map((item) => item[1]);
  const coordinates = refs.map((ref) => nodes.get(ref)).filter(Boolean);
  if (!attrs.id || coordinates.length < 2) continue;
  const layer = classify(tagsObject, coordinates);
  if (!layer) continue;
  const isClosed = coordinates.length > 3 && sameCoordinate(coordinates[0], coordinates.at(-1));
  const polygonLayer = ["buildings", "water", "green-spaces", "sports-grounds", "parking", "campus-boundary"].includes(layer);
  const geometry = polygonLayer && isClosed ? { type: "Polygon", coordinates: [coordinates] } : { type: "LineString", coordinates };
  features.push({ type: "Feature", id: `way/${attrs.id}`, properties: { ...tagsObject, osmId: attrs.id, osmType: "way", mapLayer: layer, buildingKind: buildingKind(tagsObject), source: "OpenStreetMap", license: "ODbL 1.0", verificationStatus: "source_imported" }, geometry });
}

for (const [id, coordinate] of nodes) {
  const tagsObject = nodeTags.get(id) ?? {};
  if (!tagsObject.name && !tagsObject.amenity && !tagsObject.highway) continue;
  features.push({ type: "Feature", id: `node/${id}`, properties: { ...tagsObject, osmId: id, osmType: "node", mapLayer: "points-of-interest", source: "OpenStreetMap", license: "ODbL 1.0", verificationStatus: "source_imported" }, geometry: { type: "Point", coordinates: coordinate } });
}

const output = { type: "FeatureCollection", name: "IIT Kharagpur campus OSM import", metadata: { source: "OpenStreetMap", license: "ODbL 1.0", attribution: "© OpenStreetMap contributors", bbox: [87.285, 22.285, 87.345, 22.345], importedAt: new Date().toISOString(), verificationStatus: "source_imported_requires_review", notes: "OSM features require campus review before being marked verified." }, features };
await mkdir("data/geo", { recursive: true });
await writeFile(outputPath, JSON.stringify(output));
console.log(`Wrote ${features.length} features to ${outputPath}`);

function attributes(value) { return Object.fromEntries([...value.matchAll(/([\w:]+)="([^"]*)"/g)].map((item) => [item[1], decode(item[2])])); }
function tags(value = "") { return Object.fromEntries([...value.matchAll(/<tag\s+k="([^"]+)"\s+v="([^"]*)"\s*\/>/g)].map((item) => [decode(item[1]), decode(item[2])])); }
function decode(value) { return value.replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">"); }
function sameCoordinate(a, b) { return a?.[0] === b?.[0] && a?.[1] === b?.[1]; }
function buildingKind(tagsObject) { const name = `${tagsObject.name ?? ""} ${tagsObject.building ?? ""}`.toLowerCase(); if (name.includes("hall") || name.includes("hostel") || name.includes("residence")) return "hostel"; if (tagsObject.amenity === "university" || tagsObject.building === "university" || name.includes("department") || name.includes("school") || name.includes("laboratory")) return "academic"; return "other"; }
function classify(tagsObject, coordinates) {
  if (tagsObject.boundary === "campus" || tagsObject.name?.toLowerCase().includes("indian institute of technology kharagpur")) return "campus-boundary";
  if (tagsObject.building) return "buildings";
  if (["footway", "path", "pedestrian", "cycleway", "steps"].includes(tagsObject.highway)) return "pedestrian-paths";
  if (tagsObject.highway) return "roads";
  if (tagsObject.natural === "water" || tagsObject.water || tagsObject.landuse === "reservoir") return "water";
  if (["pitch", "sports_centre", "stadium"].includes(tagsObject.leisure)) return "sports-grounds";
  if (["grass", "forest", "recreation_ground"].includes(tagsObject.landuse) || ["park", "garden"].includes(tagsObject.leisure)) return "green-spaces";
  if (tagsObject.amenity === "parking") return "parking";
  return coordinates.length === 1 ? "points-of-interest" : null;
}
