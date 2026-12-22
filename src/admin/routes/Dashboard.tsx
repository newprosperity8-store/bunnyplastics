import { data, Link } from 'react-router';
import { CheckCircle2, ChevronRight, Plus } from 'lucide-react';
import type { Route } from './+types/Dashboard';
import { Button } from '../../components/ui/Button';
import { Card, PageHeader, StatusBadge } from '../components/ui';
import { requireAdmin } from '../lib/auth.server';
import { catalogHealth } from '../lib/health';
import { adminMeta } from '../lib/http';
import { productStore } from '../lib/products.server';
import { adminProductUrl, adminUrl } from '../paths';

export const meta = () => adminMeta('Dashboard');

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const products = await productStore(supabase).list();
  return data(catalogHealth(products), { headers });
}

const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' });

export default function Dashboard({ loaderData: { counts, todos, recent } }: Route.ComponentProps) {
  const open = todos.filter((t) => t.products.length > 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="What visitors see, and what still needs work."
        actions={<Button href={adminUrl('/products/new')}><Plus className="w-5 h-5 mr-2" aria-hidden />Add product</Button>}
      />

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-8">
        {[
          { label: 'Live on the site', value: counts.live, accent: true },
          { label: 'Hidden', value: counts.hidden },
          { label: 'All products', value: counts.total },
          { label: 'Bestsellers', value: counts.bestsellers },
        ].map(({ label, value, accent }) => (
          <div key={label} className={`rounded-3xl p-5 md:p-6 ${accent ? 'bg-primary text-white' : 'bg-white border border-slate-200'}`}>
            <dt className={`text-sm font-bold ${accent ? 'text-white/85' : 'text-slate-600'}`}>{label}</dt>
            <dd className="font-logo text-5xl md:text-6xl leading-none mt-2">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <h2 className="text-2xl font-bold">To do</h2>
          {open.length === 0 && (
            <Card className="flex items-center gap-3 text-emerald-700 font-bold">
              <CheckCircle2 className="w-6 h-6" aria-hidden /> Every live product has a photo, dimensions, a code and a full description.
            </Card>
          )}
          {open.map((todo) => (
            <Card key={todo.key} className="p-0 md:p-0 overflow-hidden">
              <details open={todo.products.length <= 5}>
                <summary className="cursor-pointer list-none flex items-center gap-4 p-5 md:p-6 hover:bg-[#FDFBF7]">
                  <span className="font-logo text-3xl text-primary w-10 text-center">{todo.products.length}</span>
                  <span className="flex-1">
                    <span className="block font-bold text-lg">{todo.title}</span>
                    <span className="block text-sm text-slate-600">{todo.hint}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden />
                </summary>
                <ul className="border-t border-slate-100 divide-y divide-slate-100">
                  {todo.products.map((p) => (
                    <li key={p.id}>
                      <Link to={adminProductUrl(p.id)} className="flex items-center justify-between gap-3 px-5 md:px-6 py-3 hover:bg-[#FDFBF7]">
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-sm text-slate-500">{p.code ?? 'No code'}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </Card>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">Recently edited</h2>
          <Card className="p-0 md:p-0">
            <ul className="divide-y divide-slate-100">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link to={adminProductUrl(p.id)} className="flex flex-col gap-1 px-5 py-4 hover:bg-[#FDFBF7] rounded-3xl">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-bold">{p.name}</span>
                      <StatusBadge published={p.published} />
                    </span>
                    <span className="text-sm text-slate-500">{dateFormat.format(new Date(p.updatedAt))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
