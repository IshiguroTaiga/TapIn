// Geofence math used by the prototype.
// Circle: Haversine distance from the center <= radius.
// Polygon: ray casting (same idea as the thesis); a point on an edge counts as inside.

const R = 6371000; // Earth radius in meters
const toRad = (d) => (d * Math.PI) / 180;

export function distanceMeters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function onSegment(p, a, b) {
  const cross = (p.lng - a.lng) * (b.lat - a.lat) - (p.lat - a.lat) * (b.lng - a.lng);
  if (Math.abs(cross) > 1e-12) return false;
  return (
    p.lng >= Math.min(a.lng, b.lng) && p.lng <= Math.max(a.lng, b.lng) &&
    p.lat >= Math.min(a.lat, b.lat) && p.lat <= Math.max(a.lat, b.lat)
  );
}

export function pointInPolygon(p, poly) {
  if (poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (onSegment(p, a, b)) return true;
    const crosses = a.lat > p.lat !== b.lat > p.lat &&
      p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function centroid(poly) {
  if (!poly.length) return null;
  const s = poly.reduce((acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }), { lat: 0, lng: 0 });
  return { lat: s.lat / poly.length, lng: s.lng / poly.length };
}

export function geofenceCenter(g) {
  return g.shape === 'polygon' && g.polygon.length >= 3 ? centroid(g.polygon) : g.center;
}

export function isInside(g, p) {
  if (!p) return false;
  return g.shape === 'polygon' ? pointInPolygon(p, g.polygon) : distanceMeters(g.center, p) <= g.radius;
}
