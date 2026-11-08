import { useState } from 'react';
import { Layers, RotateCcw, X } from 'lucide-react';
import { go, ROUTES } from '../router';
import { useStore } from '../store';
import { STUDENTS } from '../data/mock';

const SCREENS = [
  { n: 1, label: 'Student ID Login', path: ROUTES.login },
  { n: 2, label: 'Event Check-in (GPS)', path: ROUTES.checkIn, needsStudent: true },
  { n: 3, label: 'Geofence Configuration', path: ROUTES.geofence },
  { n: 4, label: 'Check-in Blocked', path: ROUTES.blocked, needsStudent: true },
  { n: 5, label: 'Student ID Verification', path: ROUTES.verify, needsStudent: true },
  { n: 6, label: 'Attendance Reports', path: ROUTES.reports },
];

/**
 * Floating "jump to screen" menu for presenting the prototype.
 * Lets the panel open any of the 6 Figma screens directly.
 */
export default function PrototypeNav({ route }) {
  const [open, setOpen] = useState(false);
  const { student, login, reset, notify } = useStore();

  const jump = (s) => {
    if (s.needsStudent && !student) login(STUDENTS['23-140015']);
    setOpen(false);
    go(s.path);
  };

  return (
    <div className="proto-nav">
      {open && (
        <div className="proto-panel" role="menu">
          <div className="proto-head">
            <strong>Prototype screens</strong>
            <button className="icon-btn dark" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </div>
          {SCREENS.map((s) => (
            <button key={s.n} role="menuitem" className={`proto-item ${route === s.path ? 'active' : ''}`} onClick={() => jump(s)}>
              <span className="proto-n">{s.n}</span>
              {s.label}
            </button>
          ))}
          <button
            className="proto-item proto-reset"
            onClick={() => {
              reset();
              setOpen(false);
              go(ROUTES.login);
              notify('Demo data reset');
            }}
          >
            <RotateCcw size={14} /> Reset demo data
          </button>
        </div>
      )}
      <button className="proto-fab" aria-label="Prototype screens" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Layers size={18} aria-hidden /> <span>Screens</span>
      </button>
    </div>
  );
}
