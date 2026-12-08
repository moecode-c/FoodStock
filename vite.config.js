import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://moecode-c.github.io/FoodStock/
export default defineConfig({
  base: '/FoodStock/',
  plugins: [react()],
  // The JSON seed (~200 KB of orders, products and users) is bundled on purpose:
  // there is no backend, so the app needs it on first load.
  build: { chunkSizeWarningLimit: 800 },
});
