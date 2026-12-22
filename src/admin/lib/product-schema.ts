import { z } from 'zod';

/**
 * The rules for a product, used by the form for instant messages and by the server before saving.
 * Unknown fields are dropped, so a request can only change what is listed here.
 */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const optionalText = (max: number) => text(max).optional().transform((v) => v || undefined);
const inches = z.number({ error: 'Enter a number' }).positive('Must be more than 0').max(500, 'That looks too large');

export const sizeSchema = z
  .object({
    label: optionalText(10),
    code: optionalText(40),
    capacity: optionalText(40),
    length: inches.optional(),
    width: inches.optional(),
    diameter: inches.optional(),
    height: inches,
  })
  .refine(
    (s) => (s.diameter !== undefined
      ? s.length === undefined && s.width === undefined
      : s.length !== undefined && s.width !== undefined),
    { message: 'Enter length and width, or a diameter for round products', path: ['length'] },
  );

const noDuplicates = (list: string[]) => new Set(list.map((c) => c.toLowerCase())).size === list.length;

export const productSchema = z.object({
  name: text(120).min(1, 'Enter a name'),
  category: z.string().min(1, 'Choose a category'),
  code: text(40).transform((v) => v || null),
  bestsellerRank: z.number().int('Whole numbers only').min(1, 'Use 1 or more').max(99).nullable(),
  intro: text(600),
  features: z.array(text(200)).max(3).transform((list) => list.filter(Boolean)),
  colors: z.array(text(30).min(1)).max(30).refine(noDuplicates, 'Each colour only once'),
  sizes: z.array(sizeSchema).max(12, 'At most 12 sizes'),
  published: z.boolean(),
});

/** What the form sends. */
export type ProductFormValues = z.input<typeof productSchema>;
/** What is saved, after trimming and clean-up. */
export type ProductInput = z.output<typeof productSchema>;

/** A photo's name in storage: "<product-id>/<name>", lowercase letters, digits and dashes. */
export const photoNameSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/);

export const imageSchema = z.object({
  src: photoNameSchema,
  colors: z.array(text(30).min(1)).max(30),
  size: optionalText(10),
});

/** Field path ("sizes.0.height") → first message, for showing errors next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.');
    errors[key] ??= issue.message;
  }
  return errors;
}
