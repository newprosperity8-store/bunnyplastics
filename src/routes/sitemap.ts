import { SITE_URL } from '../constants/site';
import { createCatalog } from '../lib/catalog';
import { loadCatalog } from '../lib/catalog.server';

export async function loader() {
  const catalog = createCatalog(await loadCatalog());
  const paths = [
    '/', '/about', '/resellers',
    '/products',
    ...catalog.categories.map((c) => `/products?category=${c.id}`),
    ...catalog.products.map((p) => `/products/${p.id}`),
  ];
  const urls = paths.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } },
  );
}
