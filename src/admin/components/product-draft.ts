import type { ProductSize } from '../../lib/catalog';
import type { ProductFormValues } from '../lib/product-schema';
import type { AdminProduct } from '../lib/types';

/** Form state: every input is text, so half-typed numbers are kept as typed. */
export interface SizeDraft {
  key: string;
  round: boolean;
  label: string;
  code: string;
  capacity: string;
  length: string;
  width: string;
  diameter: string;
  height: string;
}

export interface ProductDraft {
  name: string;
  category: string;
  code: string;
  bestsellerRank: string;
  intro: string;
  features: [string, string, string];
  colors: string[];
  sizes: SizeDraft[];
  published: boolean;
}

let nextKey = 0;
const str = (n: number | undefined) => (n === undefined ? '' : String(n));

export const emptySize = (): SizeDraft => ({
  key: `size-${nextKey++}`, round: false, label: '', code: '', capacity: '', length: '', width: '', diameter: '', height: '',
});

const sizeToDraft = (s: ProductSize): SizeDraft => ({
  ...emptySize(),
  round: s.diameter !== undefined,
  label: s.label ?? '',
  code: s.code ?? '',
  capacity: s.capacity ?? '',
  length: str(s.length),
  width: str(s.width),
  diameter: str(s.diameter),
  height: str(s.height),
});

export function toDraft(product: AdminProduct | null, defaultCategory: string): ProductDraft {
  const f = product?.features ?? [];
  return {
    name: product?.name ?? '',
    category: product?.category ?? defaultCategory,
    code: product?.code ?? '',
    bestsellerRank: product?.bestsellerRank == null ? '' : String(product.bestsellerRank),
    intro: product?.intro ?? '',
    features: [f[0] ?? '', f[1] ?? '', f[2] ?? ''],
    colors: product?.colors ?? [],
    sizes: (product?.sizes ?? []).map(sizeToDraft),
    // New products start hidden, so nothing half-finished goes live
    published: product?.published ?? false,
  };
}

/** Empty → not set; anything else → a number (or NaN, which the schema reports). */
const num = (text: string) => (text.trim() === '' ? undefined : Number(text));

export function toValues(draft: ProductDraft): ProductFormValues {
  return {
    name: draft.name,
    category: draft.category,
    code: draft.code,
    bestsellerRank: num(draft.bestsellerRank) ?? null,
    intro: draft.intro,
    features: draft.features,
    colors: draft.colors,
    published: draft.published,
    sizes: draft.sizes.map((s) => ({
      label: s.label,
      code: s.code,
      capacity: s.capacity,
      height: num(s.height) as number,
      ...(s.round ? { diameter: num(s.diameter) } : { length: num(s.length), width: num(s.width) }),
    })),
  };
}

/** Product Codes in a draft, upper-cased, for the duplicate warning. */
export const draftCodes = (draft: ProductDraft) =>
  [draft.code, ...draft.sizes.map((s) => s.code)].map((c) => c.trim().toUpperCase()).filter(Boolean);
