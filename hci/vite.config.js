import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The HCI prototype runs on its own port so it can run at the same time as the
// thesis client (5173) and server (5000).
export default defineConfig({
  plugins: [react()],
  server: { port: 5174 },
});
