import { useEffect } from 'react';
import { Circle, CircleMarker, MapContainer, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const TEAL = '#0d9488';

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.panTo([center.lat, center.lng], { animate: true });
  }, [center?.lat, center?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/**
 * Map with the geofence drawn on it.
 * - geofence: { shape, center, radius, polygon }
 * - user: optional { lat, lng } student position
 * - draftPolygon: vertices being drawn on the config screen (not closed yet)
 */
export default function MapView({ geofence, user, userInside, onMapClick, draftPolygon, height = 260, zoom = 18, follow }) {
  const center = geofence.shape === 'polygon' && geofence.polygon.length ? geofence.polygon[0] : geofence.center;
  const polygon = draftPolygon ?? geofence.polygon;

  return (
    <div className="map" style={{ height }}>
      <MapContainer center={[center.lat, center.lng]} zoom={zoom} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        {onMapClick && <ClickHandler onClick={onMapClick} />}
        {follow && <Recenter center={follow} />}

        {geofence.shape === 'circle' && (
          <>
            <Circle center={[geofence.center.lat, geofence.center.lng]} radius={geofence.radius} pathOptions={{ color: TEAL, fillOpacity: 0.15 }} />
            <CircleMarker center={[geofence.center.lat, geofence.center.lng]} radius={4} pathOptions={{ color: TEAL, fillOpacity: 1 }} />
          </>
        )}

        {geofence.shape === 'polygon' && polygon.length >= 3 && (
          <Polygon positions={polygon.map((p) => [p.lat, p.lng])} pathOptions={{ color: TEAL, fillOpacity: 0.15 }} />
        )}
        {geofence.shape === 'polygon' && polygon.length > 0 && polygon.length < 3 && (
          <Polyline positions={polygon.map((p) => [p.lat, p.lng])} pathOptions={{ color: TEAL, dashArray: '4 6' }} />
        )}
        {geofence.shape === 'polygon' && draftPolygon &&
          polygon.map((p, i) => (
            <CircleMarker key={i} center={[p.lat, p.lng]} radius={5} pathOptions={{ color: '#0f1e3d', fillColor: '#fff', fillOpacity: 1, weight: 2 }}>
              <Tooltip direction="top" offset={[0, -4]}>{`Point ${i + 1}`}</Tooltip>
            </CircleMarker>
          ))}

        {user && (
          <CircleMarker
            center={[user.lat, user.lng]}
            radius={8}
            pathOptions={{ color: '#fff', weight: 3, fillColor: userInside ? '#16a34a' : '#dc2626', fillOpacity: 1 }}
          >
            <Tooltip direction="top" offset={[0, -6]} permanent>You</Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
    </div>
  );
}
