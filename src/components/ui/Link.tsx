import { Link as RouterLink, type LinkProps } from 'react-router';

/**
 * A link between public pages: the old page fades out and the new one fades in, and the new page's
 * code starts loading as soon as someone points at the link.
 * Links inside the menu, search sheet and quote drawer pass viewTransition={false}, because the panel
 * sliding away is already the transition; the page then fades in by itself (see useFadeOnChange).
 */
export function Link(props: LinkProps) {
  return <RouterLink viewTransition prefetch="intent" {...props} />;
}
