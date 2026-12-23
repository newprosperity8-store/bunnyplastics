import { data } from 'react-router';

/**
 * Changes must come from a page on this site. Together with SameSite cookies this
 * stops another site from submitting forms with the admin's session.
 */
export function assertSameOrigin(request: Request) {
  if (request.method === 'GET' || request.method === 'HEAD') return;
  if (request.headers.get('Origin') !== new URL(request.url).origin) throw data('Forbidden', { status: 403 });
}
