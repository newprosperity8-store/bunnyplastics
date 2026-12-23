import { describe, expect, it } from 'vitest';
import type { Product } from './catalog';
import { pageMeta } from './meta';
import { breadcrumbs, productDetails, productList } from './schema';

const chair: Product = {
  id: 'chairs-101', name: 'Dimple Chair', category: 'chairs', code: '101A', bestsellerRank: null,
  intro: 'A sturdy chair.', features: [], colors: ['Green', 'Red'],
  sizes: [{ length: 13, width: 15, height: 30.5 }],
  mainImage: 'chairs-101/green', images: [{ src: 'chairs-101/green', colors: ['Green'] }],
};
const page = { title: 'Chairs', description: 'Short.', path: '/products/category/chairs' };
const find = (meta: object[], key: string, value: string) => meta.find((tag) => (tag as Record<string, unknown>)[key] === value) as Record<string, string> | undefined;

describe('pageMeta', () => {
  it('points the canonical link and preview at the live domain', () => {
    const meta = pageMeta(page);
    expect(find(meta, 'rel', 'canonical')?.href).toBe('https://bunnyplasticproducts.com/products/category/chairs');
    expect(find(meta, 'property', 'og:image')?.content).toBe('https://bunnyplasticproducts.com/images/banners/share-logo.jpg');
  });

  it('keeps noindex pages without a canonical link', () => {
    const meta = pageMeta({ ...page, noindex: true });
    expect(find(meta, 'name', 'robots')?.content).toBe('noindex');
    expect(find(meta, 'rel', 'canonical')).toBeUndefined();
  });

  it('ends long descriptions on a whole word within 160 characters', () => {
    const text = find(pageMeta({ ...page, description: 'plastic chairs '.repeat(20) }), 'name', 'description')!.content;
    expect(text.length).toBeLessThanOrEqual(160);
    expect(text).toMatch(/(plastic|chairs)…$/);
  });

  it('uses a product picture when there is one', () => {
    const meta = pageMeta({ ...page, image: { path: '/share/chairs-101.jpg', alt: 'Chair' } });
    expect(find(meta, 'property', 'og:image')?.content).toBe('https://bunnyplasticproducts.com/share/chairs-101.jpg');
  });
});

describe('structured data', () => {
  it('numbers breadcrumbs from 1 with full addresses', () => {
    expect(breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Chairs', path: '/c' }]).itemListElement[1])
      .toMatchObject({ position: 2, name: 'Chairs', item: 'https://bunnyplasticproducts.com/c' });
  });

  it('lists products by their page address', () => {
    expect(productList('Chairs', [chair])).toMatchObject({ numberOfItems: 1, itemListElement: [{ url: 'https://bunnyplasticproducts.com/products/chairs-101' }] });
  });

  it('describes a product without inventing a price', () => {
    const data = productDetails(chair, 'Chairs');
    expect(data).toMatchObject({ sku: '101A', color: 'Green, Red', size: ['L13 x W15 x H30.5 in'] });
    expect(data).not.toHaveProperty('offers');
  });

  it('leaves out what a product does not have', () => {
    const data = JSON.parse(JSON.stringify(productDetails({ ...chair, code: null, intro: '', colors: [], sizes: [], images: [] }, 'Chairs')));
    for (const key of ['sku', 'description', 'color', 'size']) expect(data).not.toHaveProperty(key);
  });
});
