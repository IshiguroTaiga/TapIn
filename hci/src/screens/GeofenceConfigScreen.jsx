import { useState } from 'react';
import { Circle, Hexagon, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react';
import MapView from '../components/MapView';
import { AdminShell } from '../components/Shells';
import { DEFAULT_GEOFENCE, EVENT } from '../data/mock';
import { useStore } from '../store';

const MIN_R = 10;
const MAX_R = 300;

/** Screen 3 – Geofence Configuration (circle or polygon, radius slider) */
export default function GeofenceConfigScreen({ route }) {
  const { geofence, saveGeofence, notify } = useStore();
  const [draft, setDraft] = useState(geofence);

  const isPolygon = draft.shape === 'polygon';
  const polyOk = draft.polygon.length >= 3;
  const dirty = JSON.stringify(draft) !== JSON.stringify(geofence);

  const onMapClick = (p) => {
    if (isPolygon) setDraft((d) => ({ ...d, polygon: [...d.polygon, p] }));
    else setDraft((d) => ({ ...d, center: p }));
  };

  const save = () => {
    if (isPolygon && !polyOk) {
      notify('A polygon needs at least 3 points', 'error');
      return;
    }
    saveGeofence(draft);
    notify('Geofence saved – students will see it on check-in', 'success');
  };

  return (
    <AdminShell
      route={route}
      title="Geofence Configuration"
      subtitle={`${EVENT.name} · ${EVENT.venue}`}
      actions={
        <button className="btn btn-primary" onClick={save} disabled={!dirty}>
          <Save size={16} /> Save geofence
        </button>
      }
    >
      <div className="config-grid">
        <section className="card">
          <h3>Boundary shape</h3>
          <div className="shape-toggle" role="radiogroup" aria-label="Boundary shape">
            <button role="radio" aria-checked={!isPolygon} className={!isPolygon ? 'on' : ''} onClick={() => setDraft((d) => ({ ...d, shape: 'circle' }))}>
              <Circle size={22} />
              <strong>Circle</strong>
              <span>Center point + radius. Quick to set up.</span>
            </button>
            <button role="radio" aria-checked={isPolygon} className={isPolygon ? 'on' : ''} onClick={() => setDraft((d) => ({ ...d, shape: 'polygon' }))}>
              <Hexagon size={22} />
              <strong>Polygon</strong>
              <span>Trace the building outline. More accurate.</span>
            </button>
          </div>

          {!isPolygon ? (
            <div className="stack">
              <label className="field">
                <span className="row-between">
                  Radius <strong className="value">{draft.radius} m</strong>
                </span>
                <input
                  type="range"
                  min={MIN_R}
                  max={MAX_R}
                  step={5}
                  value={draft.radius}
                  onChange={(e) => setDraft((d) => ({ ...d, radius: Number(e.target.value) }))}
                  aria-valuetext={`${draft.radius} meters`}
                />
                <span className="row-between muted small"><span>{MIN_R} m</span><span>{MAX_R} m</span></span>
              </label>
              <p className="hint">Tap the map to move the center point.</p>
              <p className="muted small mono">Center: {draft.center.lat.toFixed(5)}, {draft.center.lng.toFixed(5)}</p>
            </div>
          ) : (
            <div className="stack">
              <p className="hint">Tap the map to add corners in order around the venue.</p>
              <p>
                <strong>{draft.polygon.length}</strong> point{draft.polygon.length === 1 ? '' : 's'}
                {!polyOk && <span className="error-text"> · need at least 3</span>}
              </p>
              <div className="row">
                <button className="btn btn-outline" disabled={!draft.polygon.length} onClick={() => setDraft((d) => ({ ...d, polygon: d.polygon.slice(0, -1) }))}>
                  <Undo2 size={16} /> Undo point
                </button>
                <button className="btn btn-outline danger" disabled={!draft.polygon.length} onClick={() => setDraft((d) => ({ ...d, polygon: [] }))}>
                  <Trash2 size={16} /> Clear
                </button>
              </div>
            </div>
          )}

          <hr />
          <button className="btn btn-ghost" onClick={() => setDraft(DEFAULT_GEOFENCE)}>
            <RotateCcw size={16} /> Restore default
          </button>
          {dirty && <p className="muted small">You have unsaved changes.</p>}
        </section>

        <section className="card map-card">
          <MapView geofence={draft} onMapClick={onMapClick} draftPolygon={isPolygon ? draft.polygon : undefined} height={460} zoom={18} />
        </section>
      </div>
    </AdminShell>
  );
}
