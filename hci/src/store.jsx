import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_GEOFENCE, SEED_RECORDS } from './data/mock';

// One shared state object for the whole prototype. It is kept in the browser's
// localStorage so a refresh during a demo doesn't lose the saved geofence or
// new check-ins. "Reset demo" clears it.
const KEY = 'tapin-hci-state-v1';

const INITIAL = {
  student: null, // logged-in student profile
  geofence: DEFAULT_GEOFENCE,
  records: SEED_RECORDS,
  gpsMode: 'inside', // demo control: 'inside' | 'outside' | 'mock' | 'real'
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...INITIAL, ...JSON.parse(raw) } : INITIAL;
  } catch {
    return INITIAL;
  }
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage blocked – the demo still works for this session */
    }
  }, [state]);

  const notify = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const api = useMemo(
    () => ({
      ...state,
      toast,
      notify,
      login: (student) => setState((s) => ({ ...s, student })),
      logout: () => setState((s) => ({ ...s, student: null })),
      setGpsMode: (gpsMode) => setState((s) => ({ ...s, gpsMode })),
      saveGeofence: (geofence) => setState((s) => ({ ...s, geofence })),
      addRecord: (record) => setState((s) => ({ ...s, records: [record, ...s.records] })),
      reset: () => setState(INITIAL),
    }),
    [state, toast, notify],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

export function nowTime() {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
