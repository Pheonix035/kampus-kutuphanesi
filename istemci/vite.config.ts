import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const proxy = {
  '/api': {
    target: loadEnv('development', '.', 'KAMPUS_').KAMPUS_API || 'http://127.0.0.1:8000',
    ws: true,
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
}

export default defineConfig({ plugins: [react()], server: { proxy }, preview: { proxy } })
