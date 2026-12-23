import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { offlineApp } from './pwa/build.mjs'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), offlineApp()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
})
