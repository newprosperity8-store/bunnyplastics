/** The admin panel's base path, injected at build time. Import this only from admin code. */
export const ADMIN_PATH = __ADMIN_PATH__;

export const adminUrl = (path = '') => `${ADMIN_PATH}${path}`;

export const adminProductUrl = (id: string, page: '' | '/photos' | '/photos/upload' = '') =>
  adminUrl(`/products/${encodeURIComponent(id)}${page}`);

/** The public product page, past the CDN's cached copy, so the admin sees a save straight away. */
export const liveProductUrl = (id: string, updatedAt?: string) =>
  `/products/${encodeURIComponent(id)}${updatedAt ? `?v=${Date.parse(updatedAt)}` : ''}`;
