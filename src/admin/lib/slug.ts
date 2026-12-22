/** "Mega Bunny 3L!" → "mega-bunny-3l". Matches the products.id rule in the database. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

/**
 * The page address for a new product: category, name, then the code if the name lacks it,
 * e.g. "chairs-rattan-chair-890". Adds -2, -3 ... when the address is taken.
 */
export function newProductId(category: string, name: string, code: string | null, taken: Iterable<string>): string {
  const nameSlug = slugify(name) || 'product';
  const codeSlug = code ? slugify(code) : '';
  const parts = [slugify(category), nameSlug];
  if (codeSlug && !nameSlug.split('-').join(' ').includes(codeSlug.split('-').join(' '))) parts.push(codeSlug);

  const base = slugify(parts.join('-'));
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}
