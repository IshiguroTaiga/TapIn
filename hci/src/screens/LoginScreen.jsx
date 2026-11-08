import { useState } from 'react';
import { ArrowRight, IdCard } from 'lucide-react';
import { StudentShell } from '../components/Shells';
import { STUDENTS } from '../data/mock';
import { go, ROUTES } from '../router';
import { useStore } from '../store';

const ID_PATTERN = /^\d{2}-\d{6}$/;

// Auto-insert the dash so students only type digits: 23140015 -> 23-140015
function formatId(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  return digits.length > 2 ? `${digits.slice(0, 2)}-${digits.slice(2)}` : digits;
}

/** Screen 1 – Student ID Login */
export default function LoginScreen() {
  const { login } = useStore();
  const [id, setId] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!ID_PATTERN.test(id)) {
      setError('Enter your Student ID in the format 23-140015.');
      return;
    }
    const student = STUDENTS[id];
    if (!student) {
      setError('We couldn’t find that Student ID. Check the number on your MMSU ID.');
      return;
    }
    login(student);
    go(ROUTES.checkIn);
  };

  return (
    <StudentShell title="Sign in" showLogout={false}>
      <div className="login-hero">
        <div className="hero-icon"><IdCard size={32} /></div>
        <h2>Welcome to TapIn</h2>
        <p className="muted">Event attendance for MMSU students. Sign in with your Student ID.</p>
      </div>

      <form onSubmit={submit} className="stack" noValidate>
        <label className="field">
          <span>Student ID</span>
          <input
            inputMode="numeric"
            autoComplete="username"
            placeholder="23-140015"
            value={id}
            onChange={(e) => {
              setId(formatId(e.target.value));
              setError('');
            }}
            aria-invalid={!!error}
            aria-describedby="id-help"
            className={error ? 'invalid' : ''}
          />
          <small id="id-help" className={error ? 'error-text' : 'muted'}>
            {error || 'Format: xx-xxxxxx (found on your MMSU ID card)'}
          </small>
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={id.length < 9}>
          Continue <ArrowRight size={18} />
        </button>
      </form>

      <div className="demo-hint">
        <strong>Demo IDs:</strong>{' '}
        {Object.keys(STUDENTS).map((sid) => (
          <button key={sid} type="button" className="link-btn" onClick={() => { setId(sid); setError(''); }}>
            {sid}
          </button>
        ))}
      </div>

      <p className="foot muted">
        Organizer? <a href={`#${ROUTES.geofence}`}>Open the organizer dashboard</a>
      </p>
    </StudentShell>
  );
}
