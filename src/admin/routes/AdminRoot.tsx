import { isRouteErrorResponse, Outlet } from 'react-router';
import type { Route } from './+types/AdminRoot';
import { SiteChrome } from '../../layouts/RootLayout';
import { NotFoundMessage, notFoundMeta } from '../../pages/NotFound';
import { Button } from '../../components/ui/Button';
import { adminHeaders, adminMeta } from '../lib/http';
import { adminUrl } from '../paths';

/** Wraps every admin page: no caching, no search engines, no referrer. */
export const headers = adminHeaders;

const isNotFound = (error: unknown) => isRouteErrorResponse(error) && error.status === 404;

export const meta: Route.MetaFunction = ({ error }) =>
  isNotFound(error) ? notFoundMeta('Page') : adminMeta('Admin');

export default function AdminRoot() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Anyone who is not the admin sees the site's normal 404, so the panel stays invisible
  if (isNotFound(error)) {
    return <SiteChrome><NotFoundMessage what="Page" /></SiteChrome>;
  }

  if (import.meta.env.DEV) console.error(error);
  const message = isRouteErrorResponse(error) && typeof error.data === 'string' ? error.data : 'Something went wrong. Please try again.';
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center shadow-sm">
        <h1 className="text-3xl font-bold mb-3">Something went wrong</h1>
        <p className="text-slate-600 mb-6">{message}</p>
        <Button href={adminUrl()}>Back to dashboard</Button>
      </div>
    </main>
  );
}
