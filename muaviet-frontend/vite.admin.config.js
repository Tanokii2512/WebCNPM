import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

export default defineConfig({
  base: '/admin-app/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve(import.meta.dirname, '../muaviet-backend/public/admin-app'),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'admin.html'),
    },
  },
})