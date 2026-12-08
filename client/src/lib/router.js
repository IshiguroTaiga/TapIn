import { useEffect, useState } from 'react';

// Tiny path router (no extra dependency).
// "/"          -> student page
// "/admin/..." -> admin portal (not linked anywhere on the student page)

const listeners = new Set();

export function navigate(to, { replace = false } = {}) {
  if (to === window.location.pathname) return;
  if (replace) window.history.replaceState({}, '', to);
  else window.history.pushState({}, '', to);
  listeners.forEach((fn) => fn(to));
  window.scrollTo(0, 0);
}

export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname);
    listeners.add(onChange);
    window.addEventListener('popstate', onChange);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener('popstate', onChange);
    };
  }, []);
  return path;
}

// Admin sections <-> URL slugs
export const ADMIN_ROUTES = [
  { id: 'dashboard', slug: '' },
  { id: 'task-reviews', slug: 'reviews' },
  { id: 'events', slug: 'events' },
  { id: 'history', slug: 'records' },
  { id: 'penalties', slug: 'penalties' },
  { id: 'spoof-lab', slug: 'research' },
  { id: 'admins', slug: 'accounts' }
];

export function adminPathFor(id) {
  const r = ADMIN_ROUTES.find((x) => x.id === id);
  return r && r.slug ? `/admin/${r.slug}` : '/admin';
}

export function adminTabFromPath(path) {
  const slug = path.replace(/^\/admin\/?/, '').split('/')[0];
  const r = ADMIN_ROUTES.find((x) => x.slug === slug);
  return r ? r.id : 'dashboard';
}
