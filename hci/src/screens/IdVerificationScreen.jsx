import { useEffect, useState } from 'react';
import { Camera, CheckCircle2, IdCard, RotateCw } from 'lucide-react';
import { StudentShell } from '../components/Shells';
import { StatusChip } from '../components/ui';
import { EVENT, shortProgram } from '../data/mock';
import { go, ROUTES } from '../router';
import { nowTime, useStore } from '../store';

/** Screen 5 – Student ID Verification */
export default function IdVerificationScreen() {
  const { student, addRecord } = useStore();
  const [photo, setPhoto] = useState(null);
  const [done, setDone] = useState(null); // { status, time }

  useEffect(() => () => photo && URL.revokeObjectURL(photo), [photo]);

  const finish = (status, note = '') => {
    const time = nowTime();
    addRecord({
      key: `${student.id}-${Date.now()}`,
      studentId: student.id,
      name: student.name,
      program: shortProgram(student.program),
      section: student.section,
      event: EVENT.name,
      time,
      status,
      note,
    });
    setDone({ status, time });
  };

  if (done) {
    const ok = done.status === 'Present';
    return (
      <StudentShell title="Verification">
        <div className={`result ${ok ? 'tone-green' : 'tone-amber'}`}>
          <CheckCircle2 size={56} />
          <h2>{ok ? 'You’re checked in!' : 'Sent for review'}</h2>
          <p>
            {ok
              ? `Your attendance for ${EVENT.name} was recorded at ${done.time}.`
              : 'An organizer will review your ID. Your check-in time was saved.'}
          </p>
          <StatusChip status={done.status} label={ok ? 'Present · Verified' : 'Needs review'} />
        </div>
        <button className="btn btn-outline btn-block" onClick={() => go(ROUTES.checkIn)}>Back to event</button>
      </StudentShell>
    );
  }

  return (
    <StudentShell title="Verify your ID">
      <p className="muted">Last step. Confirm these details match your MMSU ID card.</p>

      <section className="card id-card">
        <div className="id-avatar" aria-hidden>{student.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        <dl>
          <dt>Name</dt><dd>{student.name}</dd>
          <dt>Student ID</dt><dd>{student.id}</dd>
          <dt>College</dt><dd>{student.college}</dd>
          <dt>Program</dt><dd>{student.program} – {student.section}</dd>
        </dl>
      </section>

      <label className={`photo-drop ${photo ? 'has-photo' : ''}`}>
        {photo ? (
          <img src={photo} alt="Your ID card photo" />
        ) : (
          <>
            <IdCard size={32} />
            <strong>Take a photo of your ID</strong>
            <span className="muted small">Front side, all four corners visible</span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setPhoto(URL.createObjectURL(f));
          }}
        />
      </label>
      {photo && (
        <button className="btn btn-ghost btn-block" onClick={() => setPhoto(null)}>
          <RotateCw size={16} /> Retake photo
        </button>
      )}

      <button className="btn btn-primary btn-block btn-lg" disabled={!photo} onClick={() => finish('Present')}>
        <Camera size={18} /> Confirm & Check In
      </button>
      <button className="btn btn-outline btn-block" onClick={() => finish('Needs review', 'Details reported as incorrect')}>
        These details are wrong
      </button>
    </StudentShell>
  );
}
