import { createClient } from '@supabase/supabase-js';
import type { CatalogData, Category, Product } from './catalog';

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false },
});

const REUSE_MS = 10_000;
let recent: { at: number; data: Promise<CatalogData> } | undefined;

async function fetchCatalog(): Promise<CatalogData> {
  const [products, categories] = await Promise.all([
    supabase.from('products')
      .select('id, name, category:category_id, code, bestsellerRank:bestseller_rank, intro, features, colors, sizes, images, mainImage:main_image')
      .eq('published', true)
      .order('position')
      .order('name')
      .overrideTypes<Product[], { merge: false }>(),
    supabase.from('categories')
      .select('id, name, keywords')
      .order('position')
      .overrideTypes<Category[], { merge: false }>(),
  ]);
  if (products.error) throw products.error;
  if (categories.error) throw categories.error;
  return { products: products.data, categories: categories.data };
}

/** Every published product. Reused for a few seconds, so one page view asks the database once. */
export function loadCatalog(): Promise<CatalogData> {
  if (recent && Date.now() - recent.at < REUSE_MS) return recent.data;
  const data = fetchCatalog();
  recent = { at: Date.now(), data };
  data.catch(() => { recent = undefined; });
  return data;
}

/** When each published product last changed, for the sitemap. */
export async function loadLastChanges(): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('products').select('id, updated_at').eq('published', true);
  if (error) throw error;
  return new Map(data.map((row) => [row.id, row.updated_at]));
}
