"use client";
import { useEffect, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";
import { sampleEvents } from "@maps/features/timeline/sample-events";

type Result = { id: string; label: string; type: "Event" | "Venue" | "Building" | "Other"; subtitle?: string; point?: [number, number]; venueId?: string };
function focusMap(point?: [number, number]) { if (point) window.dispatchEvent(new CustomEvent("sf-map-focus", { detail: point })); }
function featurePoint(feature: Record<string, unknown>): [number, number] | undefined { const geometry = feature.geometry as { type?: string; coordinates?: unknown } | undefined; if (!geometry?.coordinates) return undefined; if (geometry.type === "Point") return geometry.coordinates as [number, number]; let value: unknown = geometry.coordinates; while (Array.isArray(value) && Array.isArray(value[0])) value = value[0]; return Array.isArray(value) ? [Number(value[0]), Number(value[1])] : undefined; }

export function MapSearch() {
  const source = useMapsStore((s) => s.scheduleSource);
  const query = useMapsStore((state) => state.searchQuery);
  const setQuery = useMapsStore((state) => state.setSearchQuery);
  const setEvent = useMapsStore((state) => state.setSelectedEvent);
  const setVenue = useMapsStore((state) => state.setSelectedVenue);
  const setFeature = useMapsStore((state) => state.setSelectedMapFeature);
  const [results, setResults] = useState<Result[]>([]); const [loading, setLoading] = useState(false); const [searched, setSearched] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true); setSearched(true);
      const [events, venues, campus, landmarks, names] = await Promise.allSettled([
        source === "sample" ? Promise.resolve({ items: sampleEvents.filter((event) => `${event.title} ${event.venueName}`.toLowerCase().includes(trimmed)).slice(0, 5) }) : fetch(`/api/events/search?q=${encodeURIComponent(trimmed)}&limit=5`).then((r) => r.ok ? r.json() : { items: [] }),
        fetch(`/api/venues?q=${encodeURIComponent(trimmed)}&limit=5`).then((r) => r.ok ? r.json() : { items: [] }),
        fetch("/data/iitkgp-campus-styled.geojson").then((r) => r.ok ? r.json() : { features: [] }),
        fetch("/data/festival-landmarks.geojson").then((r) => r.ok ? r.json() : { features: [] }),
        fetch("/api/map/feature-names").then((r) => r.ok ? r.json() : { items: [] }),
      ]);
      if (!active) return;
      const next: Result[] = [];
      if (events.status === "fulfilled") for (const item of events.value.items ?? []) next.push({ id: String(item.id), label: item.title, type: "Event", subtitle: item.venueName, point: item.representativePoint?.coordinates });
      if (venues.status === "fulfilled") for (const item of venues.value.items ?? []) next.push({ id: String(item.id), label: item.name, type: "Venue", subtitle: item.category, point: item.representative_point?.coordinates ?? item.representativePoint?.coordinates });
      const features = [...(landmarks.status === "fulfilled" ? landmarks.value.features ?? [] : []), ...(campus.status === "fulfilled" ? campus.value.features ?? [] : [])];
      const savedNames = new Map<string, string>((names.status === "fulfilled" ? names.value.items ?? [] : []).map((item: { featureId: string; name: string }) => [item.featureId, item.name]));
      const seen = new Set<string>();
      for (const item of features) {
        const properties = item.properties as Record<string, unknown>;
        const savedName = savedNames.get(String(item.id));
        if (savedName) properties.name = savedName;
        const id = String(item.id ?? properties.osmId);
        if (seen.has(id) || ![properties.name, ...(Array.isArray(properties.venue_names) ? properties.venue_names : []), ...(Array.isArray(properties.search_terms) ? properties.search_terms : [])].some((term) => String(term ?? "").toLowerCase().includes(trimmed))) continue;
        seen.add(id);
        const venueName = Array.isArray(properties.venue_names) ? properties.venue_names.find((name) => String(name).toLowerCase().includes(trimmed)) : null;
        const venueNames = Array.isArray(properties.venue_names) ? properties.venue_names.map(String) : [];
        const venueIds = Array.isArray(properties.venue_ids) ? properties.venue_ids.map(String) : [];
        const matchedIndex = venueNames.findIndex((name) => name.toLowerCase().includes(trimmed));
        const venueId = matchedIndex >= 0 ? venueIds[matchedIndex] : properties.venue_id ? String(properties.venue_id) : undefined;
        next.push({ id, venueId, label: String(venueName ?? properties.name), type: properties.mapLayer === "buildings" || properties.rendering_category === "building" ? "Building" : "Other", subtitle: venueName && venueName !== properties.name ? `Inside ${properties.name}` : String(properties.buildingKind ?? properties.rendering_category ?? properties.mapLayer ?? "Campus landmark"), point: featurePoint(item) });
        if (seen.size >= 8) break;
      }
      setResults(next); setLoading(false);
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, source]);
  function choose(result: Result) { setDismissed(true); setQuery(result.label); focusMap(result.point); if (result.type === "Event") setEvent(result.id); else if (result.type === "Venue" || result.venueId) setVenue(result.venueId ?? result.id); else setFeature({ id: result.id, name: result.label, layer: result.type === "Building" ? "building" : "campus feature", category: result.subtitle, verificationStatus: "source_imported", center: result.point }); }
  const groups = ["Event", "Venue", "Building", "Other"] as const;

  return <div className="search-wrap">
    <label className="search-box"><span aria-hidden="true">⌕</span><input value={query} onFocus={() => setDismissed(false)} onChange={(event) => { setDismissed(false); setQuery(event.target.value); }} placeholder="Search events, venues, buildings" aria-label="Search events, venues, buildings" /><kbd>⌘ K</kbd></label>
    {!dismissed && query.trim().length >= 2 && <div className="search-results" role="listbox">{loading && <p className="search-state">Searching the campus…</p>}{!loading && searched && results.length === 0 && <p className="search-state">No matching events or locations.</p>}{!loading && groups.map((group) => { const items = results.filter((result) => result.type === group); return items.length ? <div key={group}><div className="search-group-label">{group}s</div>{items.map((result) => <button key={`${result.type}-${result.id}`} onClick={() => choose(result)}><span className="result-icon">{result.type === "Event" ? "✦" : result.type === "Venue" ? "⌂" : "◇"}</span><span><strong>{result.label}</strong><small>{result.subtitle ?? result.type}</small></span><span>↗</span></button>)}</div> : null; })}</div>}
  </div>;
}
