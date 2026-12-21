import { PRODUCTS, type Product, type ProductSize } from '../data/products';
import { ALL_CATEGORIES } from '../data/categories';

export type { Product, ProductSize };

/** Only published products. Pages should read from here, never from PRODUCTS. */
export const CATALOG = PRODUCTS.filter((p) => p.published);

export const CATEGORIES = ALL_CATEGORIES.filter((c) => CATALOG.some((p) => p.category === c.id));

export const BESTSELLERS = CATALOG
  .filter((p) => p.bestsellerRank !== undefined)
  .sort((a, b) => a.bestsellerRank! - b.bestsellerRank!);

export const getProduct = (id: string | undefined) => CATALOG.find((p) => p.id === id);

export const productsIn = (category: string) => CATALOG.filter((p) => p.category === category);

export const categoryName = (id: string) => ALL_CATEGORIES.find((c) => c.id === id)?.name ?? id;

/** "L13 x W15 x H30.5 in", or "Diameter 37 x H28 in" for round products. */
export function formatDimensions(size: ProductSize): string {
  const base = size.diameter !== undefined
    ? `Diameter ${size.diameter}`
    : `L${size.length} x W${size.width}`;
  return `${base} x H${size.height} in`;
}

/** Best photo for a color and size. Falls back to the same color in another size. */
export function findPhoto(product: Product, color?: string, size?: string): string | undefined {
  const sameColor = product.images.filter((img) => !color || img.colors.includes(color));
  return (sameColor.find((img) => img.size === size) ?? sameColor[0])?.src;
}

export const photoAlt = (product: Product, src?: string) => {
  const colors = product.images.find((img) => img.src === src)?.colors ?? [];
  const brand = product.name.includes('Bunny') ? '' : 'Bunny ';
  return `${brand}${product.name}${product.code ? ` ${product.code}` : ''}${colors.length ? ` in ${colors.join(' and ')}` : ''}`;
};

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean);

const INDEX = new Map(CATALOG.map((p) => {
  const category = ALL_CATEGORIES.find((c) => c.id === p.category);
  return [p.id, {
    code: words([p.code, ...p.sizes.map((s) => s.code)].filter(Boolean).join(' ')),
    name: words(p.name),
    other: words([category?.name, ...(category?.keywords ?? [])].join(' ')),
  }];
}));

/** Every typed word must start a word in the product code, name or category. */
export function searchProducts(query: string): Product[] {
  const terms = words(query);
  if (terms.length === 0) return [];

  return CATALOG
    .map((product) => {
      const entry = INDEX.get(product.id)!;
      let score = 0;
      for (const term of terms) {
        const starts = (word: string) => word.startsWith(term);
        if (entry.code.some(starts)) score += 3;
        else if (entry.name.some(starts)) score += 2;
        else if (entry.other.some(starts)) score += 1;
        else return null;
      }
      return { product, score };
    })
    .filter((hit) => hit !== null)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.product);
}
