import { data } from 'react-router';
import type { ProductImage } from '../../lib/catalog';
import type { SupabaseServer } from './auth.server';
import type { ProductInput } from './product-schema';
import { newProductId } from './slug';
import type { AdminCategory, AdminProduct } from './types';

const COLUMNS = 'id, name, category:category_id, code, bestsellerRank:bestseller_rank, intro, features, colors, sizes, images, mainImage:main_image, published, position, updatedAt:updated_at';

/** Logs the real problem on the server and shows the admin a plain message. */
function fail(action: string, error: unknown): never {
  console.error(`Admin could not ${action}:`, error);
  throw data(`Could not ${action}. Please try again.`, { status: 500 });
}

/** For a product link that no longer works. Not 404, which is kept for outsiders. */
export const missingProduct = () => data('This product was deleted, or the link is wrong.', { status: 410 });

const toRow = (input: ProductInput) => ({
  name: input.name,
  category_id: input.category,
  code: input.code,
  bestseller_rank: input.bestsellerRank,
  intro: input.intro,
  features: input.features,
  colors: input.colors,
  sizes: input.sizes,
  published: input.published,
});

/**
 * Every product read and write the admin makes. Runs as the signed-in admin,
 * so Supabase's access rules check each call again.
 */
export function productStore(supabase: SupabaseServer) {
  const products = () => supabase.from('products');

  return {
    async list(): Promise<AdminProduct[]> {
      const { data: rows, error } = await products().select(COLUMNS).order('position').order('name')
        .overrideTypes<AdminProduct[], { merge: false }>();
      if (error) fail('load the products', error);
      return rows;
    },

    async get(id: string): Promise<AdminProduct | null> {
      const { data: row, error } = await products().select(COLUMNS).eq('id', id).maybeSingle()
        .overrideTypes<AdminProduct, { merge: false }>();
      if (error) fail('load the product', error);
      return row;
    },

    async categories(): Promise<AdminCategory[]> {
      const { data: rows, error } = await supabase.from('categories').select('id, name').order('position');
      if (error) fail('load the categories', error);
      return rows;
    },

    /** Adds the product at the end of the list and returns its new id (page address). */
    async create(input: ProductInput): Promise<string> {
      const { data: existing, error: readError } = await products().select('id, position');
      if (readError) fail('add the product', readError);

      const id = newProductId(input.category, input.name, input.code, existing.map((p) => p.id));
      const position = Math.max(-1, ...existing.map((p) => p.position)) + 1;
      const { error } = await products().insert({ id, position, ...toRow(input) });
      if (error) fail('add the product', error);
      return id;
    },

    async update(id: string, input: ProductInput): Promise<string> {
      const { data: row, error } = await products().update(toRow(input)).eq('id', id).select('updated_at').single();
      if (error) fail('save the product', error);
      return row.updated_at;
    },

    async setPublished(id: string, published: boolean) {
      const { error } = await products().update({ published }).eq('id', id);
      if (error) fail(published ? 'show the product' : 'hide the product', error);
    },

    async setImages(id: string, images: ProductImage[], mainImage: string): Promise<string> {
      const { data: row, error } = await products().update({ images, main_image: mainImage }).eq('id', id)
        .select('updated_at').single();
      if (error) fail('save the photos', error);
      return row.updated_at;
    },

    async remove(id: string) {
      const { error } = await products().delete().eq('id', id);
      if (error) fail('delete the product', error);
    },
  };
}
