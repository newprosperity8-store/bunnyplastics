import type { Category, Product } from '../../lib/catalog';

/** A product as the admin sees it: the public fields plus visibility and edit time. */
export interface AdminProduct extends Product {
  published: boolean;
  position: number;
  updatedAt: string;
}

export type AdminCategory = Pick<Category, 'id' | 'name'>;
