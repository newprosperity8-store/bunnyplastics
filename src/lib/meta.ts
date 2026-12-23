import type { MetaDescriptor } from 'react-router';
import { SITE_NAME, SITE_URL } from '../constants/site';

interface PageMeta {
  title: string;
  description: string;
  /** The page's own address, without the domain. */
  path: string;
  noindex?: boolean;
  /** The 1200 x 630 picture for Facebook and Messenger previews. The Bunny logo unless a page has its own. */
  image?: { path: string; alt: string };
  /** Structured data for this page, from lib/schema.ts. */
  schema?: object[];
}

const LOGO_IMAGE = { path: '/images/banners/share-logo.jpg', alt: 'Bunny Plastics logo' };
const MAX_DESCRIPTION = 160;

/** Search results cut long descriptions off, so end on a whole word instead. */
function shorten(text: string) {
  if (text.length <= MAX_DESCRIPTION) return text;
  return `${text.slice(0, MAX_DESCRIPTION - 1).replace(/[\s,.;:]+\S*$/, '')}…`;
}

/** Title, description, canonical link, share preview and structured data for one page. */
export function pageMeta({ title, description, path, noindex = false, image = LOGO_IMAGE, schema = [] }: PageMeta): MetaDescriptor[] {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const url = SITE_URL + path;
  return [
    { title: fullTitle },
    { name: 'description', content: shorten(description) },
    { name: 'robots', content: noindex ? 'noindex' : 'index, follow, max-image-preview:large' },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: shorten(description) },
    { property: 'og:url', content: url },
    { property: 'og:image', content: SITE_URL + image.path },
    { property: 'og:image:alt', content: image.alt },
    ...(noindex ? [] : [{ tagName: 'link', rel: 'canonical', href: url } as const]),
    ...schema.map((data) => ({ 'script:ld+json': data }) as MetaDescriptor),
  ];
}
