import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../components/ui/Button';
import { createSupabaseClient } from '../../lib/supabase.client';
import { AuthCard } from '../components/AuthCard';
import { Field, inputClass, Notice } from '../components/ui';
import { adminMeta } from '../lib/http';
import { adminUrl } from '../paths';

export const meta = () => adminMeta('Reset password');


export default function Forgot() {
  const [params] = useSearchParams();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    await createSupabaseClient().auth.resetPasswordForEmail(String(new FormData(event.currentTarget).get('email')).trim(), {
      redirectTo: `${window.location.origin}${adminUrl('/auth/confirm')}`,
    });
    setBusy(false);
    // The same answer whether or not the email has an account, so nobody can test addresses here
    setSent(true);
  }

  return (
    <AuthCard title="Reset password" subtitle="We'll email you a link to choose a new password.">
      {sent ? (
        <div className="flex flex-col gap-5">
          <Notice>If that email has an account, we sent a link. It works once, for 1 hour. Open it on this device.</Notice>
          <Button href={adminUrl('/login')} variant="secondary" className="w-full">Back to log in</Button>
        </div>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-5">
          {params.has('expired') && <Notice tone="error">That link has expired or was already used. Ask for a new one below.</Notice>}
          <Field label="Email">
            {(props) => <input {...props} name="email" type="email" autoComplete="username" required className={inputClass} />}
          </Field>
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Sending…' : 'Send reset link'}</Button>
          <Link to={adminUrl('/login')} className="text-center font-bold text-primary underline-offset-4 hover:underline">Back to log in</Link>
        </form>
      )}
    </AuthCard>
  );
}
