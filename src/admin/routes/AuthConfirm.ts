import { redirect } from 'react-router';
import type { EmailOtpType } from '@supabase/supabase-js';
import type { Route } from './+types/AuthConfirm';
import { createSupabaseServer } from '../../lib/supabase.server';
import { adminUrl } from '../paths';

const LINK_TYPES: EmailOtpType[] = ['recovery', 'invite'];

/**
 * Where the password-reset and invite emails land. Swaps the one-time code for a session,
 * then opens the set-password screen. Bad or used links get the 404.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const { supabase, headers } = createSupabaseServer(request);

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type && LINK_TYPES.includes(type)
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : { error: true };

  if (error) {
    // An expired link: back to the forgot-password screen with a note, rather than a dead end
    return redirect(adminUrl('/forgot?expired=1'), { headers });
  }
  return redirect(adminUrl('/reset'), { headers });
}
