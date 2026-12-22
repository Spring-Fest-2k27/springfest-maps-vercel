export type Point = [number, number];
export type PolygonGeometry = { type: "Polygon"; coordinates: Point[][] } | { type: "MultiPolygon"; coordinates: Point[][][] };

function inRing(point: Point, ring: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i];
    const cross = (point[1] - a[1]) * (b[0] - a[0]) - (point[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(cross) < 1e-11 && point[0] >= Math.min(a[0], b[0]) && point[0] <= Math.max(a[0], b[0]) && point[1] >= Math.min(a[1], b[1]) && point[1] <= Math.max(a[1], b[1])) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function containsPoint(parent: PolygonGeometry, point: Point): boolean {
  const polygons = parent.type === "Polygon" ? [parent.coordinates] : parent.coordinates;
  return polygons.some((rings) => inRing(point, rings[0]) && !rings.slice(1).some((hole) => inRing(point, hole)));
}

export function containsFourCorners(parent: PolygonGeometry, corners: Point[]): boolean {
  if (corners.length !== 4) return false;
  const polygons = parent.type === "Polygon" ? [parent.coordinates] : parent.coordinates;
  return polygons.some((rings) => corners.every((point) => inRing(point, rings[0]) && !rings.slice(1).some((hole) => inRing(point, hole))));
}
