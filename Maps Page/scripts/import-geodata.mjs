import { access, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const input = process.argv[2];
const output = process.argv[3] ?? "data/geo/import.geojson";
if (!input) throw new Error("Usage: node scripts/import-geodata.mjs <input.geojson|.kml|.shp|.csv> [output.geojson]");
const extension = input.toLowerCase().split(".").pop();

if (extension === "shp") await run("ogr2ogr", ["-f", "GeoJSON", output, input]);
else if (extension === "geojson" || extension === "json") { const parsed = JSON.parse(await readFile(input, "utf8")); if (parsed.type !== "FeatureCollection") throw new Error("GeoJSON input must be a FeatureCollection"); await writeFile(output, JSON.stringify(withProvenance(parsed, input))); }
else if (extension === "kml") await writeFile(output, JSON.stringify(parseKml(await readFile(input, "utf8"), input)));
else if (extension === "csv") await writeFile(output, JSON.stringify(parseCsv(await readFile(input, "utf8"), input)));
else throw new Error("Supported inputs are GeoJSON, KML, Shapefile (.shp with ogr2ogr), and CSV with latitude/longitude columns");
await access(output);
console.log(`Imported ${input} -> ${output}`);

function withProvenance(collection, source) { return { ...collection, metadata: { ...(collection.metadata ?? {}), source, verificationStatus: "source_imported_requires_review", importedAt: new Date().toISOString() } }; }
function parseCsv(value, source) { const [header, ...rows] = value.trim().split(/\r?\n/).map((line) => line.split(",")); const indexes = Object.fromEntries(header.map((key, index) => [key.trim().toLowerCase(), index])); const lat = indexes.latitude ?? indexes.lat; const lon = indexes.longitude ?? indexes.lon ?? indexes.lng; if (lat === undefined || lon === undefined) throw new Error("CSV must include latitude/lat and longitude/lon/lng columns"); return withProvenance({ type: "FeatureCollection", features: rows.filter((row) => row.length >= header.length).map((row, index) => ({ type: "Feature", id: `csv/${index + 1}`, properties: Object.fromEntries(header.map((key, i) => [key.trim(), row[i]])), geometry: { type: "Point", coordinates: [Number(row[lon]), Number(row[lat])] } })) }, source); }
function parseKml(value, source) { const features = [...value.matchAll(/<Placemark[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>[\s\S]*?<\/Placemark>/g)].map((match, index) => { const points = match[2].trim().split(/\s+/).map((point) => point.split(",").slice(0, 2).map(Number)); const closed = points.length > 3 && JSON.stringify(points[0]) === JSON.stringify(points.at(-1)); return { type: "Feature", id: `kml/${index + 1}`, properties: { name: match[1].trim() }, geometry: closed ? { type: "Polygon", coordinates: [points] } : points.length === 1 ? { type: "Point", coordinates: points[0] } : { type: "LineString", coordinates: points } }; }); return withProvenance({ type: "FeatureCollection", features }, source); }
