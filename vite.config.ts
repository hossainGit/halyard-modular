import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// three.js only loads with the home hero (PatchScene is lazy), so it splits into its own chunk on its own.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1000 },
})
