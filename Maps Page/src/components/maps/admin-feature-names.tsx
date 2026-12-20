"use client";
import { useEffect, useRef, useState } from "react";
import { Map as CampusMap, setWorkerCount, setWorkerUrl } from "maplibre-gl";
import { featureCenter } from "@maps/features/venues/feature-point";

type Feature = { id: string; properties: { name?: string; mapLayer: string }; geometry: { type: string; coordinates: unknown } };
export function AdminFeatureNames() {
  const host = useRef<HTMLDivElement>(null);
  const [selected, select] = useState<Feature | null>(null);
  const [name, setName] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [features, setFeatures] = useState<Feature[]>([]);
  const namesRef = useRef(names);
  useEffect(() => { namesRef.current = names; }, [names]);
  useEffect(() => {
    if (!host.current) return;
    setWorkerUrl("/maplibre-gl-worker.mjs"); setWorkerCount(1);
    const map = new CampusMap({ container: host.current, center: [87.30986,22.3189], zoom: 15.5, maxZoom: 19,
      style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#211719" } }] } });
    let active = true;
    map.on("load", async () => {
      const [geo, saved] = await Promise.all([
        fetch("/data/iitkgp-campus-styled.geojson").then(r => r.json()),
        fetch("/api/map/feature-names").then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] }))
      ]).catch(() => [null, { items: [] }]);
      if (!active || !geo) return;
      const items = geo.features.filter((f: Feature) => f.id && f.properties.mapLayer !== "campus-boundary");
      setFeatures(items);
      setNames(Object.fromEntries(saved.items.map((v: {featureId: string; name: string}) => [v.featureId, v.name])));
      map.addSource("campus", { type: "geojson", data: { type: "FeatureCollection", features: items.map((f: Feature) => ({ ...f, properties: { ...f.properties, featureKey: String(f.id) } })) } });
      map.addLayer({ id: "areas", type: "fill", source: "campus", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#a77e49", "fill-opacity": .65, "fill-outline-color": "#e0b970" } });
      map.addLayer({ id: "lines", type: "line", source: "campus", filter: ["==", ["geometry-type"], "LineString"], paint: { "line-color": "#c9a45c", "line-width": 3 } });
      map.addLayer({ id: "points", type: "circle", source: "campus", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-color": "#e5bf76", "circle-radius": 5 } });
      map.addSource("selection", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "selection-line", type: "line", source: "selection", paint: { "line-color": "#fff1ac", "line-width": 5 } });
      map.on("click", e => {
        const hits = map.queryRenderedFeatures(e.point, { layers: ["points", "lines", "areas"] });
        const hit = hits[0];
        if (!hit) return;
        const feature = items.find((f: Feature) => String(f.id) === String(hit.properties?.featureKey));
        if (!feature) return;
        select(feature); setName(namesRef.current[feature.id] ?? feature.properties.name ?? ""); setMessage("");
        (map.getSource("selection") as import("maplibre-gl").GeoJSONSource).setData({ type: "FeatureCollection", features: [feature] } as never);
      });
    });
    return () => { active = false; map.remove(); };
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/admin/feature-names", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ featureId: selected.id, name }) });
      if (!r.ok) throw new Error((await r.json()).error ?? "Could not save name.");
      setNames(previous => ({ ...previous, [selected.id]: name.trim() }));
      setMessage("Name saved. It will appear in public search and on the map.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save name."); }
    finally { setBusy(false); }
  }
  return <section className="admin-card"><h2>Name campus features</h2>
    <p>Click an existing building, road, open area or map point. Enter the name visitors should see.</p>
    <div ref={host} className="corner-map" aria-label="Select a campus feature" />
    <form className="admin-form" onSubmit={save}>
      <label>Selected feature<select value={selected?.id ?? ""} onChange={e => {
        const f = features.find(item => item.id === e.target.value);
        if (f) { select(f); setName(names[f.id] ?? f.properties.name ?? ""); setMessage(""); }
      }}><option value="">Select on map or choose a feature</option>
        {features.map(f => <option key={f.id} value={f.id}>{names[f.id] ?? f.properties.name ?? "Unnamed"} · {f.properties.mapLayer} · {f.id}</option>)}
      </select></label>
      <label>Public name<input value={name} onChange={e => setName(e.target.value)} required maxLength={120} /></label>
      <button className="gold-button" disabled={!selected || busy || !name.trim()}>Save feature name</button>
      {message && <p role="status">{message}</p>}
    </form>
  </section>;
}
