interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
}

/** The admin panel's secret base path, e.g. "/studio-abc123". Use only in admin code. */
declare const __ADMIN_PATH__: string;
