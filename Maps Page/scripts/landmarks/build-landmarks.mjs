import { readFile, writeFile, mkdir } from "node:fs/promises";
import pg from "pg";
import { landmarks } from "./registry.mjs";

const sourcePath = "data/geo/iitkgp-campus.geojson";
const outputPath = "public/data/festival-landmarks.geojson";
const styledPath = "public/data/iitkgp-campus-styled.geojson";
const reportPath = "data/geo/festival-landmark-resolution.json";
const online = process.argv.includes("--refresh-online");
const forceOnline = process.argv.includes("--force-online");
const userAgent = "SpringFestMaps/0.1 (https://github.com/Iitian001/Springfest)";
const normalize = (value = "") => String(value).normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const clone = (value) => JSON.parse(JSON.stringify(value));
const data = JSON.parse(await readFile(sourcePath, "utf8"));
const buildings = data.features.filter((feature) => feature.properties.mapLayer === "buildings" && ["Polygon", "MultiPolygon"].includes(feature.geometry.type));
const candidates = [...data.features];

// The source OSM export includes named area ways omitted by the generic converter.
const osm = await readFile("data/sources/iitkgp-map.osm", "utf8");
const nodeCoords = new Map([...osm.matchAll(/<node\s+([^>]*?)(?:\/>|>[\s\S]*?<\/node>)/g)].map((match) => {
  const a = Object.fromEntries([...match[1].matchAll(/([\w:]+)="([^"]*)"/g)].map((item) => [item[1], item[2]]));
  return [a.id, [Number(a.lon), Number(a.lat)]];
}));
for (const ref of ["133660432", "1492008828"]) {
  if (candidates.some((feature) => feature.id === `way/${ref}`)) continue;
  const body = osm.match(new RegExp(`<way id="${ref}"[^>]*>([\\s\\S]*?)<\\/way>`))?.[1];
  if (!body) continue;
  const coords = [...body.matchAll(/<nd ref="(\d+)"\s*\/>/g)].map((match) => nodeCoords.get(match[1]));
  if (coords.length < 4 || coords.some((point) => !point)) continue;
  const name = body.match(/<tag k="name" v="([^"]+)"/)?.[1] ?? body.match(/<tag k="sport" v="([^"]+)"/)?.[1];
  candidates.push({ type: "Feature", id: `way/${ref}`, properties: { name, osmId: ref, osmType: "way", mapLayer: "festival-areas", source: "OpenStreetMap", license: "ODbL 1.0", verificationStatus: "source_imported" }, geometry: { type: "Polygon", coordinates: [coords] } });
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function contains(feature, point) {
  const polygons = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return polygons.some((polygon) => pointInRing(point, polygon[0]) && !polygon.slice(1).some((hole) => pointInRing(point, hole)));
}
function center(feature) {
  if (feature.geometry.type === "Point") return feature.geometry.coordinates;
  const ring = feature.geometry.type === "Polygon" ? feature.geometry.coordinates[0] : feature.geometry.coordinates[0][0];
  return ring.reduce((sum, point) => [sum[0] + point[0] / ring.length, sum[1] + point[1] / ring.length], [0, 0]);
}
function distance(a, b) {
  const lat = (a[1] + b[1]) * Math.PI / 360;
  return Math.hypot((a[0] - b[0]) * 111320 * Math.cos(lat), (a[1] - b[1]) * 110540);
}
function height(feature, fallback) {
  const value = Number.parseFloat(String(feature.properties.height ?? ""));
  if (Number.isFinite(value) && value > 0 && value < 150) return { value, source: "osm:height" };
  const levels = Number.parseFloat(String(feature.properties["building:levels"] ?? ""));
  if (Number.isFinite(levels) && levels > 0 && levels < 40) return { value: Math.round(levels * 3.2), source: "estimated_from_osm_levels" };
  return { value: fallback, source: "category_estimate" };
}
const env = await readFile(".env.local", "utf8").catch(() => readFile("../.env.local", "utf8").catch(() => ""));
const databaseUrl = process.env.DATABASE_URL ?? env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.replace(/^['"]|['"]$/g, "");
let backend = [];
if (databaseUrl) {
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 2500 });
  try {
    await client.connect();
    backend = (await client.query("SELECT id, name, alternative_names, category, ST_AsGeoJSON(representative_point)::json AS point, ST_AsGeoJSON(venue_area)::json AS area, parent_osm_id, parent_review_status, area_review_status FROM venues WHERE is_active = true")).rows;
  } catch (error) { console.warn(`Venue database unavailable: ${error.message}`); }
  finally { await client.end().catch(() => {}); }
}

const cachePath = "data/sources/landmark-online-cache.json";
const onlineCache = JSON.parse(await readFile(cachePath, "utf8").catch(() => "{}"));
let overpassUnavailable = false;
async function onlineCandidates(landmark) {
  if (!online) return [];
  const results = [];
  const names = [landmark.name, ...landmark.aliases];
  if ((forceOnline || !onlineCache[landmark.key]) && !overpassUnavailable) {
    const query = `[out:json][timeout:25];(nwr["name"~"${names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}",i](22.285,87.285,22.345,87.345););out center geom;`;
    try {
      const response = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": userAgent }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(8000) });
      if (response.ok) onlineCache[landmark.key] = (await response.json()).elements ?? [];
      else if (response.status >= 429) overpassUnavailable = true;
    } catch (error) { overpassUnavailable = true; console.warn(`Overpass unavailable after ${landmark.name}: ${error.message}`); }
    await writeFile(cachePath, JSON.stringify(onlineCache, null, 2));
  }
  for (const item of onlineCache[landmark.key] ?? []) {
    const coord = item.type === "node" ? [item.lon, item.lat] : item.center ? [item.center.lon, item.center.lat] : null;
    if (coord) results.push({ type: "Feature", id: `${item.type}/${item.id}`, properties: { ...item.tags, name: item.tags?.name, mapLayer: "points-of-interest", source: "OpenStreetMap Overpass", verificationStatus: "source_imported" }, geometry: { type: "Point", coordinates: coord } });
  }
  // Nominatim is opt-in and cached. A single targeted request is made only if Overpass found nothing.
  if (!results.length && (forceOnline || !onlineCache[`nominatim:${landmark.key}`])) {
    try {
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.search = new URLSearchParams({ q: `${landmark.name}, IIT Kharagpur`, format: "jsonv2", limit: "3", viewbox: "87.285,22.345,87.345,22.285", bounded: "1" }).toString();
      const response = await fetch(url, { headers: { "User-Agent": userAgent }, signal: AbortSignal.timeout(8000) });
      if (response.ok) onlineCache[`nominatim:${landmark.key}`] = await response.json();
      await writeFile(cachePath, JSON.stringify(onlineCache, null, 2));
    } catch (error) { console.warn(`Nominatim ${landmark.name}: ${error.message}`); }
  }
  for (const item of onlineCache[`nominatim:${landmark.key}`] ?? []) results.push({ type: "Feature", id: `${item.osm_type}/${item.osm_id}`, properties: { name: item.display_name, mapLayer: "points-of-interest", source: "OpenStreetMap Nominatim", verificationStatus: "source_imported" }, geometry: { type: "Point", coordinates: [Number(item.lon), Number(item.lat)] } });
  return results;
}

const chosen = new Map();
const report = [];
for (const landmark of landmarks) {
  const names = [landmark.name, ...landmark.aliases].map(normalize);
  const venue = backend.find((item) => [item.name, ...(item.alternative_names ?? [])].some((name) => names.includes(normalize(name))));
  const markedArea = venue?.area && venue.area_review_status !== "rejected" ? { type: "Feature", id: `venue-area/${venue.id}`, properties: { name: venue.name, mapLayer: "reviewed-venue-area", source: "Spring Fest admin four-corner map", verificationStatus: venue.area_review_status === "accepted" ? "verified" : "pending_review" }, geometry: venue.area } : null;
  if (venue?.parent_review_status === "rejected" && !markedArea) {
    report.push({ venue: landmark.name, backendVenueId: venue.id, matchedFeatureId: null, geometry: null, renderingCategory: "unresolved", renderHeightMeters: null, heightSource: null, resolutionMethod: "parent_match_rejected", source: null, verificationStatus: "rejected_parent_match", parentMatchStatus: "rejected", exactVenueAreaKnown: false, needsFourCornerReview: true, ambiguities: [] });
    continue;
  }
  let matches = markedArea ? [markedArea] : landmark.parentOsm && landmark.requiresFourCorners ? buildings.filter((feature) => feature.id === landmark.parentOsm) : candidates.filter((feature) => normalize(feature.properties.name) === normalize(landmark.name));
  let method = markedArea ? "admin_four_corner_area" : landmark.parentOsm && landmark.requiresFourCorners ? "documented_parent_only" : "exact_name";
  if (!matches.length && landmark.osm) { matches = candidates.filter((feature) => feature.id === landmark.osm); method = "known_osm_reference"; }
  if (!matches.length) { matches = candidates.filter((feature) => names.includes(normalize(feature.properties.name))); method = "alias"; }
  if (!matches.length && venue?.point?.coordinates) { matches = [{ type: "Feature", id: `venue/${venue.id}`, properties: { name: venue.name, source: "Spring Fest backend", verificationStatus: "pending_review" }, geometry: venue.point }]; method = "backend_point"; }
  if (!matches.length) { matches = await onlineCandidates(landmark); method = "online_osm_lookup"; }
  if (!matches.length && landmark.parentOsm && landmark.evidence) { matches = buildings.filter((item) => item.id === landmark.parentOsm); method = "documented_parent_building"; }
  const unique = [...new Map(matches.map((feature) => [feature.id, feature])).values()];
  // A distinct point can identify a polygon only when containment is unique.
  let feature = unique.length === 1 ? unique[0] : null;
  let ambiguity = unique.length > 1 ? unique.map((item) => item.id) : [];
  let polygon = feature?.geometry.type === "Polygon" || feature?.geometry.type === "MultiPolygon" ? feature : null;
  if (feature?.geometry.type === "Point" && landmark.category !== "outdoor") {
    const contained = buildings.filter((building) => contains(building, feature.geometry.coordinates));
    if (contained.length === 1) {
      const candidate = contained[0];
      const candidateName = normalize(candidate.properties.name);
      if (!candidateName || names.includes(candidateName) || landmark.parentOsm === candidate.id) { polygon = candidate; method += "+point_in_polygon"; }
      else { ambiguity = [`${candidate.id} is named ${candidate.properties.name}; venue point is inside but identity is unconfirmed`]; method += "+point_only"; }
    }
    else if (contained.length > 1) ambiguity = contained.map((item) => item.id);
    else {
      const nearby = buildings.map((building) => ({ building, meters: distance(center(building), feature.geometry.coordinates), nameMatch: names.includes(normalize(building.properties.name)) })).filter((item) => item.meters < 75).sort((a, b) => Number(b.nameMatch) - Number(a.nameMatch) || a.meters - b.meters);
      if (nearby.length === 1 && nearby[0].nameMatch) { polygon = nearby[0].building; method += "+nearby_named_polygon"; }
      else if (nearby.length) ambiguity = nearby.slice(0, 5).map((item) => `${item.building.id} (${Math.round(item.meters)}m)`);
    }
  }
  // Front/back are distinct venues associated with Gymkhana, but their exact four corners are unknown.
  // Highlight the shared building until an admin maps each outdoor area independently.
  if (landmark.category === "outdoor" && polygon?.properties.mapLayer === "buildings" && !landmark.parentOsm) polygon = null;
  const target = polygon ?? feature;
  const renderCategory = target?.properties.mapLayer === "reviewed-venue-area" ? "venue-area" : polygon?.properties.mapLayer === "buildings" ? "building" : landmark.category === "outdoor" ? "outdoor" : "marker";
  if (feature && target && (!ambiguity.length || renderCategory !== "building")) {
    const id = polygon?.id ?? feature.id;
    const existing = chosen.get(id);
    const fallbackHeight = landmark.parentOsm === "way/1481028042" ? 9 : landmark.height;
    const h = polygon && renderCategory === "building" ? height(polygon, fallbackHeight) : { value: 0, source: "not_extruded" };
    if (existing) {
      existing.properties.venue_names.push(landmark.name);
      existing.properties.venue_keys.push(landmark.key);
      existing.properties.search_terms.push(...landmark.aliases);
      if (venue) { existing.properties.venue_ids.push(String(venue.id)); existing.properties.venue_id ??= String(venue.id); }
    } else chosen.set(id, { type: "Feature", id, properties: { name: landmark.parentOsm ? target.properties.name || (landmark.parentOsm === "way/1481028135" ? "Vikramshila Complex" : "Technology Student Gymkhana") : landmark.name, venue_names: [landmark.name], venue_keys: [landmark.key], search_terms: [landmark.name, ...landmark.aliases], venue_ids: venue ? [String(venue.id)] : [], venue_id: venue ? String(venue.id) : null, important: renderCategory === "building", render_height: h.value, render_color: landmark.parentOsm === "way/1481028042" ? "#D8BD70" : landmark.parentOsm === "way/1481028135" ? "#D9BE8C" : "#D9A455", architecture_style: landmark.parentOsm === "way/1481028042" ? "gymkhana_arches" : landmark.parentOsm === "way/1481028135" ? "vikramshila_entrance" : landmark.parentOsm === "way/1481028115" ? "main_tower" : landmark.key === "cse" ? "cse_facade" : "", rendering_category: renderCategory, resolution_method: method, height_source: h.source, source_provenance: landmark.evidence ? `OpenStreetMap; ${landmark.evidence}` : target.properties.source ?? "OpenStreetMap", verification_status: target.properties.verificationStatus ?? "source_imported_requires_review", source_feature_id: id }, geometry: clone(target.geometry) });
  }
  const rendered = target ? chosen.get(target.id) : null;
  report.push({ venue: landmark.name, backendVenueId: venue?.id ?? null, matchedFeatureId: target?.id ?? null, geometry: target?.geometry.type ?? null, renderingCategory: target ? renderCategory : "unresolved", renderHeightMeters: rendered?.properties.render_height ?? null, heightSource: rendered?.properties.height_source ?? null, resolutionMethod: feature ? method : "unresolved", source: target ? [target.properties.source, landmark.evidence].filter(Boolean).join("; ") : null, verificationStatus: markedArea && venue?.area_review_status === "accepted" ? "verified_area" : target ? "source_imported_requires_review" : "unresolved", parentMatchStatus: venue?.parent_review_status ?? "pending_review", exactVenueAreaKnown: Boolean(markedArea && venue?.area_review_status === "accepted"), needsFourCornerReview: !(markedArea && venue?.area_review_status === "accepted"), ambiguities: ambiguity });
}
// Preserve the shared architecture when all rooms or outdoor sides gain their own areas.
for (const [id, name, style, color, estimatedHeight] of [
  ["way/1481028115", "IIT Kharagpur - Main Building", "main_tower", "#D9A455", 14],
  ["way/1481028135", "Vikramshila Complex", "vikramshila_entrance", "#D9BE8C", 12],
  ["way/1481028042", "Technology Student Gymkhana", "gymkhana_arches", "#D8BD70", 9],
  ["way/1481028126", "CSE Department", "cse_facade", "#D9A455", 13],
]) {
  if (chosen.has(id)) continue;
  const building = buildings.find((item) => item.id === id);
  if (!building) continue;
  const related = landmarks.filter((item) => (item.parentOsm === id || (id === "way/1481028126" && item.key === "cse")) && backend.find((venue) => normalize(venue.name) === normalize(item.name))?.parent_review_status !== "rejected");
  const h = height(building, estimatedHeight);
  chosen.set(id, { type: "Feature", id, properties: { name, venue_names: related.map((item) => item.name), venue_keys: related.map((item) => item.key), search_terms: related.flatMap((item) => [item.name, ...item.aliases]), venue_ids: related.map((item) => backend.find((venue) => normalize(venue.name) === normalize(item.name))?.id).filter(Boolean).map(String), venue_id: null, important: true, render_height: h.value, render_color: color, architecture_style: style, rendering_category: "building", resolution_method: "shared_parent_building", height_source: h.source, source_provenance: "OpenStreetMap", verification_status: "source_imported_requires_review", source_feature_id: id }, geometry: clone(building.geometry) });
}
// A reviewed subarea remains independently clickable and also appears in its parent building list.
for (const landmark of landmarks) {
  if (!landmark.parentOsm) continue;
  const parent = chosen.get(landmark.parentOsm);
  const area = [...chosen.values()].find((feature) => feature.properties.rendering_category === "venue-area" && feature.properties.venue_keys?.includes(landmark.key));
  if (!parent || !area || parent === area) continue;
  for (const id of area.properties.venue_ids) {
    if (parent.properties.venue_ids.includes(id)) continue;
    parent.properties.venue_ids.push(id);
    parent.properties.venue_names.push(landmark.name);
    parent.properties.venue_keys.push(landmark.key);
    parent.properties.search_terms.push(landmark.name, ...landmark.aliases);
  }
}
for (const feature of data.features) {
  if (feature.properties.mapLayer !== "buildings") continue;
  const selected = chosen.get(feature.id);
  feature.properties.important = Boolean(selected?.properties.important);
  feature.properties.render_height = selected?.properties.render_height ?? 0;
  feature.properties.render_color = selected?.properties.render_color ?? "#38272B";
  if (selected?.properties.venue_ids.length) feature.properties.venue_id = selected.properties.venue_ids[0];
  if (selected) feature.properties.venue_ids = selected.properties.venue_ids;
  if (selected) feature.properties.venue_names = selected.properties.venue_names;
  if (selected) feature.properties.search_terms = selected.properties.search_terms;
  if (selected) feature.properties.venue_keys = selected.properties.venue_keys;
  if (selected) feature.properties.architecture_style = selected.properties.architecture_style;
}
await mkdir("public/data", { recursive: true });
await writeFile(styledPath, JSON.stringify(data));
await writeFile(outputPath, JSON.stringify({ type: "FeatureCollection", metadata: { source: "OpenStreetMap", license: "ODbL 1.0", attribution: "© OpenStreetMap contributors", verificationStatus: "source_imported_requires_review" }, features: [...chosen.values()] }));
await writeFile(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: sourcePath, databaseVenuesRead: backend.length, venues: report }, null, 2));
console.log(`Resolved ${report.filter((item) => item.matchedFeatureId).length}/${report.length} venues; extruded ${[...chosen.values()].filter((item) => item.properties.important).length} unique footprints.`);
console.log(`Wrote ${styledPath}, ${outputPath}, and ${reportPath}`);
