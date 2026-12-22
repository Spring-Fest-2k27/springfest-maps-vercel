"use client";
import { useEffect, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";
import { sampleVenues } from "@maps/features/timeline/sample-venues";
import { featureCenter } from "@maps/features/venues/feature-point";

type Place = { name: string; point: [number, number]; venueId?: string; featureId?: string };
function picking(active: boolean) { window.dispatchEvent(new CustomEvent("sf-pick-origin", { detail: active })); }

export function RoutePanel() {
  const destination = useMapsStore(s => s.routeDestinationId);
  const origin = useMapsStore(s => s.routeOrigin);
  const route = useMapsStore(s => s.routeGeoJson);
  const setDestination = useMapsStore(s => s.setRouteDestination);
  const setOrigin = useMapsStore(s => s.setRouteOrigin);
  const setRoute = useMapsStore(s => s.setRouteGeoJson);
  const setVenue = useMapsStore(s => s.setSelectedVenue);
  const [name, setName] = useState("Selected venue");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [originName, setOriginName] = useState("");
  const [originVenueId, setOriginVenueId] = useState<string | undefined>();
  const [originFeatureId, setOriginFeatureId] = useState<string | undefined>();
  const [selecting, setSelecting] = useState(false);
  const [accessible, setAccessible] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!destination) return;
    const sample = sampleVenues.find(v => v.id === destination);
    setName(sample?.name ?? "Selected venue");
    setQuery(""); setOriginName(""); setOriginVenueId(undefined); setOriginFeatureId(undefined); setMessage(""); setSelecting(false); setOrigin(null); setRoute(null);
    if (!sample) fetch('/api/venues/' + destination).then(r => r.ok ? r.json() : null).then(v => { if (v?.name) setName(v.name); }).catch(() => {});
  }, [destination, setOrigin, setRoute]);

  useEffect(() => {
    if (!destination) return;
    let active = true;
    Promise.all(['/data/iitkgp-campus-styled.geojson', '/data/festival-landmarks.geojson'].map(url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null))).then(data => {
      const found: Place[] = sampleVenues.map(v => ({ name: v.name, point: v.point as [number, number], venueId: v.id }));
      for (const collection of data) for (const f of collection?.features ?? []) {
        const p = f.properties ?? {};
        if (!p.name || !['buildings', 'points-of-interest'].includes(p.mapLayer) && !p.venue_id && !p.venue_ids?.length) continue;
        const point = f.geometry ? featureCenter(f.geometry) : null;
        if (!point) continue;
        found.push({ name: String(p.name), point, featureId: String(f.id) });
        if (Array.isArray(p.venue_names)) p.venue_names.forEach((label: string, index: number) => found.push({ name: String(label), point, venueId: p.venue_ids?.[index] }));
      }
      if (active) setPlaces([...new Map(found.map(p => [p.name.toLowerCase(), p])).values()]);
    });
    return () => { active = false; };
  }, [destination]);

  useEffect(() => {
    const picked = (e: Event) => {
      setOrigin((e as CustomEvent<[number, number]>).detail); setOriginName("Map point"); setOriginVenueId(undefined); setOriginFeatureId(undefined); setQuery(""); setSelecting(false); picking(false); setMessage("Starting point selected.");
    };
    window.addEventListener("sf-origin-picked", picked);
    return () => { window.removeEventListener("sf-origin-picked", picked); picking(false); };
  }, [setOrigin]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch('/api/venues?q=' + encodeURIComponent(term) + '&limit=25', { signal: controller.signal })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (!Array.isArray(data?.items)) return;
          const extra: Place[] = data.items.flatMap((v: { id: string; name: string; representative_point?: { coordinates?: [number, number] } }) =>
            v.representative_point?.coordinates ? [{ name: v.name, point: v.representative_point.coordinates, venueId: v.id }] : []);
          setPlaces(previous => [...new Map([...previous, ...extra].map(p => [p.name.toLowerCase(), p])).values()]);
        }).catch(() => {});
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  if (!destination) return null;
  const close = () => { picking(false); setDestination(null); setRoute(null); setVenue(destination); };
  const choose = (point: [number, number], label: string, venueId?: string, featureId?: string) => { setOrigin(point); setOriginName(label); setOriginVenueId(venueId); setOriginFeatureId(featureId); setQuery(""); setSelecting(false); picking(false); setMessage("Starting point selected."); };
  const locate = () => {
    if (!navigator.geolocation) { setMessage("Location is unavailable. Choose a place or map point."); return; }
    setMessage("Requesting location…");
    navigator.geolocation.getCurrentPosition(p => choose([p.coords.longitude, p.coords.latitude], "My location"), () => setMessage("Location unavailable. Choose a place or map point."), { timeout: 10000 });
  };
  const calculate = async () => {
    if (!origin) return;
    setLoading(true); setMessage("");
    try {
      const response = await fetch('/api/navigation', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ origin, originVenueId, originFeatureId, destinationVenueId: destination, accessibleOnly: accessible }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Verified route unavailable.");
      setRoute(data.path);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Route unavailable."); }
    finally { setLoading(false); }
  };
  const results = query.trim().length >= 2 ? places.filter(p => p.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [];
  return <div className={"route-panel" + (selecting ? " picking-origin" : "")}>
    <div className="panel-kicker">Walking route</div><button className="panel-close" onClick={close} aria-label="Close route">×</button>
    <h3>{name}</h3>
    {selecting ? <><p>Tap your starting point on the map.</p><button className="route-secondary" onClick={() => { picking(false); setSelecting(false); }}>Cancel</button></> : route ? <>
      <div className="route-summary">{route.properties.sameArea ? "Same building or complex" : `${Math.round(Number(route.properties.distanceMeters))} m · ${Math.ceil(Number(route.properties.durationSeconds) / 60)} min`}</div>
      {route.properties.sameArea ? <p>Both venues are inside {String(route.properties.destinationAnchorName)}. No outdoor walking route is needed.</p> : (route.properties.originAnchorName || route.properties.destinationAnchorName) && <p>{route.properties.originAnchorName ? `Starts at ${String(route.properties.originAnchorName)}. ` : ""}{route.properties.destinationAnchorName ? `Ends at ${String(route.properties.destinationAnchorName)}.` : ""}</p>}
      {route.properties.approximate && <p>Approximate OpenStreetMap route. Check entrances and accessibility on site.</p>}
      <button className="route-secondary" onClick={() => setRoute(null)}>Change starting point</button>
    </> : <>
      <label className="origin-search">Starting location<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search a hall, building or venue" /></label>
      {query.trim().length >= 2 && <div className="origin-results">{results.length ? results.map(p => <button key={p.name} onClick={() => choose(p.point, p.name, p.venueId, p.featureId)}>{p.name}</button>) : <p>No matching places.</p>}</div>}
      <button className="route-secondary" onClick={() => { setSelecting(true); picking(true); document.querySelector('.maps-workspace')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}>Choose on map</button>
      <button className="route-secondary" onClick={locate}>Use my location</button>
      {originName && <p>From: {originName}</p>}
      <label className="accessible-toggle"><input type="checkbox" checked={accessible} onChange={e => setAccessible(e.target.checked)} /> Avoid mapped steps (accessibility unverified)</label>
      <button className="gold-button route-action" disabled={!origin || loading} onClick={calculate}>{loading ? "Finding route…" : "Calculate walking route"}</button>
    </>}
    {message && <p role="status">{message}</p>}
  </div>;
}
