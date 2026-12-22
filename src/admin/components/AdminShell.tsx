import type { ReactNode } from 'react';
import { Form, Link, NavLink } from 'react-router';
import { ExternalLink, LayoutDashboard, LogOut, Package } from 'lucide-react';
import { cn } from '../../lib/utils';
import { adminUrl } from '../paths';

const NAV = [
  { to: adminUrl(), label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: adminUrl('/products'), label: 'Products', icon: Package, end: false },
];

const navClass = ({ isActive }: { isActive: boolean }) => cn(
  'inline-flex items-center gap-2 h-11 px-4 rounded-full font-bold whitespace-nowrap transition-colors',
  isActive ? 'bg-primary text-white' : 'text-foreground hover:bg-[#EBE7DF]',
);

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 h-18 flex items-center gap-4">
          <Link to={adminUrl()} className="flex items-center gap-3 shrink-0" aria-label="Bunny admin home">
            <img src="/images/brand/bunnylogo.webp" alt="" className="h-11 w-11 object-contain" />
            <span className="font-logo text-2xl tracking-wide hidden sm:inline">Bunny Admin</span>
          </Link>

          <nav aria-label="Admin" className="hidden md:flex items-center gap-1 ml-4">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={navClass}><Icon className="w-4 h-4" aria-hidden />{label}</NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 h-11 px-3 rounded-full font-bold hover:bg-[#EBE7DF]">
              <ExternalLink className="w-4 h-4" aria-hidden /><span className="hidden sm:inline">View site</span><span className="sr-only sm:hidden">View site</span>
            </a>
            <Form method="post" action={adminUrl('/logout')}>
              <button type="submit" title={`Log out ${email}`} className="inline-flex items-center gap-2 h-11 px-3 rounded-full font-bold hover:bg-[#EBE7DF]">
                <LogOut className="w-4 h-4" aria-hidden /><span className="hidden sm:inline">Log out</span><span className="sr-only sm:hidden">Log out</span>
              </button>
            </Form>
          </div>
        </div>

        {/* Phones: the same links in their own row */}
        <nav aria-label="Admin" className="md:hidden flex gap-2 overflow-x-auto px-4 pb-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={navClass}><Icon className="w-4 h-4" aria-hidden />{label}</NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">{children}</main>
    </div>
  );
}
