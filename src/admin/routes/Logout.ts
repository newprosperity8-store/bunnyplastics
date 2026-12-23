import { redirect } from 'react-router';
import type { Route } from './+types/Logout';
import { assertSameOrigin } from '../../lib/same-origin.server';
import { notFound, readSession } from '../lib/auth.server';
import { adminUrl } from '../paths';

export const loader = () => { throw notFound(); };

/** Log out is a POST only, so a link on another site cannot sign the admin out. */
export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, isAdmin } = await readSession(request);
  if (!isAdmin) throw notFound();
  assertSameOrigin(request);
  await supabase.auth.signOut();
  return redirect(adminUrl('/login'), { headers });
}
