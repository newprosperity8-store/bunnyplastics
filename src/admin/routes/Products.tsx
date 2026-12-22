import { useMemo } from 'react';
import { data, Link, useFetcher, useSearchParams } from 'react-router';
import { Images, Pencil, Plus, Search } from 'lucide-react';
import { z } from 'zod';
import type { Route } from './+types/Products';
import { Button } from '../../components/ui/Button';
import { ProductPhoto } from '../../components/ProductPhoto';
import { createCatalog } from '../../lib/catalog';
import { cn } from '../../lib/utils';
import { EmptyState, inputClass, Notice, PageHeader, StatusBadge } from '../components/ui';
import { requireAdmin } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { productStore } from '../lib/products.server';
import type { AdminProduct } from '../lib/types';
import { adminProductUrl, adminUrl } from '../paths';

export const meta = () => adminMeta('Products');

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const store = productStore(supabase);
  const [products, categories] = await Promise.all([store.list(), store.categories()]);
  return data({ products, categories }, { headers });
}

const toggleSchema = z.object({ id: z.string().min(1), published: z.enum(['true', 'false']).transform((v) => v === 'true') });

/** One-tap hide and show from the list. */
export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const parsed = toggleSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) throw data('Bad request', { status: 400 });
  await productStore(supabase).setPublished(parsed.data.id, parsed.data.published);
  return data({ ok: true }, { headers });
}

type Status = 'all' | 'live' | 'hidden';

export default function Products({ loaderData: { products, categories } }: Route.ComponentProps) {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const status = (params.get('status') ?? 'all') as Status;
  const deleted = params.get('deleted');

  // The same search as the public site, so "upuan" and codes work here too
  const catalog = useMemo(() => createCatalog({ products, categories: categories.map((c) => ({ ...c, keywords: [] })) }), [products, categories]);
  const shown = useMemo(() => {
    const matches = query.trim() ? (catalog.searchProducts(query) as AdminProduct[]) : products;
    return matches.filter((p) => (!category || p.category === category)
      && (status === 'all' || p.published === (status === 'live')));
  }, [catalog, products, query, category, status]);

  const update = (key: string, value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('deleted');
    return next;
  }, { replace: true, preventScrollReset: true });

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products, ${products.filter((p) => p.published).length} live`}
        actions={<Button href={adminUrl('/products/new')}><Plus className="w-5 h-5 mr-2" aria-hidden />Add product</Button>}
      />

      {deleted && <div className="mb-6"><Notice>Deleted “{deleted}”, with its photos.</Notice></div>}

      <div className="grid gap-3 md:grid-cols-[1fr_220px_auto] mb-6">
        <label className="relative">
          <span className="sr-only">Search products</span>
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          <input type="search" value={query} onChange={(e) => update('q', e.target.value)} placeholder="Search name or code" className={cn(inputClass, 'pl-12')} />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => update('category', e.target.value)} className={inputClass}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Status" className="flex rounded-full bg-[#EBE7DF] p-1">
          {(['all', 'live', 'hidden'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => update('status', s === 'all' ? '' : s)}
              className={cn('flex-1 h-10 px-4 rounded-full font-bold capitalize', status === s ? 'bg-white shadow-sm' : 'text-slate-600')}
            >{s}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState>No products match. Try another word or clear the filters.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((product) => (
            <ProductRow key={product.id} product={product} categoryName={categoryName(product.category)} />
          ))}
        </ul>
      )}
    </>
  );
}

function ProductRow({ product, categoryName }: { product: AdminProduct; categoryName: string }) {
  const fetcher = useFetcher<typeof action>();
  // Shows the new state straight away, and falls back if the save fails
  const published = fetcher.formData ? fetcher.formData.get('published') === 'true' : product.published;

  return (
    <li className="bg-white rounded-3xl border border-slate-200 p-3 md:p-4 flex flex-wrap md:flex-nowrap items-center gap-3 md:gap-5">
      <Link to={adminProductUrl(product.id)} className="flex items-center gap-4 flex-1 min-w-0">
        <span className="w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-2xl bg-[#F5F5F5] flex items-center justify-center overflow-hidden">
          <ProductPhoto src={product.mainImage} alt="" compact className="w-full h-full object-contain mix-blend-multiply" />
        </span>
        <span className="min-w-0">
          <span className="block font-bold text-lg leading-snug">{product.name}</span>
          <span className="block text-sm text-slate-500">{product.code ? `Code ${product.code}` : 'No code'} · {categoryName}</span>
        </span>
      </Link>

      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
        <StatusBadge published={published} />
        <fetcher.Form method="post">
          <input type="hidden" name="id" value={product.id} />
          <input type="hidden" name="published" value={String(!published)} />
          <Button type="submit" variant="outline" size="sm" className="min-w-20">{published ? 'Hide' : 'Show'}</Button>
        </fetcher.Form>
        <Link to={adminProductUrl(product.id, '/photos')} aria-label={`Photos of ${product.name}`} className="inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-[#EBE7DF]">
          <Images className="w-5 h-5" aria-hidden />
        </Link>
        <Link to={adminProductUrl(product.id)} aria-label={`Edit ${product.name}`} className="inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-[#EBE7DF]">
          <Pencil className="w-5 h-5" aria-hidden />
        </Link>
      </div>
    </li>
  );
}
