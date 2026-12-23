import { data } from 'react-router';
import { assertSameOrigin } from '../../lib/same-origin.server';
import { createSupabaseServer } from '../../lib/supabase.server';

export type SupabaseServer = ReturnType<typeof createSupabaseServer>['supabase'];

export interface AdminSession {
  supabase: SupabaseServer;
  /** Refreshed sign-in cookies. Send them with the response. */
  headers: Headers;
  email: string;
}

/** Looks exactly like a missing page, so outsiders learn nothing about the panel. */
export const notFound = () => data(null, { status: 404 });

/** Who is signed in, checked against Supabase's signing keys (not just read from the cookie). */
export async function readSession(request: Request) {
  const { supabase, headers } = createSupabaseServer(request);
  const { data: result } = await supabase.auth.getClaims();
  const claims = result?.claims;
  return {
    supabase,
    headers,
    isAdmin: claims?.app_metadata?.role === 'admin',
    email: claims?.email ?? '',
  };
}

/**
 * Call at the top of every admin loader and action.
 * Outsiders and non-admins get a 404, so the panel stays invisible.
 */
export async function requireAdmin(request: Request): Promise<AdminSession> {
  const { supabase, headers, isAdmin, email } = await readSession(request);

  // The 404 comes first, so even a bad request tells an outsider nothing
  if (!isAdmin) throw notFound();
  assertSameOrigin(request);
  return { supabase, headers, email };
}
