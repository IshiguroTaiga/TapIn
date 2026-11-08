import { useEffect, useState } from 'react';

// Tiny hash router (#/login, #/check-in, ...). Hash links work on any static
// host, including Vercel, without extra rewrite rules.
export const ROUTES = {
  login: '/login',
  checkIn: '/check-in',
  blocked: '/blocked',
  verify: '/verify',
  geofence: '/admin/geofence',
  reports: '/admin/reports',
};

export function useRoute() {
  const read = () => window.location.hash.replace(/^#/, '') || ROUTES.login;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function go(path) {
  window.location.hash = path;
  window.scrollTo(0, 0);
}
