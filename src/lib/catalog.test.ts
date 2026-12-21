import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data/products';
import { CATALOG, findPhoto, formatDimensions, getProduct, searchProducts } from './catalog';

const ids = (query: string) => searchProducts(query).map((p) => p.id);

describe('searchProducts', () => {
  it('finds a product by its code, first', () => {
    expect(ids('101')[0]).toBe('chairs-101');
    expect(ids('111-L(T)')).toEqual(['storage-box-transparent']);
    expect(ids('sb-10')[0]).toBe('dish-cabinets-sb-10-ruby-star');
  });

  it('finds by name, category and Filipino words', () => {
    expect(ids('mega bunny')).toHaveLength(3);
    expect(ids('chair').every((id) => id.startsWith('chairs-'))).toBe(true);
    expect(ids('Upuan')).toHaveLength(CATALOG.filter((p) => p.category === 'chairs').length);
  });

  it('returns nothing for blank or unknown text', () => {
    expect(ids('  ')).toEqual([]);
    expect(ids('zzzz')).toEqual([]);
  });

  it('finds products that have no photo yet', () => {
    expect(ids('dynasty')).toEqual(['drawers-dynasty-dual-rattan-cabinet-8823']);
    expect(getProduct('drawers-prime-star-8002')?.mainImage).toBe('');
  });
});

describe('formatDimensions', () => {
  it('uses L x W x H in inches, or diameter for round products', () => {
    expect(formatDimensions({ length: 13, width: 15, height: 30.5 })).toBe('L13 x W15 x H30.5 in');
    expect(formatDimensions({ diameter: 37, height: 28 })).toBe('Diameter 37 x H28 in');
  });
});

describe('findPhoto', () => {
  it('matches the color, not the folder name', () => {
    expect(findPhoto(getProduct('storage-box-colored')!, 'Red', 'L')).toContain('111-L red');
    expect(findPhoto(getProduct('drawers-mega-bunny-3l')!, 'Mocha')).toContain('MEGA Pink');
  });

  it('falls back to the same color in another size', () => {
    expect(findPhoto(getProduct('storage-box-transparent')!, 'Red', 'XL')).toContain('transred');
  });

  it('returns undefined when the color has no photo', () => {
    expect(findPhoto(getProduct('tables-kiddie-table')!, 'Purple')).toBeUndefined();
  });
});

describe('product data', () => {
  it('has unique ids, and a real file behind every photo', () => {
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
    const missing = PRODUCTS.flatMap((p) => p.images).filter((img) => !existsSync(`public${img.src}`));
    expect(missing).toEqual([]);
  });

  it('uses a main photo from the product gallery whenever there is one', () => {
    for (const p of CATALOG) {
      if (p.images.length > 0) expect(p.images.map((img) => img.src), p.id).toContain(p.mainImage);
      else expect(p.mainImage, p.id).toBe('');
    }
  });
});
