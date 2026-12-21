import type { Config } from '@react-router/dev/config'
import { vercelPreset } from '@vercel/react-router/vite'

export default {
  appDirectory: 'src',
  // The preset changes the output layout, so it is only used on Vercel itself
  presets: process.env.VERCEL ? [vercelPreset()] : [],
} satisfies Config
