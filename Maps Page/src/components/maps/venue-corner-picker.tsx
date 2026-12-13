"use client";

import { useEffect, useRef } from "react";
import { Map as MapLibreMap, setWorkerCount, setWorkerUrl } from "maplibre-gl";

type Corner = [number, number];
const parents = [
  { label: "Zoom to Main Building", id: "way/1481028115" },
  { label: "Zoom to Vikramshila", id: "way/1481028135" },
  { label: "Zoom to Gymkhana", id: "way/1481028042" },
];

export function VenueCornerPicker({ corners, onChange, parentOsmId, onParentChange }: { corners: Corner[]; onChange: (points: Corner[]) => void; parentOsmId: string; onParentChange: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const data = useRef<{ features: Array<{ id: string; geometry: { type: string; coordinates: unknown } }> } | null>(null);
  const latestRef = useRef(corners);
  const onChangeRef = useRef(onChange);
  const parentRef = useRef(parentOsmId);
  useEffect(() => { latestRef.current = corners; onChangeRef.current = onChange; }, [corners, onChange]);
  useEffect(() => { parentRef.current = parentOsmId; showParent(parentOsmId); }, [parentOsmId]);

  useEffect(() => {
    if (!host.current) return;
    setWorkerUrl("/maplibre-gl-worker.mjs"); setWorkerCount(1);
    const instance = new MapLibreMap({ container: host.current, center: [87.30986, 22.3189], zoom: 15, minZoom: 12, maxZoom: 19, style: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#252c24" } }] } });
    map.current = instance;
    instance.on("load", async () => {
      const response = await fetch("/data/iitkgp-campus-styled.geojson");
      if (!response.ok || !map.current) return;
      const geo = await response.json(); data.current = geo;
      instance.addSource("campus", { type: "geojson", data: geo });
      instance.addLayer({ id: "green", type: "fill", source: "campus", filter: ["==", ["get", "mapLayer"], "green-spaces"], paint: { "fill-color": "#576d4d", "fill-opacity": 0.5 } });
      instance.addLayer({ id: "water", type: "fill", source: "campus", filter: ["==", ["get", "mapLayer"], "water"], paint: { "fill-color": "#427687" } });
      instance.addLayer({ id: "roads", type: "line", source: "campus", filter: ["==", ["get", "mapLayer"], "roads"], paint: { "line-color": "#d6c6a3", "line-width": 3 } });
      instance.addLayer({ id: "buildings", type: "fill", source: "campus", filter: ["==", ["get", "mapLayer"], "buildings"], paint: { "fill-color": "#c79b64", "fill-opacity": 0.8, "fill-outline-color": "#2a171a" } });
      instance.addSource("review-parent", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      instance.addLayer({ id: "review-parent-outline", type: "line", source: "review-parent", paint: { "line-color": "#f7d889", "line-width": 4 } });
      instance.addSource("corners", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      instance.addLayer({ id: "corner-line", type: "line", source: "corners", filter: ["==", ["geometry-type"], "LineString"], paint: { "line-color": "#f0c163", "line-width": 3 } });
      instance.addLayer({ id: "corner-points", type: "circle", source: "corners", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-color": "#b5263d", "circle-radius": 8, "circle-stroke-color": "#fff4d6", "circle-stroke-width": 2 } });
      showParent(parentRef.current);
    });
    instance.on("click", (event) => { if (latestRef.current.length < 4) onChangeRef.current([...latestRef.current, [event.lngLat.lng, event.lngLat.lat]]); });
    return () => { map.current = null; instance.remove(); };
  }, []);

  useEffect(() => {
    const source = map.current?.getSource("corners") as { setData?: (value: unknown) => void } | undefined;
    if (!source) return;
    const line = corners.length >= 2 ? [{ type: "Feature", geometry: { type: "LineString", coordinates: corners.length === 4 ? [...corners, corners[0]] : corners }, properties: {} }] : [];
    source.setData?.({ type: "FeatureCollection", features: [...line, ...corners.map((point, index) => ({ type: "Feature", geometry: { type: "Point", coordinates: point }, properties: { order: index + 1 } }))] });
  }, [corners]);
  function showParent(id: string) {
    const feature = data.current?.features.find((item) => item.id === id);
    const source = map.current?.getSource("review-parent") as { setData?: (value: unknown) => void } | undefined;
    source?.setData?.({ type: "FeatureCollection", features: feature ? [{ type: "Feature", properties: {}, geometry: feature.geometry }] : [] });
    if (!feature || !map.current) return;
    const ring: number[][] = feature.geometry.type === "Polygon" ? (feature.geometry.coordinates as number[][][])[0] : (feature.geometry.coordinates as number[][][][])[0][0];
    if (!ring?.length) return;
    const xs = ring.map((point) => point[0]), ys = ring.map((point) => point[1]);
    map.current.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 70, maxZoom: 17 });
  }
  return <div className="corner-picker"><p><strong>Mark four corners</strong> · The highlighted outline is the known parent building. The buttons below only zoom. Click the four actual corners of the selected venue clockwise or counterclockwise.</p><div className="corner-parent-list">{parents.map((parent) => <button key={parent.id} type="button" className={parentOsmId === parent.id ? "active" : ""} onClick={() => { onParentChange(parent.id); showParent(parent.id); }}>{parent.label}</button>)}</div><div ref={host} className="corner-map" aria-label="Campus map for marking four venue corners"/><div className="corner-actions"><span>{corners.length} of 4 corners selected</span><button type="button" onClick={() => onChange(corners.slice(0, -1))} disabled={!corners.length}>Undo last</button><button type="button" onClick={() => onChange([])} disabled={!corners.length}>Start over</button></div></div>;
}
