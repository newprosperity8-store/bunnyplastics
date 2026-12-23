import { data, Form, redirect, useNavigation } from 'react-router';
import type { Route } from './+types/Login';
import { Button } from '../../components/ui/Button';
import { createSupabaseServer } from '../../lib/supabase.server';
import { AuthCard } from '../components/AuthCard';
import { Field, inputClass, Notice } from '../components/ui';
import { assertSameOrigin } from '../../lib/same-origin.server';
import { readSession } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { adminUrl } from '../paths';

export const meta = () => adminMeta('Log in');

export async function loader({ request }: Route.LoaderArgs) {
  const { isAdmin, headers } = await readSession(request);
  if (isAdmin) throw redirect(adminUrl(), { headers });
  return null;
}

const WRONG = 'Wrong email or password.';

/** Signs in on the server, which sets the session cookies the admin pages read. */
export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const { supabase, headers } = createSupabaseServer(request);

  const { data: result, error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? '').trim(),
    password: String(form.get('password') ?? ''),
  });

  if (error) {
    const message = error.status === 429 ? 'Too many tries. Please wait a few minutes and try again.' : WRONG;
    return data({ error: message }, { status: 400, headers });
  }
  // Same message for an account without the admin role, so nobody learns which emails exist
  if (result.user.app_metadata.role !== 'admin') {
    await supabase.auth.signOut({ scope: 'local' });
    return data({ error: WRONG }, { status: 400, headers });
  }
  return redirect(adminUrl(), { headers });
}

export default function Login({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== 'idle';

  return (
    <AuthCard title="Bunny Admin" subtitle="Log in to manage products and photos.">
      <Form method="post" className="flex flex-col gap-5">
        {actionData?.error && <Notice tone="error">{actionData.error}</Notice>}
        <Field label="Email">
          {(props) => <input {...props} name="email" type="email" autoComplete="username" required className={inputClass} />}
        </Field>
        <Field label="Password">
          {(props) => <input {...props} name="password" type="password" autoComplete="current-password" required className={inputClass} />}
        </Field>
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Logging in…' : 'Log in'}</Button>
      </Form>
    </AuthCard>
  );
}
