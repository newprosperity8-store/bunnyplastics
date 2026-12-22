import type { MetaDescriptor } from 'react-router';
import { SITE_NAME } from '../../constants/site';

/**
 * Sent with every admin response. They live in code, not vercel.json, because the repo is public
 * and the admin address must not appear in it.
 */
export const ADMIN_HEADERS = {
  // Never stored by Vercel's CDN or the browser, so one person's page is never shown to another
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  // Links and photos never tell other sites the panel's address
  'Referrer-Policy': 'no-referrer',
  // Cannot be shown inside another site's frame (vercel.json's SAMEORIGIN covers older browsers)
  'Content-Security-Policy': "frame-ancestors 'none'",
};

export const adminHeaders = () => ADMIN_HEADERS;

export const adminMeta = (title: string): MetaDescriptor[] => [
  { title: `${title} | ${SITE_NAME} admin` },
  { name: 'robots', content: 'noindex, nofollow' },
  { name: 'referrer', content: 'no-referrer' },
];
