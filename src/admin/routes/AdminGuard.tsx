import { data, Outlet } from 'react-router';
import type { Route } from './+types/AdminGuard';
import { AdminShell } from '../components/AdminShell';
import { requireAdmin } from '../lib/auth.server';

/** Every page inside the panel. Each child loader and action checks the admin again by itself. */
export async function loader({ request }: Route.LoaderArgs) {
  const { email, headers } = await requireAdmin(request);
  return data({ email }, { headers });
}

export default function AdminGuard({ loaderData }: Route.ComponentProps) {
  return (
    <AdminShell email={loaderData.email}>
      <Outlet />
    </AdminShell>
  );
}
