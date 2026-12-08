import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://moecode-c.github.io/FoodStock/
export default defineConfig({
  base: '/FoodStock/',
  plugins: [react()],
});
