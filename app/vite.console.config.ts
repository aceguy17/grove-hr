import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds Grove Control (the customer admin console) as one offline HTML file.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist-console', rollupOptions: { input: 'console.html' }, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
})
