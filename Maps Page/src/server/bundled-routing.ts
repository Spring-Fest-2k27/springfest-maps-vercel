import campusRoads from "./routing-network.json";
import venueAreas from "./routing-venues.json";
import { sampleVenues } from "../features/timeline/sample-venues";
import { containsFourCorners, containsPoint, type PolygonGeometry } from "../features/venues/containment";
import { featureCenter } from "../features/venues/feature-point";

type Point = [number, number];
type Edge = { to: string; metres: number; steps: boolean };
type RoadFeature = { highway: string; foot?: string; access?: string; coordinates: Point[] };
type Graph = { points: Map<string, Point>; edges: Map<string, Edge[]>; component: Set<string> };
type VenueArea = { id: string; name: string; venueIds: string[]; geometry: PolygonGeometry };
const areas = venueAreas as VenueArea[];
const sharedAreas = areas.filter((area) => area.venueIds.length > 1);

const key = (point: Point) => `${point[0]},${point[1]}`;
function metres(a: Point, b: Point) {
  const lat = Math.PI / 180;
  const dLat = (b[1] - a[1]) * lat;
  const dLon = (b[0] - a[0]) * lat;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * lat) * Math.cos(b[1] * lat) * Math.sin(dLon / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

let cachedGraph: Graph | undefined;
function graph(): Graph {
  if (cachedGraph) return cachedGraph;
  const points = new Map<string, Point>();
  const edges = new Map<string, Edge[]>();
  const features = campusRoads as RoadFeature[];
  for (const feature of features) {
    const highway = feature.highway;
    if (!highway || ["motorway", "trunk", "primary", "primary_link", "construction"].includes(highway) || feature.foot === "no" || feature.access === "no") continue;
    const coordinates = feature.coordinates;
    for (let i = 1; i < coordinates.length; i++) {
      const a = coordinates[i - 1], b = coordinates[i];
      const aKey = key(a), bKey = key(b);
      if (aKey === bKey) continue;
      const length = metres(a, b);
      if (!Number.isFinite(length) || length <= 0) continue;
      points.set(aKey, a); points.set(bKey, b);
      for (const [from, to] of [[aKey, bKey], [bKey, aKey]]) {
        const list = edges.get(from) ?? [];
        list.push({ to, metres: length, steps: highway === "steps" });
        edges.set(from, list);
      }
    }
  }

  // Ignore isolated OSM fragments; snapping to one would produce a false route.
  const seen = new Set<string>();
  let component = new Set<string>();
  for (const start of points.keys()) {
    if (seen.has(start)) continue;
    const queue = [start], current = new Set<string>([start]);
    seen.add(start);
    for (let i = 0; i < queue.length; i++) for (const edge of edges.get(queue[i]) ?? []) {
      if (seen.has(edge.to)) continue;
      seen.add(edge.to); current.add(edge.to); queue.push(edge.to);
    }
    if (current.size > component.size) component = current;
  }
  cachedGraph = { points, edges, component };
  return cachedGraph;
}

function nearest(point: Point, network: Graph) {
  let id: string | null = null, distance = Infinity;
  for (const candidate of network.component) {
    const d = metres(point, network.points.get(candidate)!);
    if (d < distance) { id = candidate; distance = d; }
  }
  return distance <= 300 ? { id: id!, distance } : null;
}

function parentForVenue(venueId: string): VenueArea | undefined {
  const direct = sharedAreas.find((area) => area.venueIds.includes(venueId));
  if (direct) return direct;
  const child = areas.find((area) => area.venueIds.includes(venueId));
  if (!child) return undefined;
  const corners = child.geometry.type === "Polygon" ? child.geometry.coordinates[0].slice(0, 4) : child.geometry.coordinates[0][0].slice(0, 4);
  return sharedAreas.find((parent) => containsFourCorners(parent.geometry, corners));
}

function parentForPoint(point: Point): VenueArea | undefined {
  return sharedAreas.find((area) => containsPoint(area.geometry, point));
}

const parentAnchors = new Map<string, string>();
function parentAnchor(parent: VenueArea, network: Graph) {
  const existing = parentAnchors.get(parent.id);
  if (existing) return { id: existing, distance: 0 };
  const center = featureCenter(parent.geometry);
  if (!center) throw new Error("ROUTE_UNAVAILABLE");
  let id: string | null = null, distance = Infinity;
  for (const candidate of network.component) {
    const point = network.points.get(candidate)!;
    if (containsPoint(parent.geometry, point)) continue;
    const d = metres(center, point);
    if (d < distance) { id = candidate; distance = d; }
  }
  if (!id || distance > 300) throw new Error("ROUTE_UNAVAILABLE");
  parentAnchors.set(parent.id, id);
  return { id, distance: 0 };
}

type QueueItem = { id: string; distance: number };
class MinQueue {
  private heap: QueueItem[] = [];
  push(item: QueueItem) {
    const h = this.heap; h.push(item);
    let i = h.length - 1;
    while (i > 0) { const parent = (i - 1) >> 1; if (h[parent].distance <= item.distance) break; h[i] = h[parent]; i = parent; }
    h[i] = item;
  }
  pop(): QueueItem | undefined {
    const h = this.heap, first = h[0], last = h.pop();
    if (!h.length || !last) return first;
    let i = 0;
    while (2 * i + 1 < h.length) {
      let child = 2 * i + 1;
      if (child + 1 < h.length && h[child + 1].distance < h[child].distance) child++;
      if (last.distance <= h[child].distance) break;
      h[i] = h[child]; i = child;
    }
    h[i] = last;
    return first;
  }
  get length() { return this.heap.length; }
}

export function findBundledRoute(input: { origin: Point; originVenueId?: string; originFeatureId?: string; destinationVenueId: string; accessibleOnly: boolean }) {
  const venue = sampleVenues.find(item => item.id === input.destinationVenueId);
  if (!venue) return null;
  const network = graph();
  const originParent = (input.originVenueId ? parentForVenue(input.originVenueId) : undefined) ?? (input.originFeatureId ? sharedAreas.find((area) => area.id === input.originFeatureId) : undefined) ?? parentForPoint(input.origin);
  const destinationParent = parentForVenue(input.destinationVenueId);
  const start = originParent ? parentAnchor(originParent, network) : nearest(input.origin, network);
  const finish = destinationParent ? parentAnchor(destinationParent, network) : nearest(venue.point as Point, network);
  if (!start || !finish) throw new Error("ROUTE_UNAVAILABLE");
  const routeOrigin = originParent ? network.points.get(start.id)! : input.origin;
  const destination = destinationParent ? network.points.get(finish.id)! : venue.point as Point;
  const distances = new Map<string, number>([[start.id, 0]]);
  const previous = new Map<string, string>();
  const queue = new MinQueue(); queue.push({ id: start.id, distance: 0 });
  while (queue.length) {
    const current = queue.pop()!;
    if (current.id === finish.id) break;
    if (current.distance !== distances.get(current.id)) continue;
    for (const edge of network.edges.get(current.id) ?? []) {
      if (input.accessibleOnly && edge.steps) continue;
      const next = current.distance + edge.metres;
      if (next >= (distances.get(edge.to) ?? Infinity)) continue;
      distances.set(edge.to, next); previous.set(edge.to, current.id);
      queue.push({ id: edge.to, distance: next });
    }
  }
  const roadDistance = distances.get(finish.id);
  if (roadDistance === undefined) throw new Error("ROUTE_UNAVAILABLE");
  const nodeIds = [finish.id];
  while (nodeIds[0] !== start.id) {
    const parent = previous.get(nodeIds[0]);
    if (!parent) throw new Error("ROUTE_UNAVAILABLE");
    nodeIds.unshift(parent);
  }
  const coordinates = [routeOrigin, ...nodeIds.map(id => network.points.get(id)!), destination].filter((point, index, all) => index === 0 || key(point) !== key(all[index - 1]));
  if (coordinates.length === 1) coordinates.push(coordinates[0]);
  const distanceMeters = roadDistance + start.distance + finish.distance;
  const durationSeconds = Math.round(distanceMeters / 1.35);
  return {
    status: "ROUTE_FOUND", origin: input.origin, destination: { type: "Point", coordinates: destination }, accessibleOnly: input.accessibleOnly,
    path: { type: "Feature", geometry: { type: "LineString", coordinates }, properties: { distanceMeters, durationSeconds, source: "OpenStreetMap", approximate: true, accessibilityVerified: false, originAnchorName: originParent?.name ?? null, destinationAnchorName: destinationParent?.name ?? null, sameArea: !!originParent && originParent.id === destinationParent?.id } },
    distanceMeters, durationSeconds,
    instructions: [{ text: "Approximate route using mapped campus roads and paths. Confirm entrances and accessibility on site.", distanceMeters }],
  };
}
