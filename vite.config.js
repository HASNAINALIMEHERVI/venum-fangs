import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { allowedHosts: ['terminal.local'] },
  build: {
    // Keep the heavy admin dashboard out of the shopper's first bundle.
    manualChunks: {
      admin: ['src/pages/Admin.jsx'],
      vendor: ['firebase/firestore', 'firebase/auth'],
    },
  },
})

