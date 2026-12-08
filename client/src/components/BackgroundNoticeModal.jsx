import React, { useEffect } from 'react';
import { X, IdCard, MapPin, LogIn, Smartphone, LocateOff } from 'lucide-react';

// Plain-language help for students (opened from the "Help" button).
export default function BackgroundNoticeModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const steps = [
    { icon: IdCard, title: 'Type your Student ID', body: 'Use the number on your MMSU ID, for example 23-140015.' },
    { icon: MapPin, title: 'Share your location', body: 'Tap "Share my location" and choose Allow when your phone asks.' },
    { icon: LogIn, title: 'Tap "Time In"', body: 'The button turns on once you are inside the event area.' },
    { icon: LogIn, title: 'Tap "Time Out" before you leave', body: 'If the event has stations, finish them first.' }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="help-title" className="text-lg font-extrabold text-gray-900">How to record your attendance</h2>
            <p className="text-sm text-gray-600">It only takes a minute.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"
            aria-label="Close help"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-8 h-8 rounded-full bg-brand-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <div>
                <div className="font-semibold text-gray-900">{s.title}</div>
                <div className="text-sm text-gray-600">{s.body}</div>
              </div>
            </li>
          ))}
        </ol>

        <div className="p-4 rounded-2xl bg-gold-50 border border-gold-200 space-y-2 text-sm text-gray-800">
          <div className="font-bold text-gray-900 flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-gold-700" />
            Keep this page open during the event
          </div>
          <p>
            Your phone stops sharing location when this page is closed. If you walk out of the event area,
            you get a few minutes to come back before it counts against you.
          </p>
          <p>
            <strong>Tip:</strong> add TapIn to your home screen (browser menu → <em>Add to Home screen</em>)
            so it opens like an app.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-1.5 text-sm text-gray-800">
          <div className="font-bold text-gray-900 flex items-center gap-2">
            <LocateOff className="w-5 h-5 text-gray-600" />
            Location not working?
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>Turn on Location / GPS in your phone settings.</li>
            <li>Tap the lock icon beside the web address → <em>Location</em> → <em>Allow</em>, then reload.</li>
            <li>Step outside or near a window if the GPS accuracy is poor.</li>
            <li>Fake-GPS / mock location apps will block your check-in.</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-xl font-bold bg-brand-700 hover:bg-brand-800 text-white cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
