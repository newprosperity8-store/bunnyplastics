import type { AdminProduct } from './types';

export interface HealthItem {
  key: string;
  title: string;
  hint: string;
  products: Pick<AdminProduct, 'id' | 'name' | 'code'>[];
}

export interface CatalogHealth {
  counts: { live: number; hidden: number; total: number; bestsellers: number };
  todos: HealthItem[];
  recent: Pick<AdminProduct, 'id' | 'name' | 'code' | 'published' | 'updatedAt'>[];
}

const CHECKS: { key: string; title: string; hint: string; fails: (p: AdminProduct) => boolean }[] = [
  {
    key: 'no-photo',
    title: 'No photo yet',
    hint: 'Visitors see "Photo coming soon".',
    fails: (p) => !p.mainImage,
  },
  {
    key: 'no-dimensions',
    title: 'Missing dimensions',
    hint: 'No size or measurements on the product page.',
    fails: (p) => p.sizes.length === 0,
  },
  {
    key: 'no-code',
    title: 'No Product Code',
    hint: 'Buyers quote by code, so add one if it exists.',
    fails: (p) => !p.code,
  },
  {
    key: 'no-description',
    title: 'Description incomplete',
    hint: 'Needs a short intro and 3 key features.',
    fails: (p) => !p.intro.trim() || p.features.length < 3,
  },
  {
    key: 'untagged-photos',
    title: 'Photos without a colour',
    hint: 'Tag them so the right photo shows when a buyer picks a colour.',
    fails: (p) => p.colors.length > 0 && p.images.some((img) => img.colors.length === 0),
  },
];

/** Counts and to-do lists for the dashboard. To-dos cover live products only, since hidden ones are parked. */
export function catalogHealth(products: AdminProduct[], recentCount = 5): CatalogHealth {
  const live = products.filter((p) => p.published);
  const brief = ({ id, name, code }: AdminProduct) => ({ id, name, code });

  return {
    counts: {
      live: live.length,
      hidden: products.length - live.length,
      total: products.length,
      bestsellers: live.filter((p) => p.bestsellerRank !== null).length,
    },
    todos: CHECKS.map(({ fails, ...check }) => ({ ...check, products: live.filter(fails).map(brief) })),
    recent: [...products]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, recentCount)
      .map(({ id, name, code, published, updatedAt }) => ({ id, name, code, published, updatedAt })),
  };
}
