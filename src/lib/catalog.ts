export interface ProductSize {
  /** Only set when buyers choose between sizes, e.g. "S". */
  label?: string;
  code?: string;
  capacity?: string;
  /** All measurements are in inches. Round products use diameter + height. */
  length?: number;
  width?: number;
  diameter?: number;
  height: number;
}

export interface ProductImage {
  /** Photo name in Supabase storage. Turn it into an address with photoUrl(). */
  src: string;
  colors: string[];
  size?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  code: string | null;
  bestsellerRank: number | null;
  intro: string;
  features: string[];
  colors: string[];
  sizes: ProductSize[];
  /** Empty until the photo arrives; pages then show a placeholder. */
  mainImage: string;
  images: ProductImage[];
}

export interface Category {
  id: string;
  name: string;
  /** Extra words buyers search with, including Filipino terms. */
  keywords: string[];
}

export interface CatalogData {
  products: Product[];
  categories: Category[];
}

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean);

/** Lookups and search over the products loaded from Supabase. */
export function createCatalog({ products, categories }: CatalogData) {
  const index = new Map(products.map((p) => {
    const category = categories.find((c) => c.id === p.category);
    return [p.id, {
      code: words([p.code, ...p.sizes.map((s) => s.code)].filter(Boolean).join(' ')),
      name: words(p.name),
      other: words([category?.name, ...(category?.keywords ?? [])].join(' ')),
    }];
  }));

  return {
    products,
    /** Only categories that have products. */
    categories: categories.filter((c) => products.some((p) => p.category === c.id)),
    bestsellers: products
      .filter((p) => p.bestsellerRank !== null)
      .sort((a, b) => a.bestsellerRank! - b.bestsellerRank!),

    getProduct: (id: string | undefined) => products.find((p) => p.id === id),
    productsIn: (category: string) => products.filter((p) => p.category === category),
    categoryName: (id: string) => categories.find((c) => c.id === id)?.name ?? id,

    /** Every typed word must start a word in the product code, name or category. */
    searchProducts(query: string): Product[] {
      const terms = words(query);
      if (terms.length === 0) return [];

      return products
        .map((product) => {
          const entry = index.get(product.id)!;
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
    },
  };
}

export type Catalog = ReturnType<typeof createCatalog>;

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
