import { z } from 'zod';
import type { Route } from './+types/PhotoUpload';
import { notFound, requireAdmin } from '../lib/auth.server';
import { ADMIN_HEADERS } from '../lib/http';
import { addPhoto, replacePhoto } from '../lib/images';
import { createUploadSlot, deletePhotoFiles, PhotoError, processUpload } from '../lib/photos.server';
import { photoNameSchema } from '../lib/product-schema';
import { productStore } from '../lib/products.server';

export const loader = () => { throw notFound(); };

const bodySchema = z.discriminatedUnion('step', [
  // 1. Ask for a one-time upload address
  z.object({ step: z.literal('slot') }),
  // 2. After uploading there, turn the original into the product's photo
  z.object({ step: z.literal('process'), uploadPath: z.uuid(), replace: photoNameSchema.optional() }),
]);

/** The two steps of one photo upload, answered as plain JSON for the browser's upload queue. */
export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers: cookies } = await requireAdmin(request);

  // Resource routes skip the admin layout's headers, so add them here
  const reply = (body: object, status = 200) => {
    const headers = new Headers(cookies);
    for (const [key, value] of Object.entries(ADMIN_HEADERS)) headers.set(key, value);
    return Response.json(body, { status, headers });
  };

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return reply({ error: 'Bad request' }, 400);

  try {
    if (body.data.step === 'slot') return reply(await createUploadSlot(supabase));

    const store = productStore(supabase);
    const { uploadPath, replace } = body.data;
    const product = await store.get(params.id);
    if (!product) {
      await supabase.storage.from('photo-uploads').remove([uploadPath]);
      return reply({ error: 'This product was deleted.' }, 410);
    }
    if (replace && !product.images.some((img) => img.src === replace)) {
      await supabase.storage.from('photo-uploads').remove([uploadPath]);
      return reply({ error: 'That photo was already removed. Refresh the page.' }, 409);
    }

    const src = await processUpload(supabase, uploadPath, product.id);

    // Read again: resizing takes a few seconds, and the list may have changed meanwhile
    const latest = await store.get(product.id);
    const next = latest && (replace ? replacePhoto(latest, replace, src) : addPhoto(latest, src, latest.colors));
    if (!next) {
      await deletePhotoFiles(supabase, [src]);
      return reply({ error: 'The product changed while uploading. Refresh the page.' }, 409);
    }
    await store.setImages(product.id, next.images, next.mainImage);
    if (replace) await deletePhotoFiles(supabase, [replace]);
    return reply({ src });
  } catch (error) {
    if (error instanceof PhotoError) return reply({ error: error.message }, error.status);
    throw error;
  }
}
