import { useLayoutEffect, useRef, type RefObject } from 'react';

/** True while the browser itself is fading between two pages (see "Page transitions" in index.css). */
function browserIsFading() {
  if (!('startViewTransition' in document)) return false;
  try {
    return document.documentElement.matches(':active-view-transition');
  } catch {
    return true; // Older browsers have the transition but not the selector
  }
}

/** Fades an element in when its content becomes something else. What the page opened with shows at once. */
export function useFadeOnChange(ref: RefObject<HTMLElement | null>, content: string) {
  const shown = useRef(content);

  useLayoutEffect(() => {
    if (shown.current === content) return;
    shown.current = content;
    if (browserIsFading() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, [content, ref]);
}
