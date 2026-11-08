import { useState } from 'react';
import { CalendarDays, Clock, Crosshair, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import MapView from '../components/MapView';
import { StudentShell } from '../components/Shells';
import { EVENT, shortProgram } from '../data/mock';
import { distanceMeters, geofenceCenter, isInside } from '../lib/geo';
import { go, ROUTES } from '../router';
import { nowTime, useStore } from '../store';
import { usePosition } from './usePosition';

const MODES = [
  { id: 'inside', label: 'Inside' },
  { id: 'outside', label: 'Outside' },
  { id: 'mock', label: 'Mock GPS' },
  { id: 'real', label: 'Real GPS' },
];

/** Screen 2 – Event Check-in with GPS */
export default function CheckInScreen() {
  const { student, geofence, gpsMode, setGpsMode, addRecord } = useStore();
  const [refreshKey, setRefreshKey] = useState(0);
  const { pos, accuracy, error, loading, isMock } = usePosition(gpsMode, geofence, refreshKey);

  const inside = isInside(geofence, pos);
  const distance = pos ? Math.round(distanceMeters(geofenceCenter(geofence), pos)) : null;

  const checkIn = () => {
    if (isMock) {
      addRecord({
        key: `${student.id}-${Date.now()}`,
        studentId: student.id,
        name: student.name,
        program: shortProgram(student.program),
        section: student.section,
        event: EVENT.name,
        time: nowTime(),
        status: 'Blocked',
        note: 'Mock location detected',
      });
      go(ROUTES.blocked);
      return;
    }
    go(ROUTES.verify);
  };

  let status;
  if (loading) status = { tone: 'gray', title: 'Finding your location…', body: 'Keep the app open and stay still for a moment.' };
  else if (error) status = { tone: 'red', title: 'Location unavailable', body: error };
  else if (inside) status = { tone: 'green', title: 'You are inside the venue', body: `GPS accuracy ±${accuracy} m. You can check in now.` };
  else status = { tone: 'amber', title: 'You are outside the venue', body: `About ${distance} m from the venue center. Move closer to check in.` };

  return (
    <StudentShell title="Check in">
      <p className="greeting">Hi, <strong>{student.name.split(' ')[0]}</strong> 👋</p>

      <section className="card event-card">
        <span className="eyebrow">Ongoing event</span>
        <h2>{EVENT.name}</h2>
        <ul className="meta">
          <li><MapPin size={15} /> {EVENT.venue}</li>
          <li><CalendarDays size={15} /> {EVENT.date}</li>
          <li><Clock size={15} /> {EVENT.time}</li>
        </ul>
      </section>

      <MapView geofence={geofence} user={pos} userInside={inside} height={220} follow={pos} />

      <div className={`status-banner tone-${status.tone}`} role="status" aria-live="polite">
        <LocateFixed size={20} aria-hidden />
        <div>
          <strong>{status.title}</strong>
          <p>{status.body}</p>
        </div>
      </div>

      <button className="btn btn-primary btn-block btn-lg" disabled={!inside || loading} onClick={checkIn}>
        <Crosshair size={20} /> Check In
      </button>
      <button className="btn btn-ghost btn-block" onClick={() => setRefreshKey((k) => k + 1)}>
        <RefreshCw size={16} /> Refresh location
      </button>

      <fieldset className="demo-box">
        <legend>Demo control – simulate GPS</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <button key={m.id} type="button" className={gpsMode === m.id ? 'on' : ''} onClick={() => setGpsMode(m.id)} aria-pressed={gpsMode === m.id}>
              {m.label}
            </button>
          ))}
        </div>
        <small className="muted">Only for presenting the prototype. “Mock GPS” pretends a fake-location app is on.</small>
      </fieldset>
    </StudentShell>
  );
}
