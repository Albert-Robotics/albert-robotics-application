import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/albert-robotics-application/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
