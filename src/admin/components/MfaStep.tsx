import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { createSupabaseClient } from '../../lib/supabase.client';
import { Field, inputClass, Notice } from './ui';

type State =
  | { step: 'loading' }
  | { step: 'enroll'; factorId: string; qrCode: string; secret: string }
  | { step: 'verify'; factorId: string }
  | { step: 'failed' };

/**
 * The second step of signing in: a 6-digit code from an authenticator app.
 * The first time, it shows a QR code to add the account to the app.
 */
export function MfaStep({ onDone }: { onDone: () => void }) {
  const [state, setState] = useState<State>({ step: 'loading' });
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Enrolling twice would leave a stray factor, so run once even in React's development double-run
    if (started.current) return;
    started.current = true;

    (async () => {
      const { mfa } = createSupabaseClient().auth;
      const { data: factors, error: listError } = await mfa.listFactors();
      if (listError) return setState({ step: 'failed' });

      const verified = factors.totp[0];
      if (verified) return setState({ step: 'verify', factorId: verified.id });

      // An earlier, unfinished setup: remove it and start fresh
      for (const factor of factors.all.filter((f) => f.status === 'unverified')) {
        await mfa.unenroll({ factorId: factor.id });
      }
      const { data: enrolled, error: enrollError } = await mfa.enroll({ factorType: 'totp', friendlyName: 'Bunny admin' });
      if (enrollError) return setState({ step: 'failed' });
      setState({ step: 'enroll', factorId: enrolled.id, qrCode: enrolled.totp.qr_code, secret: enrolled.totp.secret });
    })();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state.step !== 'enroll' && state.step !== 'verify') return;
    setBusy(true);
    setError(undefined);
    const { error: verifyError } = await createSupabaseClient().auth.mfa.challengeAndVerify({ factorId: state.factorId, code: code.trim() });
    setBusy(false);
    if (verifyError) {
      setError(verifyError.status === 429
        ? 'Too many tries. Please wait a few minutes.'
        : "That code didn't work. Use the newest code in the app.");
      setCode('');
      return;
    }
    onDone();
  }

  if (state.step === 'loading') return <p className="text-center text-slate-600" role="status">Loading…</p>;
  if (state.step === 'failed') return <Notice tone="error">Could not start the second step. Refresh the page to try again.</Notice>;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {state.step === 'enroll' ? (
        <div className="flex flex-col gap-4 text-slate-700">
          <p><strong>One-time setup.</strong> Install an authenticator app such as Google Authenticator on your phone, tap <strong>+</strong>, and scan this code.</p>
          <img src={state.qrCode} alt="QR code for the authenticator app" className="w-48 h-48 mx-auto rounded-2xl border border-slate-200 p-2 bg-white" />
          <details className="text-sm">
            <summary className="cursor-pointer font-bold">Can't scan? Enter this key instead</summary>
            <code className="block mt-2 break-all rounded-xl bg-[#F5F5F5] p-3 font-mono select-all">{state.secret}</code>
          </details>
          <p>Then type the 6-digit code the app shows.</p>
        </div>
      ) : (
        <p className="text-slate-700 text-center">Open your authenticator app and type the 6-digit code for Bunny admin.</p>
      )}

      <Field label="6-digit code" error={error}>
        {(props) => (
          <input
            {...props}
            className={`${inputClass} text-center text-2xl tracking-[0.5em] font-bold`}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        )}
      </Field>
      <Button type="submit" disabled={busy || code.length !== 6} className="w-full">{busy ? 'Checking…' : 'Continue'}</Button>
    </form>
  );
}
