import type { MetaDescriptor } from 'react-router';
import { SITE_NAME, SITE_URL } from '../constants/site';

interface PageMeta {
  title: string;
  description: string;
  /** The page's own address, without the domain. */
  path: string;
  noindex?: boolean;
}

/** Title, description, canonical link and share preview for one page. */
export function pageMeta({ title, description, path, noindex = false }: PageMeta): MetaDescriptor[] {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const url = SITE_URL + path;
  return [
    { title: fullTitle },
    { name: 'description', content: description },
    { name: 'robots', content: noindex ? 'noindex' : 'index, follow' },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    ...(noindex ? [] : [{ tagName: 'link', rel: 'canonical', href: url } as const]),
  ];
}
