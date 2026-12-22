/** Quantity bands a buyer can pick instead of typing an exact number of units. */
export const QTY_TIERS = ['0-100', '101 - 1000', '1000+'] as const;

/** One product line on a buyer's quote list. */
export interface QuoteItem {
  id: string; // product id + color + size
  productId: string;
  name: string;
  code?: string;
  color?: string;
  size?: string;
  /** Units wanted: an exact number the buyer typed, or a range picked on the product page, e.g. "101 - 1000". */
  qty: number | string;
  image: string;
}
