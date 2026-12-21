import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_NAME, SITE_URL } from '../constants/site';

const setMeta = (selector: string, value: string) =>
  document.head.querySelector(selector)?.setAttribute('content', value);

interface PageMeta {
  title: string;
  description: string;
  /** Path used for the canonical link, when it differs from the current one. */
  path?: string;
  noindex?: boolean;
}

/** Updates the tags in index.html so each page has its own title and description. */
export function usePageMeta({ title, description, path, noindex = false }: PageMeta) {
  const { pathname } = useLocation();
  const url = SITE_URL + (path ?? pathname);

  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`;
    document.title = fullTitle;
    setMeta('meta[name="description"]', description);
    setMeta('meta[name="robots"]', noindex ? 'noindex' : 'index, follow');
    setMeta('meta[property="og:title"]', fullTitle);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', url);
    document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }, [title, description, url, noindex]);
}
