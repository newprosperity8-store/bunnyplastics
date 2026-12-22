import { useId, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

/** The site's form-field look, from the reseller form. */
export const inputClass =
  'w-full min-h-12 px-4 py-3 bg-[#F5F5F5] rounded-xl border border-transparent focus:bg-white focus:border-primary focus:ring-2 focus:ring-red-100 transition-all outline-none text-foreground placeholder:text-slate-400 aria-invalid:border-primary aria-invalid:bg-white';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('bg-white rounded-3xl border border-slate-200 p-5 md:p-8 shadow-sm', className)}>{children}</section>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  /** Renders the input, wired to the label, hint and error. */
  children: (props: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode;
}

export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? noteId : undefined })}
      {(error || hint) && (
        <p id={noteId} className={cn('text-sm', error ? 'text-primary font-semibold' : 'text-slate-500')}>{error ?? hint}</p>
      )}
    </div>
  );
}

export function StatusBadge({ published }: { published: boolean }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide',
      published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600',
    )}>
      <span className={cn('w-1.5 h-1.5 rounded-full', published ? 'bg-emerald-500' : 'bg-slate-400')} aria-hidden />
      {published ? 'Live' : 'Hidden'}
    </span>
  );
}

/** A message after an action. role="status" makes screen readers announce it. */
export function Notice({ tone = 'success', children }: { tone?: 'success' | 'error'; children: ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-2xl px-4 py-3 font-semibold',
        tone === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-primary',
      )}
    >
      <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-[#F5F5F5] px-4 py-8 text-center text-slate-600">{children}</p>;
}
