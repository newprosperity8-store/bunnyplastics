import { useRef, useState, type ChangeEvent, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { data, Link, useFetcher, useRevalidator } from 'react-router';
import { ArrowLeft, ArrowRight, ChevronLeft, RefreshCw, Save, Star, Trash2, Upload } from 'lucide-react';
import { z } from 'zod';
import type { Route } from './+types/ProductPhotos';
import { Button } from '../../components/ui/Button';
import type { ProductImage } from '../../lib/catalog';
import { photoUrl } from '../../lib/photos';
import { createSupabaseClient } from '../../lib/supabase.client';
import { cn } from '../../lib/utils';
import { ColorSwatch } from '../components/ColorsEditor';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Card, EmptyState, Notice, PageHeader } from '../components/ui';
import { requireAdmin } from '../lib/auth.server';
import { adminMeta } from '../lib/http';
import { isValidArrangement, removePhoto, type PhotoSet } from '../lib/images';
import { deletePhotoFiles } from '../lib/photos.server';
import { imageSchema, photoNameSchema } from '../lib/product-schema';
import { missingProduct, productStore } from '../lib/products.server';
import type { AdminProduct } from '../lib/types';
import { adminProductUrl, adminUrl, liveProductUrl } from '../paths';

export const meta: Route.MetaFunction = ({ data: loaderData }) => adminMeta(`Photos: ${loaderData?.product.name ?? ''}`);

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const product = await productStore(supabase).get(params.id);
  if (!product) throw missingProduct();
  return data({ product }, { headers });
}

const bodySchema = z.discriminatedUnion('intent', [
  z.object({ intent: z.literal('arrange'), images: z.array(imageSchema).max(100), mainImage: z.string() }),
  z.object({ intent: z.literal('delete'), src: photoNameSchema }),
]);

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireAdmin(request);
  const store = productStore(supabase);
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) throw data('Bad request', { status: 400 });
  const product = await store.get(params.id);
  if (!product) throw missingProduct();

  if (body.data.intent === 'delete') {
    const next = removePhoto(product, body.data.src);
    if (!next) throw data('That photo was already removed. Refresh the page.', { status: 409 });
    const updatedAt = await store.setImages(product.id, next.images, next.mainImage);
    await deletePhotoFiles(supabase, [body.data.src]);
    return data({ updatedAt, deleted: true }, { headers });
  }

  const sent = { images: body.data.images, mainImage: body.data.mainImage };
  if (!isValidArrangement(product.images, sent)) throw data('The photos changed in another tab. Refresh the page.', { status: 409 });

  // Tags may only name this product's colours and sizes (or keep the tags a photo already had)
  const sizeLabels = new Set(product.sizes.map((s) => s.label).filter(Boolean));
  const images = sent.images.map((img): ProductImage => {
    const before = product.images.find((b) => b.src === img.src)!;
    const colors = img.colors.filter((c) => product.colors.includes(c) || before.colors.includes(c));
    const size = img.size && (sizeLabels.has(img.size) || img.size === before.size) ? img.size : undefined;
    return size ? { src: img.src, colors, size } : { src: img.src, colors };
  });
  const updatedAt = await store.setImages(product.id, images, sent.mainImage);
  return data({ updatedAt, deleted: false }, { headers });
}

export default function ProductPhotos({ loaderData: { product } }: Route.ComponentProps) {
  // Kept here, so the upload list survives the fresh arrangement below
  const queue = useState<QueueItem[]>([]);
  // A fresh arrangement whenever the saved photos change
  return <PhotoManager key={product.updatedAt} product={product} queueState={queue} />;
}

type QueueItem = { name: string; status: 'waiting' | 'uploading' | 'resizing' | 'done' | 'error'; message?: string };

const MAX_BYTES = 20 * 1024 * 1024;
const STATUS_TEXT: Record<QueueItem['status'], string> = {
  waiting: 'Waiting', uploading: 'Uploading…', resizing: 'Resizing…', done: 'Done', error: 'Failed',
};

/** Checks the file in the browser first, so obvious problems show before any upload. */
function fileProblem(file: File): string | undefined {
  if (/\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type)) {
    return 'iPhone HEIC photos are not supported. Choose JPEG, or on the iPhone set Camera › Formats › Most Compatible.';
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Please choose a JPEG, PNG or WebP photo.';
  if (file.size > MAX_BYTES) return 'This photo is over 20 MB. Choose a smaller one.';
}

interface PhotoManagerProps {
  product: AdminProduct;
  queueState: [QueueItem[], Dispatch<SetStateAction<QueueItem[]>>];
}

function PhotoManager({ product, queueState: [queue, setQueue] }: PhotoManagerProps) {
  const arrange = useFetcher<typeof action>();
  const revalidator = useRevalidator();
  const initial: PhotoSet = { images: product.images, mainImage: product.mainImage };
  const [set, setSet] = useState<PhotoSet>(initial);
  const [toDelete, setToDelete] = useState<string>();
  const addInput = useRef<HTMLInputElement>(null);

  const dirty = JSON.stringify(set) !== JSON.stringify(initial);
  const uploading = queue.some((q) => q.status === 'waiting' || q.status === 'uploading' || q.status === 'resizing');
  const busy = uploading || arrange.state !== 'idle';
  const sizeLabels = product.sizes.map((s) => s.label).filter((l): l is string => !!l);

  const updateImage = (src: string, patch: Partial<ProductImage>) =>
    setSet((s) => ({ ...s, images: s.images.map((img) => (img.src === src ? { ...img, ...patch } : img)) }));
  const move = (index: number, by: -1 | 1) => setSet((s) => {
    const images = [...s.images];
    [images[index], images[index + by]] = [images[index + by], images[index]];
    return { ...s, images };
  });

  async function post(body: object) {
    const response = await fetch(adminProductUrl(product.id, '/photos/upload'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await response.json().catch(() => ({ error: 'Something went wrong. Please try again.' }));
    if (!response.ok) throw new Error(json.error ?? 'Something went wrong. Please try again.');
    return json;
  }

  /** One photo at a time, so each upload sees the list the last one saved. */
  async function upload(files: File[], replace?: string) {
    if (files.length === 0) return;
    setQueue(files.map((f) => ({ name: f.name, status: 'waiting' })));
    const setStatus = (i: number, status: QueueItem['status'], message?: string) =>
      setQueue((q) => q.map((item, j) => (j === i ? { ...item, status, message } : item)));
    const storage = createSupabaseClient().storage.from('photo-uploads');

    for (const [i, file] of files.entries()) {
      const problem = fileProblem(file);
      if (problem) { setStatus(i, 'error', problem); continue; }
      try {
        setStatus(i, 'uploading');
        const slot: { path: string; token: string } = await post({ step: 'slot' });
        const { error } = await storage.uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type });
        if (error) throw new Error('The upload did not finish. Check the connection and try again.');
        setStatus(i, 'resizing');
        await post({ step: 'process', uploadPath: slot.path, replace });
        setStatus(i, 'done');
      } catch (error) {
        setStatus(i, 'error', error instanceof Error ? error.message : 'Something went wrong.');
      }
    }
    revalidator.revalidate();
  }

  const pick = (replace?: string) => (event: ChangeEvent<HTMLInputElement>) => {
    upload(Array.from(event.target.files ?? []), replace);
    event.target.value = '';
  };

  const failed = queue.filter((q) => q.status === 'error');
  const lockReason = dirty ? 'Save or undo your changes first.' : undefined;

  return (
    <div className="pb-28">
      <Link to={adminProductUrl(product.id)} className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-foreground mb-4">
        <ChevronLeft className="w-4 h-4" aria-hidden />{product.name}
      </Link>
      <PageHeader
        title="Photos"
        subtitle={<>{product.name}{product.code ? ` · Code ${product.code}` : ''}. The starred photo shows first everywhere.</>}
        actions={
          <>
            <input ref={addInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick()} />
            <Button type="button" disabled={busy || dirty} title={lockReason} onClick={() => addInput.current?.click()}>
              <Upload className="w-5 h-5 mr-2" aria-hidden />Add photos
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-4 mb-6">
        {queue.length > 0 && (
          <Card className="p-4 md:p-5">
            <h2 className="font-bold mb-3">{uploading ? 'Uploading photos…' : 'Upload finished'}</h2>
            <ul className="flex flex-col gap-2" aria-live="polite">
              {queue.map((q, i) => (
                <li key={i} className="flex flex-col gap-1">
                  <span className="flex justify-between gap-3 text-sm font-semibold">
                    <span className="truncate">{q.name}</span>
                    <span className={q.status === 'error' ? 'text-primary' : 'text-slate-600'}>{STATUS_TEXT[q.status]}</span>
                  </span>
                  <span className="h-2 rounded-full bg-[#F5F5F5] overflow-hidden" aria-hidden>
                    <span className={cn('block h-full rounded-full transition-all duration-500',
                      q.status === 'error' ? 'bg-primary w-full' : 'bg-emerald-500',
                      { waiting: 'w-0', uploading: 'w-1/3', resizing: 'w-2/3', done: 'w-full', error: '' }[q.status])} />
                  </span>
                  {q.message && <span className="text-sm text-primary">{q.message}</span>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {!uploading && queue.length > 0 && failed.length === 0 && (
          <Notice>{product.published ? 'Photos saved. Live on the site within about a minute.' : 'Photos saved.'}</Notice>
        )}
        {arrange.state === 'idle' && arrange.data?.updatedAt === product.updatedAt && (
          <Notice>
            {arrange.data.deleted ? 'Photo deleted.' : 'Saved.'}{' '}
            {product.published && <a href={liveProductUrl(product.id, product.updatedAt)} target="_blank" rel="noreferrer" className="underline">View on site</a>}
          </Notice>
        )}
        {product.colors.length > 1 && set.images.some((img) => img.colors.length === 0) && (
          <p className="text-slate-600">Tap the colours under each photo, so buyers see the right photo when they pick a colour.</p>
        )}
      </div>

      {set.images.length === 0 ? (
        <EmptyState>
          No photos yet. Visitors see “Photo coming soon”.{' '}
          <button type="button" className="font-bold text-primary underline" onClick={() => addInput.current?.click()}>Add the first photo</button>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {set.images.map((img, i) => {
            const isMain = set.mainImage === img.src;
            return (
              <li key={img.src} className={cn('bg-white rounded-3xl border p-3 flex flex-col gap-3', isMain ? 'border-primary ring-2 ring-red-100' : 'border-slate-200')}>
                <div className="relative aspect-square rounded-2xl bg-[#F5F5F5] overflow-hidden flex items-center justify-center">
                  <img src={photoUrl(img.src, 400)} alt={`Photo ${i + 1} of ${product.name}`} className="w-full h-full object-contain mix-blend-multiply" loading="lazy" />
                  {isMain && <span className="absolute top-2 left-2 rounded-full bg-primary text-white text-xs font-bold px-3 py-1">Main photo</span>}
                </div>

                <div className="flex items-center gap-1">
                  <IconButton label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft className="w-5 h-5" /></IconButton>
                  <IconButton label="Move later" disabled={i === set.images.length - 1} onClick={() => move(i, 1)}><ArrowRight className="w-5 h-5" /></IconButton>
                  <IconButton label={isMain ? 'Main photo' : 'Make main photo'} pressed={isMain} onClick={() => setSet((s) => ({ ...s, mainImage: img.src }))}>
                    <Star className={cn('w-5 h-5', isMain && 'fill-primary text-primary')} />
                  </IconButton>
                  <span className="ml-auto" />
                  <label className={cn('inline-flex items-center justify-center w-11 h-11 rounded-full', busy || dirty ? 'opacity-40' : 'cursor-pointer hover:bg-[#EBE7DF]')} title={lockReason ?? 'Replace this photo'}>
                    <RefreshCw className="w-5 h-5" aria-hidden />
                    <span className="sr-only">Replace this photo</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy || dirty} onChange={pick(img.src)} />
                  </label>
                  <IconButton label="Delete photo" disabled={busy || dirty} onClick={() => setToDelete(img.src)}><Trash2 className="w-5 h-5" /></IconButton>
                </div>

                {product.colors.length > 0 && (
                  <fieldset>
                    <legend className="text-sm font-bold mb-2">Colours in this photo</legend>
                    <div className="flex flex-wrap gap-1.5">
                      {product.colors.map((color) => {
                        const on = img.colors.includes(color);
                        return (
                          <button
                            key={color}
                            type="button"
                            aria-pressed={on}
                            onClick={() => updateImage(img.src, { colors: on ? img.colors.filter((c) => c !== color) : [...img.colors, color] })}
                            className={cn('inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-sm font-semibold border-2 transition-colors',
                              on ? 'border-foreground bg-foreground text-white' : 'border-[#EBE7DF] hover:bg-[#FDFBF7]')}
                          >
                            <ColorSwatch color={color} />{color}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                {sizeLabels.length > 0 && (
                  <label className="flex items-center justify-between gap-3 text-sm font-bold">
                    Size shown
                    <select
                      value={img.size ?? ''}
                      onChange={(e) => updateImage(img.src, { size: e.target.value || undefined })}
                      className="h-10 rounded-xl bg-[#F5F5F5] px-3 font-semibold"
                    >
                      <option value="">Any size</option>
                      {sizeLabels.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== undefined}
        title="Delete this photo?"
        confirmLabel="Delete photo"
        busy={arrange.state !== 'idle'}
        onCancel={() => setToDelete(undefined)}
        onConfirm={() => {
          arrange.submit({ intent: 'delete', src: toDelete! }, { method: 'post', encType: 'application/json' });
          setToDelete(undefined);
        }}
      >
        The photo is removed from the site and from storage. This cannot be undone.
      </ConfirmDialog>

      {(dirty || arrange.state !== 'idle') && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-end gap-3">
            <p className="text-sm font-semibold text-slate-600 mr-auto" aria-live="polite">{arrange.state !== 'idle' ? 'Saving…' : 'Unsaved changes'}</p>
            <Button type="button" variant="secondary" disabled={arrange.state !== 'idle'} onClick={() => setSet(initial)}>Undo</Button>
            <Button
              type="button"
              disabled={arrange.state !== 'idle'}
              onClick={() => arrange.submit({
                intent: 'arrange',
                mainImage: set.mainImage,
                // JSON has no "undefined", so photos without a size leave the field out
                images: set.images.map(({ src, colors, size }): Record<string, string | string[]> => (size ? { src, colors, size } : { src, colors })),
              }, { method: 'post', encType: 'application/json' })}
            >
              <Save className="w-5 h-5 mr-2" aria-hidden />Save photos
            </Button>
          </div>
        </div>
      )}

      <p className="mt-8 text-sm text-slate-500">
        Photos are resized for phones and computers automatically. <Link to={adminUrl('/products')} className="underline">Back to all products</Link>
      </p>
    </div>
  );
}

function IconButton({ label, pressed, disabled, onClick, children }: { label: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-[#EBE7DF] disabled:opacity-30 disabled:pointer-events-none"
    >
      {children}
    </button>
  );
}
