import { useState } from 'react';
import { Flag, RotateCw, ShieldX } from 'lucide-react';
import { StudentShell } from '../components/Shells';
import { go, ROUTES } from '../router';
import { useStore } from '../store';

const STEPS = [
  'Turn off or uninstall any fake GPS / mock location app.',
  'Open Settings → Developer options → “Select mock location app” and choose None.',
  'Set Location mode to High accuracy (GPS + Wi-Fi).',
  'Close TapIn completely, then open it again.',
];

/** Screen 4 – Check-in Blocked (mock location detected) */
export default function BlockedScreen() {
  const { notify } = useStore();
  const [reporting, setReporting] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <StudentShell title="Check-in blocked">
      <div className="blocked-hero">
        <div className="blocked-icon"><ShieldX size={40} /></div>
        <h2>Mock location detected</h2>
        <p>We couldn’t record your attendance because your phone is reporting a fake (simulated) location.</p>
      </div>

      <section className="card">
        <h3>How to fix it</h3>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={i}><span className="step-n">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </section>

      <button className="btn btn-primary btn-block btn-lg" onClick={() => go(ROUTES.checkIn)}>
        <RotateCw size={18} /> Try Again
      </button>
      <button className="btn btn-outline btn-block" onClick={() => setReporting(true)}>
        <Flag size={16} /> Report a Problem
      </button>
      <p className="muted small center">This attempt was logged for the event organizer.</p>

      {reporting && (
        <div className="modal-backdrop" onClick={() => setReporting(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              setReporting(false);
              setMessage('');
              notify('Report sent to the event organizer', 'success');
            }}
          >
            <h3>Report a problem</h3>
            <p className="muted small">Not using a fake GPS app? Tell the organizer what happened.</p>
            <textarea
              rows={4}
              placeholder="e.g. I don’t have any mock location app installed."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
            <div className="row-end">
              <button type="button" className="btn btn-ghost" onClick={() => setReporting(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={!message.trim()}>Send report</button>
            </div>
          </form>
        </div>
      )}
    </StudentShell>
  );
}
