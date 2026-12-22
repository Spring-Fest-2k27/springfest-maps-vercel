"use client";

import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as MapLibreMap, Marker, setWorkerCount, setWorkerUrl } from "maplibre-gl";
import { featureCenter } from "@maps/features/venues/feature-point";
import { useMapsStore } from "@maps/stores/maps-store";
import { addLandmarkMiniatures } from "./landmark-miniatures";
import { sampleEvents } from "@maps/features/timeline/sample-events";
import { containsFourCorners, type Point, type PolygonGeometry } from "@maps/features/venues/containment";
import { dateKey, matchesStatusFilter, statusAt, type TimelineEvent } from "@maps/features/timeline/timeline-utils";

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
  const [mapReady, setMapReady] = useState(false);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const scheduleSource = useMapsStore((state) => state.scheduleSource);
  const setFeature = useMapsStore((state) => state.setSelectedMapFeature);
  const setEvent = useMapsStore((state) => state.setSelectedEvent);
  const selectedEventId = useMapsStore((state) => state.selectedEventId);
  const setVenue = useMapsStore((state) => state.setSelectedVenue);
  const timelineCursor = useMapsStore((state) => state.timelineCursor);
  const statusFilters = useMapsStore((state) => state.statusFilters);
  const routeGeoJson = useMapsStore((state) => state.routeGeoJson);

  useEffect(() => {
    if (!mapReady || !selectedEventId || scheduleSource !== "sample") return;
    const point = sampleEvents.find((event) => event.id === selectedEventId)?.representativePoint?.coordinates;
    if (point) mapRef.current?.flyTo({ center: point, zoom: 17, speed: 0.8 });
  }, [mapReady, selectedEventId, scheduleSource]);

  // Map initialization is intentionally one-time; source updates are handled below.
  useEffect(() => {
    let disposed = false;
    let pickingOrigin = false;
    const namedMarkers: Marker[] = [];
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
        style: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#101827" } }] },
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
        const namesResponse = await fetch("/api/map/feature-names").catch(() => null);
        const names = namesResponse?.ok ? (await namesResponse.json()).items as Array<{ featureId: string; name: string }> : [];
        if (disposed || !map) return;
        const namesById = new Map(names.map(item => [item.featureId, item.name]));
        for (const feature of data.features) {
          const name = namesById.get(String(feature.id));
          if (!name) continue;
          feature.properties.name = name;
          const center = featureCenter(feature.geometry);
          if (!center) continue;
          const label = document.createElement("button");
          label.type = "button"; label.className = "named-campus-label"; label.textContent = name;
          label.addEventListener("click", () => setFeature({ id: String(feature.id), name, layer: String(feature.properties.mapLayer ?? "campus feature"), verificationStatus: "admin named", center }));
          namedMarkers.push(new Marker({ element: label }).setLngLat(center).addTo(map));
        }
        map.addSource("iitkgp-campus", { type: "geojson", data });
        addLayers(map);
        const buildingOptions = new Map<string, Array<{ id: string; name: string }>>();
        const landmarkResponse = await fetch("/data/festival-landmarks.geojson");
        if (landmarkResponse.ok) {
          const landmarks = await landmarkResponse.json();
          if (disposed || !map) return;
          landmarkFeatures.current = landmarks.features.filter((item: { properties: { rendering_category: string } }) => item.properties.rendering_category === "building");
          map.addSource("festival-landmarks", { type: "geojson", data: landmarks });
          addLandmarkLayers(map);
          addLandmarkMiniatures(map).catch((error) => console.warn("Landmark silhouettes unavailable", error));
          // Include persisted admin areas as well as bundled areas. A missing database leaves the bundled map usable.
          const customResponse = await fetch("/api/map/venues").catch(() => null);
          const customItems = customResponse?.ok ? (await customResponse.json()).items as Array<{ id: string; name: string; category: string; verificationStatus: string; areaReviewStatus: string; geometry: PolygonGeometry }> : [];
          for (const item of customItems) {
            if (item.geometry?.type !== "Polygon" || item.geometry.coordinates[0]?.length < 4) continue;
            const existing = landmarks.features.find((feature: { properties: Record<string, unknown> }) => feature.properties.rendering_category === "venue-area" && arrayProperty(feature.properties.venue_ids).includes(item.id));
            if (existing) {
              existing.geometry = item.geometry;
              existing.properties.name = item.name;
              existing.properties.venue_names = [item.name];
              existing.properties.verification_status = item.areaReviewStatus;
            } else landmarks.features.push({ type: "Feature", id: `venue-area/${item.id}`, properties: { name: item.name, venue_id: item.id, venue_ids: [item.id], venue_names: [item.name], rendering_category: "venue-area", verification_status: item.areaReviewStatus, category: item.category }, geometry: item.geometry });
          }
          (map.getSource("festival-landmarks") as { setData?: (value: unknown) => void }).setData?.(landmarks);
          const venueAreas = landmarks.features.filter((item: { properties: { rendering_category: string } }) => item.properties.rendering_category === "venue-area");
          const areaIds = new Set(venueAreas.flatMap((area: { properties: Record<string, unknown> }) => arrayProperty(area.properties.venue_ids)));
          const buildings = data.features.filter((item: { properties: { mapLayer: string } }) => item.properties.mapLayer === "buildings");
          const otherParents = landmarks.features.filter((item: { properties: { rendering_category: string }; geometry: { type: string } }) => ["outdoor", "venue-area"].includes(item.properties.rendering_category) && ["Polygon", "MultiPolygon"].includes(item.geometry.type));
          for (const building of [...buildings, ...otherParents]) {
            const options = venueAreas.flatMap((area: { properties: Record<string, unknown>; geometry?: { type: string; coordinates: Point[][] } }) => {
              const ring = area.geometry?.coordinates?.[0];
              if (area === building || !ring || ring.length < 4) return [];
              const corners = ring.slice(0, -1) as Point[];
              return containsFourCorners(building.geometry as PolygonGeometry, corners) ? featureVenueOptions(area.properties) : [];
            });
            buildingOptions.set(String(building.id), options);
            const known = featureVenueOptions(building.properties).filter((option) => !areaIds.has(option.id));
            const distinct = [...new Map([...known, ...options].map((option) => [option.id, option])).values()];
            building.properties.venue_ids = distinct.map((option) => option.id);
            building.properties.venue_names = distinct.map((option) => option.name);
          }
          (map.getSource("iitkgp-campus") as { setData?: (value: unknown) => void }).setData?.(data);
          (map.getSource("festival-landmarks") as { setData?: (value: unknown) => void }).setData?.(landmarks);
        } else throw new Error("Festival landmark cache is unavailable. Run npm run geo:landmarks.");
        map.addSource("active-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "active-route-line", type: "line", source: "active-route", paint: { "line-color": "#b5263d", "line-width": 5, "line-opacity": 0.9, "line-gap-width": 1 } });
        map.addSource("event-markers", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterMaxZoom: 14, clusterRadius: 46 });
        addEventLayers(map);
        map.on("click", (event) => {
          if (!map) return;
          if (pickingOrigin) {
            window.dispatchEvent(new CustomEvent("sf-origin-picked", { detail: [event.lngLat.lng, event.lngLat.lat] }));
            return;
          }
          const priority = ["festival-venue-area-fill", "festival-marker-circles", "festival-area-fill", "event-circles", "important-buildings-extrusion", "landmark-miniatures", "buildings-fill", "poi-circles"];
          const layers = priority.filter((layer) => map!.getLayer(layer));
          const rendered = map.queryRenderedFeatures(event.point, { layers });
          const feature = priority.map((layer) => rendered.find((item) => item.layer.id === layer && (layer !== "buildings-fill" || Boolean(item.properties?.name)))).find(Boolean);
          if (!feature) return;
          if (feature.layer.id === "event-circles") setEvent(String(feature.id));
          else {
            const properties = feature.properties ?? {};
            const options = [...featureVenueOptions(properties), ...(buildingOptions.get(String(feature.id)) ?? [])];
            const distinct = [...new Map(options.map((option) => [option.id, option])).values()];
            if (distinct.length > 1) setFeature({ id: String(feature.id), name: String(properties.name ?? "Shared campus building"), layer: "building · multiple venues", verificationStatus: String(properties.verification_status ?? "source_imported"), venueOptions: distinct });
            else if (distinct.length === 1) setVenue(distinct[0].id);
            else if (properties.venue_id) setVenue(String(properties.venue_id));
            else setFeature({ id: String(feature.id ?? properties.osmId ?? "feature"), name: String(properties.name ?? "Unnamed campus feature"), layer: String(properties.mapLayer ?? "campus feature"), verificationStatus: String(properties.verification_status ?? "source_imported") });
          }
          map.flyTo({ center: event.lngLat, zoom: Math.max(map.getZoom(), 16), speed: 0.8 });
        });
        setMapReady(true);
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
    const handlePicking = (event: Event) => { pickingOrigin = Boolean((event as CustomEvent<boolean>).detail); if (mapRef.current) mapRef.current.getCanvas().style.cursor = pickingOrigin ? "crosshair" : ""; };
    window.addEventListener("sf-pick-origin", handlePicking);
    window.addEventListener("sf-map-focus", handleFocus);
    return () => { disposed = true; namedMarkers.forEach(marker => marker.remove()); window.removeEventListener("sf-pick-origin", handlePicking); window.removeEventListener("sf-map-control", handleControl); window.removeEventListener("sf-map-focus", handleFocus); map?.remove(); mapRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setFeature]);

  useEffect(() => {
    if (scheduleSource === "sample") { setEvents(sampleEvents); return; }
    let active = true;
    const refresh = () => fetch("/api/events?limit=100").then((response) => response.ok ? response.json() : { items: [] })
      .then((data) => { if (active) setEvents(data.items ?? []); })
      .catch(() => { if (active) setEvents([]); });
    refresh();
    const stream = "EventSource" in window ? new EventSource("/api/events/stream") : null;
    stream?.addEventListener("event.updated", refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => { active = false; stream?.close(); window.clearInterval(timer); };
  }, [scheduleSource]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    eventFeatures.current = { type: "FeatureCollection", features: events.flatMap((event) => {
      const point = event.representativePoint?.coordinates;
      return point ? [{ type: "Feature" as const, id: event.id, properties: { title: event.title, category: event.category, status: event.status, startsAt: event.startsAt, endsAt: event.endsAt, venueName: event.venueName }, geometry: { type: "Point" as const, coordinates: point } }] : [];
    }) };
    const source = map.getSource("event-markers") as { setData?: (data: unknown) => void } | undefined;
    source?.setData?.(filterEventFeatures(eventFeatures.current, timelineCursor, statusFilters));
    markLiveLandmarks(map, landmarkFeatures.current, eventFeatures.current, timelineCursor);
  }, [mapReady, events, timelineCursor, statusFilters]);
  useEffect(() => {
    const map = mapRef.current;
    const source = map?.getSource("active-route") as { setData?: (data: unknown) => void } | undefined;
    source?.setData?.(routeGeoJson ? { type: "FeatureCollection", features: [routeGeoJson] } : { type: "FeatureCollection", features: [] });
    if (!map || !routeGeoJson?.geometry.coordinates.length) return;
    const points = routeGeoJson.geometry.coordinates;
    const lons = points.map((point) => point[0]), lats = points.map((point) => point[1]);
    const west = Math.min(...lons), east = Math.max(...lons), south = Math.min(...lats), north = Math.max(...lats);
    if (west === east && south === north) map.flyTo({ center: [west, south], zoom: 17, speed: 0.8 });
    else map.fitBounds([[west, south], [east, north]], { padding: 90, maxZoom: 17, duration: 800 });
  }, [routeGeoJson, mapReady]);
  return <section className="map-canvas" aria-label="IIT Kharagpur OpenStreetMap campus map"><div ref={container} className="maplibre-container" />{mapError && <div className="map-error" role="alert">{mapError}</div>}<div className="map-data-legend"><span><i className="legend-building" />Landmarks</span><span><i className="legend-road" />Roads</span><span><i className="legend-water" />Water</span><span><i className="legend-green" />Green space</span></div></section>;
}

function filterEventFeatures(collection: EventCollection, cursor: string | null, statuses: string[] = []) {
  const at = cursor ? new Date(cursor) : new Date();
  const day = dateKey(at);
  return { ...collection, features: collection.features.flatMap((feature) => {
    const properties = feature.properties;
    const start = String(properties.startsAt), end = String(properties.endsAt);
    const event: TimelineEvent = { id: feature.id, title: String(properties.title), description: "", venueId: "", venueName: String(properties.venueName), category: String(properties.category), startsAt: start, endsAt: end, status: String(properties.status) as TimelineEvent["status"] };
    const status = statusAt(event, at);
    const statusMatch = matchesStatusFilter(event, at, statuses);
    const sameDay = dateKey(start) === day || (new Date(start) <= at && new Date(end) > at);
    return statusMatch && sameDay ? [{ ...feature, properties: { ...properties, status } }] : [];
  }) };
}

function addLayers(map: MapLibreMap) {
  map.addLayer({ id: "green-spaces-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "green-spaces"], paint: { "fill-color": "#254044", "fill-opacity": 0.85 } });
  map.addLayer({ id: "water-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "water"], paint: { "fill-color": "#28566e", "fill-opacity": 0.92 } });
  map.addLayer({ id: "sports-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "sports-grounds"], paint: { "fill-color": "#254044", "fill-opacity": 0.8 } });
  map.addLayer({ id: "parking-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "parking"], paint: { "fill-color": "#394252", "fill-opacity": 0.8 } });
  map.addLayer({ id: "campus-boundary-fill", type: "fill", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "campus-boundary"], paint: { "fill-color": "#172335", "fill-opacity": 0.3 } });
  map.addLayer({ id: "campus-boundary-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "campus-boundary"], paint: { "line-color": "#a36a5f", "line-width": 1, "line-opacity": 0.65 } });
  map.addLayer({ id: "roads-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "roads"], paint: { "line-color": ["match", ["get", "highway"], ["primary", "secondary", "tertiary"], "#d4a15a", "#394252"], "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.8, 17, 3.4], "line-opacity": 0.75 } });
  map.addLayer({ id: "paths-line", type: "line", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "pedestrian-paths"], minzoom: 14, paint: { "line-color": "#bd8e61", "line-width": ["interpolate", ["linear"], ["zoom"], 14, 0.7, 18, 2.2], "line-dasharray": [1.5, 1.2], "line-opacity": 0.7 } });
  map.addLayer({ id: "buildings-fill", type: "fill", source: "iitkgp-campus", filter: ["all", ["==", ["get", "mapLayer"], "buildings"], ["!=", ["get", "important"], true]], paint: { "fill-color": "#354052", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0.35, 16, 0.85] } });
  map.addLayer({ id: "important-buildings-extrusion", type: "fill-extrusion", source: "iitkgp-campus", filter: ["all", ["==", ["get", "mapLayer"], "buildings"], ["==", ["get", "important"], true]], paint: { "fill-extrusion-color": ["case", ["boolean", ["feature-state", "live"], false], "#C32945", ["get", "render_color"]], "fill-extrusion-height": ["get", "render_height"], "fill-extrusion-base": 0, "fill-extrusion-opacity": 0.96 } });
  map.addLayer({ id: "poi-circles", type: "circle", source: "iitkgp-campus", filter: ["==", ["get", "mapLayer"], "points-of-interest"], minzoom: 17, paint: { "circle-color": "#d4a15a", "circle-radius": 3, "circle-stroke-color": "#101827", "circle-stroke-width": 1 } });
}

function addLandmarkLayers(map: MapLibreMap) {
  map.addLayer({ id: "festival-area-fill", type: "fill", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "outdoor"], paint: { "fill-color": "#d4a15a", "fill-opacity": 0.24, "fill-outline-color": "#d4a15a" } });
  map.addLayer({ id: "festival-venue-area-fill", type: "fill", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "venue-area"], paint: { "fill-color": "#B5263D", "fill-opacity": 0.34, "fill-outline-color": "#F1CD82" } });
  map.addLayer({ id: "festival-marker-circles", type: "circle", source: "festival-landmarks", filter: ["==", ["get", "rendering_category"], "marker"], paint: { "circle-color": "#D9A455", "circle-radius": 6, "circle-stroke-color": "#101827", "circle-stroke-width": 2 } });
  map.addLayer({ id: "festival-landmark-labels", type: "symbol", source: "festival-landmarks", minzoom: 14, layout: { "text-field": ["get", "name"], "text-size": ["interpolate", ["linear"], ["zoom"], 14, 11, 17, 14], "text-font": ["Open Sans Regular", "Arial Unicode MS Regular"], "text-anchor": "top", "text-offset": [0, 1.1], "text-allow-overlap": false }, paint: { "text-color": "#ffebcc", "text-halo-color": "#101827", "text-halo-width": 2 } });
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
  map.addLayer({ id: "event-category-icons", type: "symbol", source: "event-markers", filter: ["!", ["has", "point_count"]], layout: { "text-field": ["match", ["get", "category"], "music", "♫", "dance", "✦", "theatre", "◈", "literary", "✎", "workshop", "◆", "★"], "text-size": 12, "text-font": ["Open Sans Regular", "Arial Unicode MS Regular"], "text-allow-overlap": true }, paint: { "text-color": "#101827" } });
}
