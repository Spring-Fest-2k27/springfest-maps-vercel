import "maplibre-gl/dist/maplibre-gl.css";
import "./maps.css";
import { Suspense } from "react";
import MapsPage from "@maps/app/maps/page";

export default function Page() {
  return <Suspense fallback={<div className="maps-shell">Loading campus map…</div>}><MapsPage /></Suspense>;
}
