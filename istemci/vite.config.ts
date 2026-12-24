import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const proxy = {
  '/api': {
    target: loadEnv('development', '.', 'KAMPUS_').KAMPUS_API || 'http://127.0.0.1:8000',
    ws: true,
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
}

const headers = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
}

export default defineConfig({ plugins: [react()], server: { proxy, headers }, preview: { proxy, headers } })
