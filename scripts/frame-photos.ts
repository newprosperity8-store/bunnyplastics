/**
 * One-time pass over every stored product photo: crops the empty border, centers the product on a
 * square canvas (src/admin/lib/photo-frame.ts) and turns grey studio backdrops white.
 * New admin uploads get the same framing automatically.
 *
 *   node --env-file=.env.local scripts/frame-photos.ts <folder>            prepare the photos in <folder>
 *   node --env-file=.env.local scripts/frame-photos.ts <folder> --upload   then replace the stored photos
 *
 * <folder>/before keeps the downloaded photos, so a bad result can be put back by hand.
 * After uploading, bump PHOTO_VERSION in src/lib/photos.ts so browsers stop using the old copies.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { framePhoto } from '../src/admin/lib/photo-frame.ts';

const BUCKET = 'product-images';
const WIDTHS = [400, 800, 1600];
const [folder] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const upload = process.argv.includes('--upload');
if (!folder) throw new Error('Pass a folder to work in');

const { VITE_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!VITE_SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('Add SUPABASE_SECRET_KEY to .env.local first');
const supabase = createClient(VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

/** The connection drops often, so every network step gets a few tries. */
async function retry<T>(work: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (attempt === 8) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

async function inBatches<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

/** Makes the light, colorless studio backdrop of a non-cut-out photo transparent; the product stays. */
async function dropBackdrop(photo: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(photo).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    const max = Math.max(r, g, b);
    const light = Math.min(1, Math.max(0, (max - 110) / 45));
    const grey = Math.min(1, Math.max(0, 1 - (max - Math.min(r, g, b) - 17) / 18));
    rgba.set([r, g, b, Math.round(255 * (1 - light * grey))], i * 4);
  }
  return sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

const products = await retry(async () => {
  const { data, error } = await supabase.from('products').select('images');
  if (error) throw error;
  return data as { images: { src: string }[] }[];
});
const names = [...new Set(products.flatMap((p) => p.images.map((img) => img.src)))];

await inBatches(names, 4, async (name) => {
  const before = join(folder, 'before', `${name}-1600.webp`);
  if (!existsSync(before)) {
    const photo = await retry(async () => {
      const { data, error } = await supabase.storage.from(BUCKET).download(`${name}-1600.webp`);
      if (error) throw error;
      return Buffer.from(await data.arrayBuffer());
    });
    await mkdir(dirname(before), { recursive: true });
    await writeFile(before, photo);
  }

  let photo = await readFile(before);
  if (!(await sharp(photo).metadata()).hasAlpha) photo = await dropBackdrop(photo);
  const framed = await (await framePhoto(photo)).png().toBuffer();

  for (const width of WIDTHS) {
    const file = join(folder, 'after', `${name}-${width}.webp`);
    await mkdir(dirname(file), { recursive: true });
    await sharp(framed).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(file);
    if (upload) {
      const body = await readFile(file);
      await retry(async () => {
        const { error } = await supabase.storage.from(BUCKET).upload(`${name}-${width}.webp`, body, {
          contentType: 'image/webp', cacheControl: '31536000', upsert: true,
        });
        if (error) throw error;
      });
    }
  }
});
console.log(`${names.length} photos framed in ${join(folder, 'after')}${upload ? ' and uploaded' : ''}`);
