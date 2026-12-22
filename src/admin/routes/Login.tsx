import { useEffect, useState, type FormEvent } from 'react';
import { Link, redirect, useNavigate } from 'react-router';
import type { Route } from './+types/Login';
import { Button } from '../../components/ui/Button';
import { createSupabaseClient } from '../../lib/supabase.client';
import { AuthCard } from '../components/AuthCard';
import { MfaStep } from '../components/MfaStep';
import { Field, inputClass, Notice } from '../components/ui';
import { readSession } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { adminUrl } from '../paths';

export const meta = () => adminMeta('Log in');

export async function loader({ request }: Route.LoaderArgs) {
  const { isAdmin, hasSecondStep, headers } = await readSession(request);
  if (isAdmin && hasSecondStep) throw redirect(adminUrl(), { headers });
  return null;
}


const WRONG = 'Wrong email or password.';

/**
 * Signs in from the browser straight to Supabase, so its per-visitor rate limits apply
 * and the password never passes through our server.
 */
export default function Login() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'checking' | 'password' | 'code'>('checking');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  // Already past the password (e.g. a refresh during the code step): go straight to the code
  useEffect(() => {
    createSupabaseClient().auth.getSession().then(({ data }) => {
      setStep(data.session?.user.app_metadata.role === 'admin' ? 'code' : 'password');
    });
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);

    const supabase = createSupabaseClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    });
    setBusy(false);

    if (signInError) {
      return setError(signInError.status === 429 ? 'Too many tries. Please wait a few minutes and try again.' : WRONG);
    }
    if (data.user.app_metadata.role !== 'admin') {
      await supabase.auth.signOut({ scope: 'local' });
      return setError(WRONG);
    }
    setStep('code');
  }

  if (step === 'code') {
    return (
      <AuthCard title="Two-step check" subtitle="This keeps the panel safe even if someone learns the password.">
        <MfaStep onDone={() => navigate(adminUrl(), { replace: true })} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Bunny Admin" subtitle="Log in to manage products and photos.">
      <form onSubmit={signIn} className="flex flex-col gap-5">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Email">
          {(props) => <input {...props} name="email" type="email" autoComplete="username" required className={inputClass} />}
        </Field>
        <Field label="Password">
          {(props) => <input {...props} name="password" type="password" autoComplete="current-password" required className={inputClass} />}
        </Field>
        <Button type="submit" disabled={busy || step === 'checking'} className="w-full">{busy ? 'Logging in…' : 'Log in'}</Button>
        <Link to={adminUrl('/forgot')} className="text-center font-bold text-primary underline-offset-4 hover:underline">Forgot password?</Link>
      </form>
    </AuthCard>
  );
}
