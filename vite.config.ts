import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: '/CARVIA/',
  plugins: [react(), tailwind()],
  optimizeDeps: {
    include: [
      'react-dom/client',
      'react-router-dom',
      'react-hook-form',
      '@hookform/resolvers/zod',
      'zod',
      'leaflet',
      'react-leaflet',
      '@tanstack/react-query',
      'lucide-react',
      'zustand',
      'zustand/middleware',
    ],
  },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
})

