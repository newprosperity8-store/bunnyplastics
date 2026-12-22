import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Route } from './+types/Reset';
import { Button } from '../../components/ui/Button';
import { createSupabaseClient } from '../../lib/supabase.client';
import { AuthCard } from '../components/AuthCard';
import { MfaStep } from '../components/MfaStep';
import { Field, inputClass, Notice } from '../components/ui';
import { notFound, readSession } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { adminUrl } from '../paths';

export const meta = () => adminMeta('Choose a new password');

/** Only reachable from the email link, which signs the admin in first. */
export async function loader({ request }: Route.LoaderArgs) {
  const { isAdmin } = await readSession(request);
  if (!isAdmin) throw notFound();
  return null;
}


const MIN_LENGTH = 12;

export default function Reset() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'checking' | 'code' | 'password'>('checking');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  // Once the two-step check is set up, changing the password needs the code as well
  useEffect(() => {
    createSupabaseClient().auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => {
      setStep(data?.nextLevel === 'aal2' && data.currentLevel !== 'aal2' ? 'code' : 'password');
    });
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password'));
    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== form.get('confirm')) return setError("The two passwords don't match.");

    setBusy(true);
    setError(undefined);
    const { error: updateError } = await createSupabaseClient().auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      return setError(updateError.code === 'same_password'
        ? 'Choose a password you have not used here before.'
        : updateError.code === 'weak_password' ? 'That password is too easy to guess. Try a longer one.' : 'Could not save the password. Please try again.');
    }
    // Without the two-step check yet, the dashboard sends the admin to set it up
    navigate(adminUrl(), { replace: true });
  }

  if (step === 'code') {
    return (
      <AuthCard title="Two-step check" subtitle="Enter your code before choosing a new password.">
        <MfaStep onDone={() => setStep('password')} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle={`At least ${MIN_LENGTH} characters. A short sentence is easy to remember.`}>
      <form onSubmit={save} className="flex flex-col gap-5">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="New password">
          {(props) => <input {...props} name="password" type="password" autoComplete="new-password" minLength={MIN_LENGTH} required className={inputClass} />}
        </Field>
        <Field label="Type it again">
          {(props) => <input {...props} name="confirm" type="password" autoComplete="new-password" minLength={MIN_LENGTH} required className={inputClass} />}
        </Field>
        <Button type="submit" disabled={busy || step === 'checking'} className="w-full">{busy ? 'Saving…' : 'Save password'}</Button>
      </form>
    </AuthCard>
  );
}
