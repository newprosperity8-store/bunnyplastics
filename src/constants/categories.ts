import type { Category } from '../lib/catalog';

interface CategoryText {
  /** The page title in search results, without the site name. */
  title: string;
  /** Shown under the category name, and used as the description in search results. */
  intro: string;
}

const TEXT: Record<string, CategoryText> = {
  'storage-box': {
    title: 'Plastic Storage Boxes Philippines: Wholesale & Bulk',
    intro: 'Black, coloured and transparent plastic storage boxes for homes and stores. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
  chairs: {
    title: 'Plastic Chairs & Stools Philippines: Wholesale & Bulk',
    intro: 'Plastic chairs and stools for homes, karinderyas, schools and events. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
  'dish-cabinets': {
    title: 'Dish Cabinets & Dish Racks Philippines: Wholesale',
    intro: 'Plastic dish cabinets, racks and organizers for a clean, tidy kusina. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
  drawers: {
    title: 'Plastic Drawers & Cabinets Philippines: Wholesale',
    intro: 'Plastic drawers, wardrobes and cabinets, with keys, mirrors or baskets. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
  tables: {
    title: 'Plastic Tables Philippines: Wholesale & Bulk',
    intro: 'Round, square and rectangular plastic tables for homes, food stalls and events. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
  others: {
    title: 'Basins, Water Containers & Houseware Philippines',
    intro: 'Plastic basins, water containers and food covers for everyday use at home. Made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.',
  },
};

/** Search wording for a category. One added later gets a sensible default until it has its own text above. */
export const categoryText = ({ id, name }: Category): CategoryText => TEXT[id] ?? {
  title: `${name} Philippines: Wholesale & Bulk`,
  intro: `${name} made in the Philippines by Bunny, factory-direct for resellers and bulk buyers.`,
};
