import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { readAdminPath } from './src/admin/admin-path'

// .env.local's ADMIN_PATH, for src/routes.ts too (on Vercel it is already set)
process.env.ADMIN_PATH ??= loadEnv('', process.cwd(), '').ADMIN_PATH

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    !process.env.VITEST && reactRouter(),
  ],
  define: {
    // Inlined only into the admin code that uses it, so public pages never contain it
    __ADMIN_PATH__: JSON.stringify(`/${readAdminPath()}`),
  },
})
