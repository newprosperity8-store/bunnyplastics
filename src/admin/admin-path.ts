/**
 * The admin panel's secret address, from ADMIN_PATH (Node only, at build time).
 * The repo is public, so the value lives only in .env.local and in Vercel's settings;
 * vite.config.ts copies it from .env.local into process.env.
 */
export function readAdminPath(): string {
  const value = process.env.ADMIN_PATH;

  if (!value) {
    if (process.env.VERCEL) throw new Error('Set ADMIN_PATH in the Vercel project settings.');
    return 'admin-local-only';
  }
  if (!/^[a-z0-9-]{12,64}$/.test(value) || value.startsWith('admin')) {
    throw new Error('ADMIN_PATH must be 12-64 lowercase letters, digits or dashes, and not start with "admin".');
  }
  return value;
}
