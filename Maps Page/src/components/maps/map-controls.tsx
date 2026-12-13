"use client";
import { useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";

export function MapControls() {
  const [tilted, setTilted] = useState(true);
  const zoom = useMapsStore((state) => state.viewport.zoom);
  const setViewport = useMapsStore((state) => state.setViewport);
  const control = (action: string) => { window.dispatchEvent(new CustomEvent("sf-map-control", { detail: action })); };
  return <div className="map-controls" aria-label="Map controls"><button onClick={() => { setViewport({ zoom: Math.min(zoom + 0.25, 2) }); control("zoom-in"); }} aria-label="Zoom in">＋</button><span>MAP</span><button onClick={() => { setViewport({ zoom: Math.max(zoom - 0.25, 0.5) }); control("zoom-out"); }} aria-label="Zoom out">−</button><i /><button onClick={() => { setViewport({ zoom: 1, center: { x: 50, y: 50 } }); control("reset"); }} aria-label="Fit campus">⌾</button><i /><button onClick={() => { control("toggle-pitch"); setTilted(!tilted); }} aria-label={tilted ? "Switch to top-down navigation view" : "Switch to tilted exploration view"} title={tilted ? "Top-down view" : "Tilted view"}>{tilted ? "▣" : "◈"}</button></div>;
}
