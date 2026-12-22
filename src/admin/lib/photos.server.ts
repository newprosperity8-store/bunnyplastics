import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PHOTO_WIDTHS } from '../../lib/photos';
import { framePhoto } from './photo-frame';
import type { SupabaseServer } from './auth.server';
import { photoFileNames } from './photo-names';

const UPLOADS = 'photo-uploads';
const PHOTOS = 'product-images';
/** About 50 megapixels: any real phone photo fits, a "decompression bomb" does not. */
const MAX_PIXELS = 50_000_000;

/** A photo problem with a message the admin can read. 400: they can fix it (wrong file type). */
export class PhotoError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** A one-time address the browser uploads the original photo to. The server picks the name. */
export async function createUploadSlot(supabase: SupabaseServer) {
  const path = randomUUID();
  const { data: slot, error } = await supabase.storage.from(UPLOADS).createSignedUploadUrl(path);
  if (error) {
    console.error('Admin could not create an upload slot:', error);
    throw new PhotoError('Could not start the upload. Please try again.', 500);
  }
  return { path: slot.path, token: slot.token };
}

/**
 * Turns an uploaded original into WebP at every photo width, stores them under the product,
 * and deletes the original. Returns the new photo's name.
 */
export async function processUpload(supabase: SupabaseServer, uploadPath: string, productId: string): Promise<string> {
  try {
    const { data: file, error } = await supabase.storage.from(UPLOADS).download(uploadPath);
    if (error) throw new PhotoError('The upload was not found. Please try again.');

    const original = Buffer.from(await file.arrayBuffer());
    const image = sharp(original, { limitInputPixels: MAX_PIXELS, failOn: 'error' });
    const { format } = await image.metadata().catch(() => {
      throw new PhotoError('This file is not a photo we can read. Please choose a JPEG or PNG.');
    });
    if (format === 'heif') {
      throw new PhotoError('iPhone HEIC photos are not supported. Choose JPEG, or on the iPhone set Camera › Formats › Most Compatible.');
    }
    if (format !== 'jpeg' && format !== 'png' && format !== 'webp') {
      throw new PhotoError('Please choose a JPEG, PNG or WebP photo.');
    }

    const name = `${productId}/p-${randomUUID().slice(0, 8)}`;
    const files = photoFileNames(name);
    // Upright, cropped and squared like every other photo; sharp drops location and camera data unless asked to keep it
    const framed = await framePhoto(original, { limitInputPixels: MAX_PIXELS, failOn: 'error' });

    await Promise.all(PHOTO_WIDTHS.map(async (width, i) => {
      const webp = await framed.clone().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      const { error: uploadError } = await supabase.storage.from(PHOTOS)
        .upload(files[i], webp, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
      if (uploadError) throw uploadError;
    }));
    return name;
  } catch (error) {
    if (error instanceof PhotoError) throw error;
    console.error('Admin could not process a photo:', error);
    throw new PhotoError('Could not save the photo. Please try again.', 500);
  } finally {
    await supabase.storage.from(UPLOADS).remove([uploadPath]);
  }
}

/** Removes every stored width of these photos. Missing files are ignored. */
export async function deletePhotoFiles(supabase: SupabaseServer, names: string[]) {
  if (names.length === 0) return;
  const { error } = await supabase.storage.from(PHOTOS).remove(names.flatMap(photoFileNames));
  if (error) console.error('Admin could not delete photo files:', error);
}
