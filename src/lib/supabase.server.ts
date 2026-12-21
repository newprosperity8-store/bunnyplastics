import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';

/**
 * A client for one request, signed in as whoever sent it.
 * Return `headers` with the response, or refreshed sessions are lost.
 */
export function createSupabaseServer(request: Request) {
  const headers = new Headers();

  const supabase = createServerClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => parseCookieHeader(request.headers.get('Cookie') ?? ''),
        setAll(cookies, cacheHeaders) {
          for (const { name, value, options } of cookies) {
            headers.append('Set-Cookie', serializeCookieHeader(name, value, options));
          }
          for (const [key, value] of Object.entries(cacheHeaders)) headers.set(key, value);
        },
      },
    },
  );

  return { supabase, headers };
}
