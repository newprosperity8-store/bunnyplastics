import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { data, Link, redirect, useBlocker, useFetcher, useSearchParams } from 'react-router';
import { AlertTriangle, ChevronLeft, ExternalLink, Images, Trash2 } from 'lucide-react';
import { z } from 'zod';
import type { Route } from './+types/ProductEdit';
import { Button } from '../../components/ui/Button';
import { ColorsEditor } from '../components/ColorsEditor';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { draftCodes, toDraft, toValues, type ProductDraft } from '../components/product-draft';
import { SizesEditor } from '../components/SizesEditor';
import { Card, Field, inputClass, Notice, PageHeader } from '../components/ui';
import { requireAdmin } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { deletePhotoFiles } from '../lib/photos.server';
import { fieldErrors, productSchema } from '../lib/product-schema';
import { missingProduct, productStore } from '../lib/products.server';
import { adminProductUrl, adminUrl, liveProductUrl } from '../paths';

export const meta: Route.MetaFunction = ({ data: loaderData }) =>
  adminMeta(loaderData?.product ? `Edit ${loaderData.product.name}` : 'Add product');

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const store = productStore(supabase);
  const [categories, products] = await Promise.all([store.categories(), store.list()]);
  const product = params.id ? products.find((p) => p.id === params.id) ?? null : null;
  if (params.id && !product) throw missingProduct();

  // Codes of every other product, for the "already used" warning
  const otherCodes = products
    .filter((p) => p.id !== product?.id)
    .map((p) => ({ name: p.name, codes: [p.code, ...p.sizes.map((s) => s.code)].filter((c): c is string => !!c).map((c) => c.toUpperCase()) }));

  return data({ product, categories, otherCodes }, { headers });
}

const requestSchema = z.discriminatedUnion('intent', [
  z.object({ intent: z.literal('save'), product: z.unknown() }),
  z.object({ intent: z.literal('delete'), confirmName: z.string() }),
]);

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const store = productStore(supabase);
  const body = requestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) throw data('Bad request', { status: 400 });

  if (body.data.intent === 'delete') {
    const product = params.id ? await store.get(params.id) : null;
    if (!product) throw missingProduct();
    if (body.data.confirmName.trim() !== product.name) throw data('The name did not match.', { status: 400 });
    await store.remove(product.id);
    await deletePhotoFiles(supabase, product.images.map((img) => img.src));
    return redirect(adminUrl(`/products?deleted=${encodeURIComponent(product.name)}`), { headers });
  }

  const parsed = productSchema.safeParse(body.data.product);
  if (!parsed.success) return data({ errors: fieldErrors(parsed.error), updatedAt: null }, { status: 400, headers });

  const categories = await store.categories();
  if (!categories.some((c) => c.id === parsed.data.category)) {
    return data({ errors: { category: 'Choose a category' } as Record<string, string>, updatedAt: null }, { status: 400, headers });
  }

  if (!params.id) {
    const id = await store.create(parsed.data);
    return redirect(`${adminProductUrl(id)}?added=1`, { headers });
  }
  if (!(await store.get(params.id))) throw missingProduct();
  const updatedAt = await store.update(params.id, parsed.data);
  return data({ errors: {} as Record<string, string>, updatedAt }, { headers });
}

type SaveFetcher = ReturnType<typeof useFetcher<typeof action>>;

export default function ProductEdit({ loaderData }: Route.ComponentProps) {
  const { product } = loaderData;
  const save = useFetcher<typeof action>();
  // A fresh form after every save, so "unsaved changes" starts clean
  return <ProductForm key={product ? `${product.id}@${product.updatedAt}` : 'new'} save={save} {...loaderData} />;
}

const SECTION = 'text-xl font-bold mb-5';

function ProductForm({ product, categories, otherCodes, save }: Route.ComponentProps['loaderData'] & { save: SaveFetcher }) {
  const remove = useFetcher<typeof action>();
  const [params] = useSearchParams();
  const initial = useMemo(() => toDraft(product, categories[0]?.id ?? ''), [product, categories]);
  const [draft, setDraft] = useState<ProductDraft>(initial);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const saving = save.state !== 'idle';
  const errors = save.state === 'idle' && save.data?.errors && Object.keys(save.data.errors).length ? save.data.errors : clientErrors;
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  // Warn before leaving with unsaved changes, inside the panel and when closing the tab
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && remove.state === 'idle' && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('You have unsaved changes. Leave without saving?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const clashes = useMemo(() => {
    const mine = new Set(draftCodes(draft));
    return otherCodes.filter((o) => o.codes.some((c) => mine.has(c))).map((o) => o.name);
  }, [draft, otherCodes]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const values = toValues(draft);
    const parsed = productSchema.safeParse(values);
    if (!parsed.success) {
      setClientErrors(fieldErrors(parsed.error));
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setClientErrors({});
    save.submit({ intent: 'save', product: values }, { method: 'post', encType: 'application/json' });
  }

  const savedAt = product?.updatedAt;
  // Only for this product's latest save, not a save made on another product earlier
  const justSaved = save.state === 'idle' && !!savedAt && save.data?.updatedAt === savedAt;
  const justAdded = params.has('added') && !save.data;

  return (
    <form onSubmit={submit} noValidate className="pb-28">
      <Link to={adminUrl('/products')} className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-foreground mb-4">
        <ChevronLeft className="w-4 h-4" aria-hidden />All products
      </Link>
      <PageHeader
        title={product ? product.name : 'Add product'}
        subtitle={product ? <>Page address: /products/{product.id}</> : 'New products start hidden. Show them when they are ready.'}
        actions={product && (
          <>
            <Button href={adminProductUrl(product.id, '/photos')} variant="secondary"><Images className="w-5 h-5 mr-2" aria-hidden />Photos ({product.images.length})</Button>
            {product.published && (
              <a href={liveProductUrl(product.id, savedAt)} target="_blank" rel="noreferrer" className="inline-flex items-center h-11 px-6 rounded-full font-bold border-2 border-[#EBE7DF] hover:bg-[#FDFBF7]">
                <ExternalLink className="w-5 h-5 mr-2" aria-hidden />View on site
              </a>
            )}
          </>
        )}
      />

      <div className="flex flex-col gap-4 mb-6">
        {justAdded && product && (
          <Notice>Product added, hidden for now. Next, <Link to={adminProductUrl(product.id, '/photos')} className="underline">add its photos</Link>.</Notice>
        )}
        {justSaved && product && (
          <Notice>{product.published ? 'Saved. Live on the site within about a minute.' : 'Saved. It is hidden, so visitors do not see it.'}</Notice>
        )}
        {Object.keys(errors).length > 0 && <Notice tone="error">Please fix the fields marked in red.</Notice>}
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <h2 className={SECTION}>Basics</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Product name" error={errors.name} className="md:col-span-2">
              {(props) => <input {...props} value={draft.name} onChange={(e) => set('name', e.target.value)} className={inputClass} maxLength={120} />}
            </Field>
            <Field label="Category" error={errors.category}>
              {(props) => (
                <select {...props} value={draft.category} onChange={(e) => set('category', e.target.value)} className={inputClass}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              )}
            </Field>
            <Field label="Product Code" hint="Leave empty if it has none." error={errors.code}>
              {(props) => <input {...props} value={draft.code} onChange={(e) => set('code', e.target.value)} className={inputClass} maxLength={40} />}
            </Field>
            <Field label="Bestseller position" hint="1 shows first on the homepage. Leave empty if not a bestseller." error={errors.bestsellerRank}>
              {(props) => <input {...props} inputMode="numeric" value={draft.bestsellerRank} onChange={(e) => set('bestsellerRank', e.target.value.replace(/\D/g, ''))} className={inputClass} />}
            </Field>
          </div>
          {clashes.length > 0 && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 text-amber-800 px-4 py-3 font-semibold" role="status">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden />
              This code is also used by {clashes.join(', ')}. You can still save if that is correct.
            </p>
          )}
        </Card>

        <Card>
          <h2 className={SECTION}>Description</h2>
          <div className="flex flex-col gap-5">
            <Field label="Short intro" hint="One or two sentences buyers read first." error={errors.intro}>
              {(props) => <textarea {...props} rows={3} value={draft.intro} onChange={(e) => set('intro', e.target.value)} className={inputClass} maxLength={600} />}
            </Field>
            {draft.features.map((feature, i) => (
              <Field key={i} label={`Key feature ${i + 1}`} error={errors[`features.${i}`]}>
                {(props) => (
                  <input
                    {...props}
                    value={feature}
                    maxLength={200}
                    className={inputClass}
                    onChange={(e) => set('features', draft.features.map((f, j) => (j === i ? e.target.value : f)) as ProductDraft['features'])}
                  />
                )}
              </Field>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className={SECTION}>Sizes and dimensions</h2>
          <SizesEditor sizes={draft.sizes} errors={errors} onChange={(sizes) => set('sizes', sizes)} />
        </Card>

        <Card>
          <h2 className={SECTION}>Colours</h2>
          <ColorsEditor colors={draft.colors} error={errors.colors} onChange={(colors) => set('colors', colors)} />
        </Card>

        <Card>
          <h2 className={SECTION}>Visibility</h2>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.published} onChange={(e) => set('published', e.target.checked)} className="w-6 h-6 mt-0.5 accent-primary" />
            <span>
              <span className="block font-bold">Show on the website</span>
              <span className="block text-slate-600">Hidden products keep their details and photos, and can be shown again any time.</span>
            </span>
          </label>
        </Card>

        {product && (
          <Card className="border-red-200">
            <h2 className={SECTION}>Delete product</h2>
            <p className="text-slate-600 mb-4">Deleting removes the product and all its photos for good. To take it off the site for now, hide it instead.</p>
            <Button type="button" variant="outline" className="border-red-200 text-primary" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="w-5 h-5 mr-2" aria-hidden />Delete product
            </Button>
            <ConfirmDialog
              open={confirmDelete}
              title={`Delete ${product.name}?`}
              confirmLabel="Delete for good"
              typeToConfirm={product.name}
              busy={remove.state !== 'idle'}
              onCancel={() => setConfirmDelete(false)}
              onConfirm={() => remove.submit({ intent: 'delete', confirmName: product.name }, { method: 'post', encType: 'application/json' })}
            >
              This removes the product page and its {product.images.length} photo{product.images.length === 1 ? '' : 's'}. It cannot be undone.
            </ConfirmDialog>
          </Card>
        )}
      </div>

      <SaveBar dirty={dirty} saving={saving} isNew={!product} />
    </form>
  );
}

function SaveBar({ dirty, saving, isNew }: { dirty: boolean; saving: boolean; isNew: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-end gap-4">
        <p className="text-sm font-semibold text-slate-600 mr-auto" aria-live="polite">
          {saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved'}
        </p>
        <Button type="submit" disabled={saving || (!dirty && !isNew)}>{isNew ? 'Add product' : 'Save changes'}</Button>
      </div>
    </div>
  );
}
