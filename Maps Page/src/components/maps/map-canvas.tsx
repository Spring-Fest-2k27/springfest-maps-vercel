"use client";

import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as MapLibreMap, setWorkerCount, setWorkerUrl } from "maplibre-gl";
import { useMapsStore } from "@maps/stores/maps-store";
import { addLandmarkMiniatures } from "./landmark-miniatures";

const CAMPUS_CENTER: [number, number] = [87.30986, 22.3189];
const EXPLORATION_PITCH = 55;
setWorkerUrl("/maplibre-gl-worker.mjs");
setWorkerCount(1);
type EventCollection = { type: "FeatureCollection"; features: Array<{ type: "Feature"; id: string; properties: Record<string, unknown>; geometry: { type: "Point"; coordinates: [number, number] } }> };

export function MapCanvas() {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const eventFeatures = useRef<EventCollection | null>(null);
  const landmarkFeatures = useRef<Array<{ id: string; geometry: { type: string; coordinates: number[][][] | number[][][][] } }>>([]);
  const [mapError, setMapError] = useState<string | null>(null);
  const [hasDemoData, setHasDemoData] = useState(false);
  const setFeature = useMapsStore((state) => state.setSelectedMapFeature);
  const setEvent = useMapsStore((state) => state.setSelectedEvent);
  const setVenue = useMapsStore((state) => state.setSelectedVenue);
  const timelineCursor = useMapsStore((state) => state.timelineCursor);
  const activeCategories = useMapsStore((state) => state.activeCategories);
  const statusFilters = useMapsStore((state) => state.statusFilters);
  const routeGeoJson = useMapsStore((state) => state.routeGeoJson);

  // Map initialization is intentionally one-time; source updates are handled below.
  useEffect(() => {
    let disposed = false;
    let map: MapLibreMap | null = null;
    async function initialize() {
      if (disposed || !container.current) return;
      map = new MapLibreMap({
        container: container.current,
        center: CAMPUS_CENTER,
        zoom: 15.3,
        pitch: EXPLORATION_PITCH,
        bearing: -25,
        minZoom: 12,
        maxZoom: 19,
        maxBounds: [[87.245, 22.24], [87.38, 22.39]],
        attributionControl: false,
        style: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#140D10" } }] },
      });
      mapRef.current = map;
      map.on("error", (event) => { console.error("MapLibre error", event.error); });
      map.addControl(new AttributionControl({ compact: true, customAttribution: "© OpenStreetMap contributors · ODbL 1.0" }), "bottom-left");
      map.on("load", async () => {
        try {
        if (!map) return;
        const response = await fetch("/data/iitkgp-campus-styled.geojson");
        if (!response.ok) throw new Error("Campus map data is unavailable. Run npm run geo:landmarks.");
        const data = await response.json();
        if (disposed || !map) return;
        map.addSource("iitkgp-campus", { type: "geojson", data });
        addLayers(map);
        const landmarkResponse = await fetch("/data/festival-landmarks.geojson");
        if (landmarkResponse.ok) {
          const landmarks = await landmarkResponse.json();
          if (disposed || !map) return;
          landmarkFeatures.current = landmarks.features.filter((item: { properties: { rendering_category: string } }) => item.properties.rendering_category === "building");
          map.addSource("festival-landmarks", { type: "geojson", data: landmarks });
          addLandmarkLayers(map);
          addLandmarkMiniatures(map).catch((error) => console.warn("Landmark silhouettes unavailable", error));
          map.on("click", "festival-area-fill", (event) => { const feature = event.features?.[0]; if (!feature) return; selectCampusFeature(feature, setVenue, setFeature); map?.flyTo({ center: event.lngLat, zoom: Math.max(map.getZoom(), 16), speed: 0.8 }); });
          map.on("click", "festival-venue-area-fill", (event) => { const feature = event.features?.[0]; if (feature) selectCampusFeature(feature, setVenue, setFeature); });
          map.on("click", "festival-marker-circles", (event) => { const feature = event.features?.[0]; if (!feature) return; const venueId = feature.properties?.venue_id; if (venueId) setVenue(String(venueId)); else setFeature({ id: String(feature.id), name: String(feature.properties?.name ?? "Campus landmark"), layer: "landmark marker", verificationStatus: "source_imported" }); map?.flyTo({ center: event.lngLat, zoom: Math.max(map.getZoom(), 16), speed: 0.8 }); });
        } else throw new Error("Festival landmark cache is unavailable. Run npm run geo:landmarks.");
        map.addSource("active-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "active-route-line", type: "line", source: "active-route", paint: { "line-color": "#b5263d", "line-width": 5, "line-opacity": 0.9, "line-gap-width": 1 } });
        try {
          const eventResponse = await fetch("/api/events?limit=100");
          if (eventResponse.ok) {
            const eventData = await eventResponse.json();
            setHasDemoData((eventData.items ?? []).some((item: { title: string }) => item.title.startsWith("DEMO ·")));
            const features = (eventData.items ?? []).filter((item: { representativePoint?: { coordinates?: [number, number] } | null }) => item.representativePoint?.coordinates).map((item: { id: string; title: string; category: string; status: string; startsAt: string; endsAt: string; venueName: string; representativePoint: { coordinates: [number, number] } }) => ({ type: "Feature" as const, id: item.id, properties: { title: item.title, category: item.category, status: item.status, startsAt: item.startsAt, endsAt: item.endsAt, venueName: item.venueName }, geometry: { type: "Point" as const, coordinates: item.representativePoint.coordinates } }));
            eventFeatures.current = { type: "FeatureCollection", features };
            markLiveLandmarks(map, landmarkFeatures.current, eventFeatures.current, timelineCursor);
            map.addSource("event-markers", { type: "geojson", data: filterEventFeatures(eventFeatures.current, timelineCursor, activeCategories, statusFilters), cluster: true, clusterMaxZoom: 14, clusterRadius: 46 });
            addEventLayers(map);
            map.on("click", "event-circles", (event) => { const feature = event.features?.[0]; if (!feature) return; setEvent(String(feature.id)); const activeMap = mapRef.current; activeMap?.flyTo({ center: event.lngLat, zoom: Math.max(activeMap.getZoom(), 16), speed: 0.8 }); });
          }
        } catch { /* The map remains usable when the event database is unavailable. */ }
        map.on("click", ["important-buildings-extrusion", "landmark-miniatures", "buildings-fill", "campus-boundary-fill", "poi-circles"], (event) => {
          const feature = event.features?.[0];
          if (!feature) return;
          const properties = feature.properties ?? {};
          const options = featureVenueOptions(properties);
          if (options.length > 1) {
            setFeature({ id: String(feature.id), name: String(properties.name ?? "Shared campus building"), layer: "building · multiple venues", verificationStatus: String(properties.verificationStatus ?? "source_imported"), venueOptions: options });
          } else if (properties.venue_id) {
            const venueId = String(properties.venue_id);
            setVenue(venueId);
            fetch(`/api/venues/${venueId}/events`).then((response) => response.ok ? response.json() : []).then((events: Array<{ id: string; status: string }>) => {
              const event = events.find((item) => item.status === "LIVE") ?? events.find((item) => item.status === "UPCOMING");
              if (event) setEvent(event.id);
            }).catch(() => {});
          }
          else setFeature({ id: String(feature.id ?? properties.osmId ?? "feature"), name: String(properties.name ?? "Unnamed campus feature"), layer: String(properties.mapLayer ?? "campus feature"), category: String(properties.buildingKind ?? properties.amenity ?? properties.highway ?? properties.leisure ?? ""), verificationStatus: String(properties.verificationStatus ?? "source_imported") });
          map!.flyTo({ center: event.lngLat, zoom: Math.max(map!.getZoom(), 16), speed: 0.8 });
        });
        for (const layer of ["important-buildings-extrusion", "landmark-miniatures", "buildings-fill", "poi-circles", "festival-area-fill", "festival-venue-area-fill", "festival-marker-circles"]) {
          if (!map.getLayer(layer)) continue;
          map.on("mouseenter", layer, () => { map!.getCanvas().style.cursor = "pointer"; });
          map.on("mouseleave", layer, () => { map!.getCanvas().style.cursor = ""; });
        }
        } catch (error) { if (!disposed) setMapError(error instanceof Error ? error.message : "Campus map could not load."); }
      });
    }
    initialize();
    const handleControl = (event: Event) => { const action = (event as CustomEvent<string>).detail; if (!mapRef.current) return; if (action === "zoom-in") mapRef.current.zoomIn(); if (action === "zoom-out") mapRef.current.zoomOut(); if (action === "reset") mapRef.current.fitBounds([[87.285, 22.285], [87.345, 22.345]], { padding: 90, pitch: EXPLORATION_PITCH, bearing: -25 }); if (action === "toggle-pitch") mapRef.current.easeTo({ pitch: mapRef.current.getPitch() > 20 ? 0 : EXPLORATION_PITCH, bearing: mapRef.current.getPitch() > 20 ? 0 : -25, duration: 650 }); };
    const handleFocus = (event: Event) => { const center = (event as CustomEvent<[number, number]>).detail; if (Array.isArray(center)) mapRef.current?.flyTo({ center, zoom: 16, speed: 0.8 }); };
    window.addEventListener("sf-map-control", handleControl);
    window.addEventListener("sf-map-focus", handleFocus);
    return () => { disposed = true; window.removeEventListener("sf-map-control", handleControl); window.removeEventListener("sf-map-focus", handleFocus); map?.remove(); mapRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setFeature]);

  useEffect(() => { const source = mapRef.current?.getSource("event-markers") as { setData?: (data: unknown) => void } | undefined; if (source && eventFeatures.current) source.setData?.(filterEventFeatures(eventFeatures.current, timelineCursor, activeCategories, statusFilters)); if (mapRef.current && eventFeatures.current) markLiveLandmarks(mapRef.current, landmarkFeatures.current, eventFeatures.current, timelineCursor); }, [timelineCursor, activeCategories, statusFilters]);
  useEffect(() => { const source = mapRef.current?.getSource("active-route") as { setData?: (data: unknown) => void } | undefined; source?.setData?.(routeGeoJson ? { type: "FeatureCollection", features: [routeGeoJson] } : { type: "FeatureCollection", features: [] }); }, [routeGeoJson]);
  useEffect(() => { const refresh = async () => { const response = await fetch("/api/events?limit=100"); if (!response.ok) return; const data = await response.json(); setHasDemoData((data.items ?? []).some((item: { title: string }) => item.title.startsWith("DEMO ·"))); const features = (data.items ?? []).filter((item: { representativePoint?: { coordinates?: [number, number] } | null }) => item.representativePoint?.coordinates).map((item: { id: string; title: string; category: string; status: string; startsAt: string; endsAt: string; venueName: string; representativePoint: { coordinates: [number, number] } }) => ({ type: "Feature" as const, id: item.id, properties: { title: item.title, category: item.category, status: item.status, startsAt: item.startsAt, endsAt: item.endsAt, venueName: item.venueName }, geometry: { type: "Point" as const, coordinates: item.representativePoint.coordinates } })); eventFeatures.current = { type: "FeatureCollection", features }; const map = mapRef.current; const source = map?.getSource("event-markers") as { setData?: (value: unknown) => void } | undefined; source?.setData?.(filterEventFeatures(eventFeatures.current, timelineCursor, activeCategories, statusFilters)); if (map) markLiveLandmarks(map, landmarkFeatures.current, eventFeatures.current, timelineCursor); }; const source = typeof window !== "undefined" && "EventSource" in window ? new EventSource("/api/events/stream") : null; source?.addEventListener("event.updated", refresh); return () => source?.close(); }, [timelineCursor, activeCategories, statusFilters]);

  return <section className="map-canvas" aria-label="IIT Kharagpur OpenStreetMap campus map"><div ref={container} className="maplibre-container" />{mapError && <div className="map-error" role="alert">{mapError}</div>}{hasDemoData && <div className="demo-map-notice">DEMO PROGRAM · NOT OFFICIAL EVENT TIMES</div>}<div className="map-stamp"><span>SPRING FEST CAMPUS</span><b>OSM DATA · PENDING CAMPUS REVIEW</b></div><div className="map-data-legend"><span><i className="legend-building" />Landmarks</span><span><i className="legend-road" />Roads</span><span><i className="legend-water" />Water</span><span><i className="legend-green" />Green space</span></div></section>;
}

function filterEventFeatures(collection: EventCollection, cursor: string | null, categories: string[] = [], statuses: string[] = []) {
  const time = cursor ? new Date(cursor).getTime() : null;
  return { ...collection, features: collection.features.filter((feature) => { const status = String(feature.properties.status); const category = String(feature.properties.category); const statusMatch = statuses.length === 0 || statuses.includes(status.toLowerCase()) || (statuses.includes("starting-soon") && status === "UPCOMING"); return (categories.length === 0 || categories.includes(category)) && statusMatch && (time === null || status === "CANCELLED" || new Date(String(feature.properties.endsAt)).getTime() > time); }) };
}

function addLayers(map: MapLibreMap) {
  map.addLayer({ id: "green-spaces-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "green-spaces"], paint: { "fill-color": "#303A29", "fill-opacity": 0.85 } });
  map.addLayer({ id: "water-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "water"], paint: { "fill-color": "#28515D", "fill-opacity": 0.92 } });
  map.addLayer({ id: "sports-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "sports-grounds"], paint: { "fill-color": "#303A29", "fill-opacity": 0.8 } });
  map.addLayer({ id: "parking-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "parking"], paint: { "fill-color": "#504045", "fill-opacity": 0.8 } });
  map.addLayer({ id: "campus-boundary-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "campus-boundary"], paint: { "fill-color": "#211719", "fill-opacity": 0.3 } });
  map.addLayer({ id: "campus-boundary-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "campus-boundary"], paint: { "line-color": "#654047", "line-width": 1, "line-opacity": 0.65 } });
  map.addLayer({ id: "roads-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "roads"], paint: { "line-color": ["match", ["get", "highway"], ["primary", "secondary", "tertiary"], "#C99A50", "#504045"], "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.8, 17, 3.4], "line-opacity": 0.75 } });
  map.addLayer({ id: "paths-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "pedestrian-paths"], minzoom: 14, paint: { "line-color": "#9A8268", "line-width": ["interpolate", ["linear"], ["zoom"], 14, 0.7, 18, 2.2], "line-dasharray": [1.5, 1.2], "line-opacity": 0.7 } });
  map.addLayer({ id: "buildings-fill", type: "fill", source: "iitkgp-campus", filter: ["all", ["==", ["get", "mapLayer"], "buildings"], ["!=", ["get", "important"], true]], paint: { "fill-color": "#38272B", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0.35, 16, 0.85] } });
  map.addLayer({ id: "important-buildings-extrusion", type: "fill-extrusion", source: "iitkgp-campus", filter: ["all", ["==", ["get", "mapLayer"], "buildings"], ["==", ["get", "important"], true]], paint: { "fill-extrusion-color": ["case", ["boolean", ["feature-state", "live"], false], "#C32945", ["get", "render_color"]], "fill-extrusion-height": ["get", "render_height"], "fill-extrusion-base": 0, "fill-extrusion-opacity": 0.96 } });
  map.addLayer({ id: "poi-circles", type: "circle", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "points-of-interest"], minzoom: 17, paint: { "circle-color": "#C99A50", "circle-radius": 3, "circle-stroke-color": "#140D10", "circle-stroke-width": 1 } });
}

function addLandmarkLayers(map: MapLibreMap) {
  map.addLayer({ id: "festival-area-fill", type: "fill", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "outdoor"], paint: { "fill-color": "#C99A50", "fill-opacity": 0.24, "fill-outline-color": "#C99A50" } });
  map.addLayer({ id: "festival-venue-area-fill", type: "fill", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "venue-area"], paint: { "fill-color": "#B5263D", "fill-opacity": 0.34, "fill-outline-color": "#F1CD82" } });
  map.addLayer({ id: "festival-marker-circles", type: "circle", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "marker"], paint: { "circle-color": "#D9A455", "circle-radius": 6, "circle-stroke-color": "#140D10", "circle-stroke-width": 2 } });
  map.addLayer({ id: "festival-landmark-labels", type: "symbol", source: "festival-landmarks", minzoom: 14, layout: { "text-field": ["get", "name"], "text-size": ["interpolate", ["linear"], ["zoom"], 14, 11, 17, 14], "text-font": ["Open Sans Regular", "Arial Unicode MS Regular"], "text-anchor": "top", "text-offset": [0, 1.1], "text-allow-overlap": false }, paint: { "text-color": "#F3E3CC", "text-halo-color": "#140D10", "text-halo-width": 2 } });
}

function arrayProperty(value: unknown): string[] { if (Array.isArray(value)) return value.map(String); if (typeof value === "string") { try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.map(String) : []; } catch {} } return []; }
function featureVenueOptions(properties: Record<string, unknown>) { const ids = arrayProperty(properties.venue_ids); const names = arrayProperty(properties.venue_names); return ids.map((id, index) => ({ id, name: names[index] ?? "Venue" })); }
function selectCampusFeature(feature: { id?: string | number; properties?: Record<string, unknown> | null }, setVenue: (id: string) => void, setFeature: (feature: { id: string; name: string; layer: string; verificationStatus: string; venueOptions?: Array<{ id: string; name: string }> }) => void) { const properties = feature.properties ?? {}; const options = featureVenueOptions(properties); if (options.length > 1) setFeature({ id: String(feature.id), name: String(properties.name ?? "Shared venue"), layer: "campus location", verificationStatus: "source_imported", venueOptions: options }); else if (properties.venue_id) setVenue(String(properties.venue_id)); else setFeature({ id: String(feature.id), name: String(properties.name ?? "Campus landmark"), layer: "campus location", verificationStatus: "source_imported" }); }

function pointInside(point: [number, number], coordinates: number[][][]) {
  const ring = coordinates[0]; let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
  return inside;
}
function markLiveLandmarks(map: MapLibreMap, landmarks: Array<{ id: string; geometry: { type: string; coordinates: number[][][] | number[][][][] } }>, collection: EventCollection, cursor: string | null) {
  if (!map.getSource("iitkgp-campus")) return;
  const time = cursor ? new Date(cursor).getTime() : Date.now();
  for (const landmark of landmarks) {
    const live = collection.features.some((event) => event.properties.status !== "CANCELLED" && new Date(String(event.properties.startsAt)).getTime() <= time && new Date(String(event.properties.endsAt)).getTime() > time && landmark.geometry.type === "Polygon" && pointInside(event.geometry.coordinates, landmark.geometry.coordinates as number[][][]));
    map.setFeatureState({ source: "iitkgp-campus", id: landmark.id }, { live });
  }
}

function addEventLayers(map: MapLibreMap) {
  map.addLayer({ id: "event-clusters", type: "circle", source: "event-markers", filter: ["has", "point_count"], paint: { "circle-color": "#4a101a", "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 25, 25], "circle-stroke-color": "#c9a45c", "circle-stroke-width": 2 } });
  map.addLayer({ id: "event-cluster-count", type: "symbol", source: "event-markers", filter: ["has", "point_count"], layout: { "text-field": "{point_count_abbreviated}", "text-size": 11 }, paint: { "text-color": "#f3e8d0" } });
  map.addLayer({ id: "event-circles", type: "circle", source: "event-markers", filter: ["!", ["has", "point_count"]], paint: { "circle-color": ["match", ["get", "status"], "LIVE", "#b5263d", "CANCELLED", "#66565a", "COMPLETED", "#8d8176", "#c9a45c"], "circle-radius": 8, "circle-stroke-color": "#f3e8d0", "circle-stroke-width": 2 } });
  map.addLayer({ id: "event-category-icons", type: "symbol", source: "event-markers", filter: ["!", ["has", "point_count"]], layout: { "text-field": ["match", ["get", "category"], "music", "♫", "dance", "✦", "theatre", "◈", "literary", "✎", "workshop", "◆", "★"], "text-size": 12, "text-font": ["Open Sans Regular", "Arial Unicode MS Regular"], "text-allow-overlap": true }, paint: { "text-color": "#140D10" } });
}
