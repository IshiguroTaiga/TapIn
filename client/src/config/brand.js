// Branding in one place. Change names/logo here and the whole app follows.
export const BRAND = {
  appName: 'TapIn',
  tagline: 'Event Attendance',
  university: 'Mariano Marcos State University',
  universityShort: 'MMSU',
  logo: '/mmsu-logo.png'
};

/**
 * Demo / research mode shows thesis-only tools on the student page
 * (quick researcher IDs, GPS-spoof simulator, manual Time In/Out override)
 * and the demo admin accounts on the admin login.
 *
 * On by default while developing (`npm run dev`).
 * For a deployed build, set VITE_DEMO_MODE=true to turn it on (e.g. for the thesis defense).
 * Leave it unset for UAT / real users.
 */
export const DEMO_MODE = import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true';
