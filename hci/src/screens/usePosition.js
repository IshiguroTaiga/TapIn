import { useEffect, useState } from 'react';
import { geofenceCenter } from '../lib/geo';

/**
 * Where the student "is". For classroom demos we simulate the position:
 *  - inside  : at the venue center
 *  - outside : ~450 m north of the venue
 *  - mock    : at the venue, but flagged as a fake (mock-location) reading
 *  - real    : the phone's actual GPS via the browser Geolocation API
 */
export function usePosition(mode, geofence, refreshKey = 0) {
  const [real, setReal] = useState({ pos: null, accuracy: null, error: null, loading: false });

  useEffect(() => {
    if (mode !== 'real') return;
    if (!('geolocation' in navigator)) {
      setReal({ pos: null, accuracy: null, error: 'This browser has no GPS support.', loading: false });
      return;
    }
    setReal((r) => ({ ...r, loading: true, error: null }));
    const id = navigator.geolocation.watchPosition(
      (p) => setReal({ pos: { lat: p.coords.latitude, lng: p.coords.longitude }, accuracy: Math.round(p.coords.accuracy), error: null, loading: false }),
      (err) => setReal({ pos: null, accuracy: null, error: err.code === 1 ? 'Location permission was denied.' : 'Could not get your location.', loading: false }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [mode, refreshKey]);

  if (mode === 'real') return { ...real, isMock: false };

  const c = geofenceCenter(geofence);
  if (mode === 'outside') return { pos: { lat: c.lat + 0.004, lng: c.lng }, accuracy: 8, error: null, loading: false, isMock: false };
  return { pos: { ...c }, accuracy: mode === 'mock' ? 1 : 6, error: null, loading: false, isMock: mode === 'mock' };
}
