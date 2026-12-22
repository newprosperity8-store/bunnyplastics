import type { ReactNode } from 'react';

/** The centred card behind the login, two-step and password screens. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 max-w-md w-full shadow-sm">
        <img src="/images/brand/bunnylogo.webp" alt="Bunny" className="h-16 w-16 object-contain mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-center">{title}</h1>
        {subtitle && <p className="text-center text-slate-600 mt-2">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
