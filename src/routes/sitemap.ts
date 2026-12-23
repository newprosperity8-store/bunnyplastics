import { SITE_URL } from '../constants/site';
import { createCatalog } from '../lib/catalog';
import { loadCatalog, loadLastChanges } from '../lib/catalog.server';
import { photoUrl } from '../lib/photos';

const escapeXml = (text: string) => text.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

interface Entry {
  path: string;
  lastChange?: string;
  photos?: string[];
}

const toXml = ({ path, lastChange, photos = [] }: Entry) => [
  '  <url>',
  `<loc>${escapeXml(SITE_URL + path)}</loc>`,
  lastChange && `<lastmod>${escapeXml(lastChange)}</lastmod>`,
  ...photos.map((src) => `<image:image><image:loc>${escapeXml(photoUrl(src, 1600))}</image:loc></image:image>`),
  '</url>',
].filter(Boolean).join('');

export async function loader() {
  const [data, lastChanges] = await Promise.all([loadCatalog(), loadLastChanges()]);
  const catalog = createCatalog(data);
  /** The most recent change among these products. */
  const newest = (ids: string[]) => ids.map((id) => lastChanges.get(id) ?? '').sort().at(-1) || undefined;

  const entries: Entry[] = [
    { path: '/' },
    { path: '/about' },
    { path: '/resellers' },
    { path: '/products', lastChange: newest(catalog.products.map((p) => p.id)) },
    ...catalog.categories.map((c) => ({
      path: `/products/category/${c.id}`,
      lastChange: newest(catalog.productsIn(c.id).map((p) => p.id)),
    })),
    ...catalog.products.map((p) => ({
      path: `/products/${p.id}`,
      lastChange: lastChanges.get(p.id),
      photos: p.images.map((img) => img.src),
    })),
  ];

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.map(toXml).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } },
  );
}
