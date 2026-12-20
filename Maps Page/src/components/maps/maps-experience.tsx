"use client";

import { CategoryFilters } from "./category-filters";
import { ContextPanel } from "./context-panel";
import { MapCanvas } from "./map-canvas";
import { MapControls } from "./map-controls";
import { MapSearch } from "./map-search";
import { RoutePanel } from "./route-panel";
import { StatusFilters } from "./status-filters";
import { Timeline } from "./timeline";
import { useMapsStore } from "@maps/stores/maps-store";

export function MapsExperience() {
  const source = useMapsStore((s) => s.scheduleSource);
  return <main className="maps-shell">
    <div className="maps-workspace">
      <MapCanvas />
      <div className="map-utility-panel"><MapSearch /><CategoryFilters /><StatusFilters /><div className="discovery-header"><span>Explore campus events</span><span className="discovery-count">{source === "sample" ? "Sample data" : "Backend data"}</span></div><p className="preview-note">{source === "sample" ? "Explore sample events, venues and campus buildings." : "Search the map for published events, venues and campus buildings."}</p></div>
      <MapControls /><ContextPanel /><RoutePanel />
    </div>
    <Timeline />
    <div className="mobile-filter-bar"><CategoryFilters /></div>
    <div className="mobile-bottom-hint"><span />Swipe up for tonight’s schedule</div>
    <div className="sr-only">Search published events, venues and campus buildings.</div>
  </main>;
}
