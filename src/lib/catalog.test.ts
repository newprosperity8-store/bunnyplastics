import { describe, expect, it } from 'vitest';
import { createCatalog, findPhoto, formatDimensions, photoAlt, type Product } from './catalog';

const product = (fields: Partial<Product> & Pick<Product, 'id' | 'name' | 'category'>): Product => ({
  code: null, bestsellerRank: null, intro: '', features: [], colors: [], sizes: [], mainImage: '', images: [], ...fields,
});

const box = product({
  id: 'storage-box-colored', name: 'Astra Coloured Storage Box', category: 'storage-box', code: '111(C)',
  sizes: [{ label: 'M', code: '111-M(C)', height: 13 }, { label: 'L', code: '111-L(C)', height: 16 }],
  images: [
    { src: 'box/m-red', colors: ['Red'], size: 'M' },
    { src: 'box/l-red', colors: ['Red'], size: 'L' },
    { src: 'box/l-blue', colors: ['Blue'], size: 'L' },
  ],
});

const catalog = createCatalog({
  categories: [
    { id: 'storage-box', name: 'Storage Box', keywords: ['kahon'] },
    { id: 'chairs', name: 'Chairs', keywords: ['upuan'] },
    { id: 'tables', name: 'Tables', keywords: ['mesa'] },
  ],
  products: [
    product({ id: 'stool', name: 'Stool 101 Lookalike', category: 'chairs', code: '900A', bestsellerRank: 2 }),
    product({ id: 'dimple', name: 'Dimple Chair', category: 'chairs', code: '101A', bestsellerRank: 1 }),
    box,
  ],
});

const ids = (query: string) => catalog.searchProducts(query).map((p) => p.id);

describe('searchProducts', () => {
  it('puts a code match before a name match', () => {
    expect(ids('101')).toEqual(['dimple', 'stool']);
  });

  it('finds the code of a single size', () => {
    expect(ids('111-L(C)')).toEqual(['storage-box-colored']);
  });

  it('finds by name, category and Filipino words', () => {
    expect(ids('dimple')).toEqual(['dimple']);
    expect(ids('Upuan')).toEqual(['stool', 'dimple']);
    expect(ids('kahon astra')).toEqual(['storage-box-colored']);
  });

  it('returns nothing for blank or unknown text', () => {
    expect(ids('  ')).toEqual([]);
    expect(ids('zzzz')).toEqual([]);
  });
});

describe('createCatalog', () => {
  it('leaves out categories without products', () => {
    expect(catalog.categories.map((c) => c.id)).toEqual(['storage-box', 'chairs']);
  });

  it('orders bestsellers by rank', () => {
    expect(catalog.bestsellers.map((p) => p.id)).toEqual(['dimple', 'stool']);
  });
});

describe('formatDimensions', () => {
  it('uses L x W x H in inches, or diameter for round products', () => {
    expect(formatDimensions({ length: 13, width: 15, height: 30.5 })).toBe('L13 x W15 x H30.5 in');
    expect(formatDimensions({ diameter: 37, height: 28 })).toBe('Diameter 37 x H28 in');
  });
});

describe('findPhoto', () => {
  it('matches both color and size', () => {
    expect(findPhoto(box, 'Red', 'L')).toBe('box/l-red');
  });

  it('falls back to the same color in another size', () => {
    expect(findPhoto(box, 'Red', 'XL')).toBe('box/m-red');
  });

  it('returns undefined when the color has no photo', () => {
    expect(findPhoto(box, 'Purple')).toBeUndefined();
  });
});

describe('photoAlt', () => {
  it('names the brand, product, code and color', () => {
    expect(photoAlt(box, 'box/l-blue')).toBe('Bunny Astra Coloured Storage Box 111(C) in Blue');
  });
});
