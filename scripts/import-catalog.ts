/**
 * One-time move of src/data into Supabase: resizes the original photos, uploads them, fills the tables.
 *   node --env-file=.env.local scripts/import-catalog.ts            import (safe to run again)
 *   node scripts/import-catalog.ts --photos-only                    only prepare the photos locally
 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { promisify } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { ALL_CATEGORIES } from '../src/data/categories.ts';
import { PRODUCTS } from '../src/data/products.ts';

const BUCKET = 'product-images';
const WIDTHS = [400, 800, 1600];
/** Last commit that still had the full-size photos. */
const ORIGINALS = '492ead7^';
const CACHE = join(tmpdir(), 'bunny-photos');
const run = promisify(execFile);

/** Folder and name in the bucket; each photo is stored as `<key>-400.webp`, `-800` and `-1600`. */
const photoKey = (productId: string, src: string) =>
  `${productId}/${basename(src, extname(src)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

async function readOriginal(src: string): Promise<Buffer> {
  try {
    const { stdout } = await run('git', ['show', `${ORIGINALS}:public${src}`], { encoding: 'buffer', maxBuffer: 100e6 });
    return stdout;
  } catch {
    return readFile(`public${src}`);
  }
}

async function inBatches<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

const photos = PRODUCTS.flatMap((p) => p.images.map(({ src }) => ({ src, key: photoKey(p.id, src) })));
if (new Set(photos.map((p) => p.key)).size !== photos.length) throw new Error('Two photos share the same name');

await inBatches(photos, 4, async ({ src, key }) => {
  const files = WIDTHS.map((width) => ({ width, path: join(CACHE, `${key}-${width}.webp`) }));
  if (files.every((file) => existsSync(file.path))) return;
  const original = await readOriginal(src);
  await mkdir(join(CACHE, key, '..'), { recursive: true });
  for (const { width, path } of files) {
    await sharp(original).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path);
  }
});
console.log(`${photos.length} photos ready in ${CACHE}`);
if (process.argv.includes('--photos-only')) process.exit();

const { VITE_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!VITE_SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('Add SUPABASE_SECRET_KEY to .env.local first');
const supabase = createClient(VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

await inBatches(photos.flatMap(({ key }) => WIDTHS.map((width) => `${key}-${width}.webp`)), 6, async (name) => {
  const { error } = await supabase.storage.from(BUCKET).upload(name, await readFile(join(CACHE, name)), {
    contentType: 'image/webp', cacheControl: '31536000', upsert: true,
  });
  if (error) throw new Error(`${name}: ${error.message}`);
});
console.log(`${photos.length * WIDTHS.length} files uploaded`);

const categories = await supabase.from('categories')
  .upsert(ALL_CATEGORIES.map((category, position) => ({ ...category, position })));
if (categories.error) throw categories.error;

const products = await supabase.from('products').upsert(PRODUCTS.map((p, position) => ({
  id: p.id,
  category_id: p.category,
  name: p.name,
  code: p.code ?? null,
  published: p.published,
  bestseller_rank: p.bestsellerRank ?? null,
  position,
  intro: p.intro,
  features: p.features,
  colors: p.colors,
  sizes: p.sizes,
  images: p.images.map((image) => ({ ...image, src: photoKey(p.id, image.src) })),
  main_image: p.mainImage && photoKey(p.id, p.mainImage),
})));
if (products.error) throw products.error;
console.log(`${ALL_CATEGORIES.length} categories and ${PRODUCTS.length} products saved`);
