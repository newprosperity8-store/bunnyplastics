import { describe, expect, it } from 'vitest';
import { toDraft, toValues, emptySize } from '../components/product-draft';
import { catalogHealth } from './health';
import { addPhoto, isValidArrangement, removePhoto, replacePhoto } from './images';
import { photoFileNames } from './photo-names';
import { photoNameSchema, productSchema, type ProductFormValues } from './product-schema';
import { newProductId, slugify } from './slug';
import type { AdminProduct } from './types';

const product = (fields: Partial<AdminProduct> & Pick<AdminProduct, 'id' | 'name'>): AdminProduct => ({
  category: 'chairs', code: '101', bestsellerRank: null, intro: 'A chair.', features: ['a', 'b', 'c'],
  colors: ['Red'], sizes: [{ length: 1, width: 1, height: 1 }], mainImage: 'x/main', images: [{ src: 'x/main', colors: ['Red'] }],
  published: true, position: 0, updatedAt: '2026-12-22T00:00:00Z', ...fields,
});

const values = (fields: Partial<ProductFormValues> = {}): ProductFormValues => ({
  name: 'Dimple Chair', category: 'chairs', code: '101', bestsellerRank: null, intro: '', features: ['', '', ''],
  colors: [], sizes: [], published: false, ...fields,
});

describe('productSchema', () => {
  it('trims text and turns an empty code into none', () => {
    const parsed = productSchema.parse(values({ name: '  Dimple Chair ', code: ' ', features: ['Strong', '', ''] }));
    expect(parsed.name).toBe('Dimple Chair');
    expect(parsed.code).toBeNull();
    expect(parsed.features).toEqual(['Strong']);
  });

  it('accepts box and round sizes', () => {
    const parsed = productSchema.parse(values({ sizes: [{ length: 13, width: 15, height: 30.5 }, { diameter: 37, height: 28, label: '' }] }));
    expect(parsed.sizes).toEqual([{ length: 13, width: 15, height: 30.5 }, { diameter: 37, height: 28 }]);
  });

  it('rejects a size with neither length and width nor diameter', () => {
    const result = productSchema.safeParse(values({ sizes: [{ length: 13, height: 30 }] }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['sizes', 0, 'length']);
  });

  it('rejects missing heights, negative numbers and repeated colours', () => {
    expect(productSchema.safeParse(values({ sizes: [{ length: 1, width: 1, height: undefined as unknown as number }] })).success).toBe(false);
    expect(productSchema.safeParse(values({ sizes: [{ length: -1, width: 1, height: 1 }] })).success).toBe(false);
    expect(productSchema.safeParse(values({ colors: ['Red', 'red'] })).success).toBe(false);
  });

  it('drops fields it does not know, such as id or images', () => {
    const parsed = productSchema.parse({ ...values(), id: 'hack', images: [{ src: '../x' }], main_image: 'x' });
    expect(parsed).not.toHaveProperty('id');
    expect(parsed).not.toHaveProperty('images');
    expect(parsed).not.toHaveProperty('main_image');
  });
});

describe('photo names', () => {
  it('only allows "<product>/<name>" in lowercase', () => {
    expect(photoNameSchema.safeParse('chairs-101/p-1a2b3c4d').success).toBe(true);
    for (const bad of ['../secret', 'chairs-101/../x', 'Chairs/x', 'chairs-101', 'a/b/c', 'a/b.webp']) {
      expect(photoNameSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('lists every stored width', () => {
    expect(photoFileNames('chairs-101/p-1')).toEqual(['chairs-101/p-1-400.webp', 'chairs-101/p-1-800.webp', 'chairs-101/p-1-1600.webp']);
  });
});

describe('newProductId', () => {
  it('joins category, name and code', () => {
    expect(newProductId('chairs', 'Rattan Chair', '890', [])).toBe('chairs-rattan-chair-890');
  });

  it('does not repeat a code already in the name', () => {
    expect(newProductId('drawers', 'Mega Bunny 3L', '2028-3L', [])).toBe('drawers-mega-bunny-3l-2028-3l');
    expect(newProductId('tables', 'Table 8824', '8824', [])).toBe('tables-table-8824');
  });

  it('adds a number when the address is taken', () => {
    expect(newProductId('chairs', 'Stool', null, ['chairs-stool', 'chairs-stool-2'])).toBe('chairs-stool-3');
  });

  it('makes safe addresses from any text', () => {
    expect(slugify('  Ñiño’s Chair (Big)! ')).toBe('nino-s-chair-big');
    expect(newProductId('others', '!!!', null, [])).toBe('others-product');
    expect(newProductId('others', 'x'.repeat(200), null, [])).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe('catalogHealth', () => {
  const products = [
    product({ id: 'ok', name: 'Fine' }),
    product({ id: 'bare', name: 'Bare', code: null, mainImage: '', images: [], sizes: [], intro: '', updatedAt: '2026-12-23T00:00:00Z' }),
    product({ id: 'untagged', name: 'Untagged', images: [{ src: 'x/a', colors: [] }] }),
    product({ id: 'hidden', name: 'Hidden', published: false, mainImage: '', bestsellerRank: 1 }),
  ];
  const health = catalogHealth(products);
  const todo = (key: string) => health.todos.find((t) => t.key === key)!.products.map((p) => p.id);

  it('counts live, hidden and bestsellers', () => {
    expect(health.counts).toEqual({ live: 3, hidden: 1, total: 4, bestsellers: 0 });
  });

  it('lists only live products in each to-do', () => {
    expect(todo('no-photo')).toEqual(['bare']);
    expect(todo('no-dimensions')).toEqual(['bare']);
    expect(todo('no-code')).toEqual(['bare']);
    expect(todo('no-description')).toEqual(['bare']);
    expect(todo('untagged-photos')).toEqual(['untagged']);
  });

  it('shows the most recently edited first', () => {
    expect(health.recent[0].id).toBe('bare');
  });
});

describe('photo list changes', () => {
  const set = { images: [{ src: 'p/a', colors: ['Red'] }, { src: 'p/b', colors: [], size: 'L' }], mainImage: 'p/a' };

  it('adds a photo last, tags a single colour, and makes the first photo main', () => {
    expect(addPhoto(set, 'p/c', ['Blue']).images.at(-1)).toEqual({ src: 'p/c', colors: ['Blue'] });
    expect(addPhoto(set, 'p/c', ['Blue', 'Red']).images.at(-1)).toEqual({ src: 'p/c', colors: [] });
    expect(addPhoto({ images: [], mainImage: '' }, 'p/c', []).mainImage).toBe('p/c');
  });

  it('replaces a photo in place, keeping its tags and main status', () => {
    expect(replacePhoto(set, 'p/a', 'p/z')).toEqual({ images: [{ src: 'p/z', colors: ['Red'] }, set.images[1]], mainImage: 'p/z' });
    expect(replacePhoto(set, 'p/missing', 'p/z')).toBeNull();
  });

  it('removes a photo and hands the main photo on', () => {
    expect(removePhoto(set, 'p/a')).toEqual({ images: [set.images[1]], mainImage: 'p/b' });
    expect(removePhoto({ images: [set.images[0]], mainImage: 'p/a' }, 'p/a')).toEqual({ images: [], mainImage: '' });
  });

  it('accepts a rearrangement of the same photos only', () => {
    expect(isValidArrangement(set.images, { images: [...set.images].reverse(), mainImage: 'p/b' })).toBe(true);
    expect(isValidArrangement(set.images, { images: [set.images[0]], mainImage: 'p/a' })).toBe(false);
    expect(isValidArrangement(set.images, { images: [set.images[0], { src: 'other/x', colors: [] }], mainImage: 'p/a' })).toBe(false);
    expect(isValidArrangement(set.images, { images: set.images, mainImage: 'other/x' })).toBe(false);
  });
});

describe('product form draft', () => {
  it('round-trips a product through the form', () => {
    const original = product({
      id: 'box', name: 'Box', bestsellerRank: 3,
      sizes: [{ label: 'S', code: '111-S', capacity: '10 L', length: 10, width: 8, height: 6 }, { diameter: 37, height: 28 }],
    });
    const parsed = productSchema.parse(toValues(toDraft(original, 'chairs')));
    expect(parsed.sizes).toEqual(original.sizes);
    expect(parsed.bestsellerRank).toBe(3);
    expect(parsed.features).toEqual(original.features);
  });

  it('starts a new product hidden, and reports half-typed numbers', () => {
    const draft = toDraft(null, 'chairs');
    expect(draft.published).toBe(false);
    const result = productSchema.safeParse(toValues({ ...draft, name: 'X', sizes: [{ ...emptySize(), length: '1', width: 'abc', height: '2' }] }));
    expect(result.success).toBe(false);
  });
});
