import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { inputClass } from './ui';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** When set, the admin must type this exactly before the button works. */
  typeToConfirm?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A native <dialog>: it keeps keyboard focus inside and closes with Escape. */
export function ConfirmDialog({ open, title, children, confirmLabel, typeToConfirm, busy, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const canConfirm = !busy && (!typeToConfirm || typed.trim() === typeToConfirm);

  return (
    <dialog
      ref={ref}
      onClose={() => { setTyped(''); onCancel(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 md:p-8 shadow-2xl backdrop:bg-black/50"
    >
      <h2 className="text-2xl font-bold mb-3">{title}</h2>
      <div className="text-slate-600 mb-6">{children}</div>
      {typeToConfirm && (
        <label className="flex flex-col gap-1.5 mb-6">
          <span className="text-sm font-bold">Type <span className="text-primary">{typeToConfirm}</span> to confirm</span>
          <input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      )}
      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>Cancel</Button>
        <Button type="button" disabled={!canConfirm} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</Button>
      </div>
    </dialog>
  );
}
