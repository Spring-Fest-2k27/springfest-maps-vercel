"use client";

import { CategoryFilters } from "./category-filters";
import { ContextPanel } from "./context-panel";
import { MapCanvas } from "./map-canvas";
import { MapControls } from "./map-controls";
import { MapHeader } from "./map-header";
import { MapSearch } from "./map-search";
import { RoutePanel } from "./route-panel";
import { StatusFilters } from "./status-filters";
import { Timeline } from "./timeline";

export function MapsExperience() {
  return <main className="maps-shell">
    <MapHeader />
    <div className="maps-workspace">
      <MapCanvas />
      <div className="map-utility-panel"><MapSearch /><CategoryFilters /><StatusFilters /><div className="discovery-header"><span>Explore campus events</span><span className="discovery-count">Backend data</span></div><p className="preview-note">Search the map for published events, venues and campus buildings.</p></div>
      <MapControls /><ContextPanel /><RoutePanel />
    </div>
    <Timeline />
    <div className="mobile-filter-bar"><CategoryFilters /></div>
    <div className="mobile-bottom-hint"><span />Swipe up for tonight’s schedule</div>
    <div className="sr-only">Search published events, venues and campus buildings.</div>
  </main>;
}
