"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { getSampleEvent } from "@maps/features/timeline/sample-events";
import { dateKey, minutesFromDateStart } from "@maps/features/timeline/timeline-utils";
import { ContextPanel } from "./context-panel";
import { MapCanvas } from "./map-canvas";
import { MapControls } from "./map-controls";
import { MapSearch } from "./map-search";
import { RoutePanel } from "./route-panel";
import { StatusFilters } from "./status-filters";
import { Timeline } from "./timeline";
import { useMapsStore } from "@maps/stores/maps-store";

export function MapsExperience() {
  const params = useSearchParams();
  const sampleEventId = params.get("sampleEvent");
  const source = useMapsStore((s) => s.scheduleSource);
  useEffect(() => {
    if (!sampleEventId) return;
    const event = getSampleEvent(sampleEventId);
    if (!event) return;
    const date = dateKey(event.startsAt);
    const state = useMapsStore.getState();
    state.setScheduleSource("sample");
    state.setTimelineMode("explore");
    state.setTimelineDate(date);
    state.setTimelineMinutes(minutesFromDateStart(event.startsAt, date));
    state.setTimelineCursor(event.startsAt);
    state.setSelectedEvent(event.id);
  }, [sampleEventId]);
  return <main className="maps-shell maps-courtyard"><div className="trail-heading"><h1 className="trail-sign">Campus Trail</h1></div>
    <div className="mobile-filter-bar"><StatusFilters /></div>
    <div className="maps-workspace">
      <MapCanvas />
      <div className="map-utility-panel"><MapSearch /><StatusFilters /><div className="discovery-header"><span>Explore campus events</span><span className="discovery-count">{source === "sample" ? "Sample data" : "Backend data"}</span></div><p className="preview-note">{source === "sample" ? "Explore sample events, venues and campus buildings." : "Search the map for published events, venues and campus buildings."}</p></div>
      <MapControls /><ContextPanel /><RoutePanel />
    </div>
    <Timeline />
    <div className="sr-only">Search published events, venues and campus buildings.</div>
  </main>;
}
