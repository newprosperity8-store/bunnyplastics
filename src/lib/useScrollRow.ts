import { useCallback, useEffect, useRef, useState } from 'react';

const AT_REST = { page: 0, pages: 1, canPrev: false, canNext: false };

/** Follows a sideways-scrolling row: which page it shows, and whether more waits on either side. */
export function useScrollRow<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [state, setState] = useState(AT_REST);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;

    const measure = () => {
      const max = row.scrollWidth - row.clientWidth;
      const pages = max > 1 ? Math.ceil(max / pageWidth(row) - 0.05) + 1 : 1;
      // iOS lets the row bounce past both ends, so the position is kept inside the real range
      const left = Math.min(max, Math.max(0, row.scrollLeft));
      const next = {
        page: pages > 1 ? Math.round((left / max) * (pages - 1)) : 0,
        pages,
        canPrev: left > 2,
        canNext: left < max - 2,
      };
      // Same values keep the same state, so a swipe does not re-render on every frame
      setState((now) => (Object.entries(next).every(([key, value]) => now[key as keyof typeof now] === value) ? now : next));
    };

    measure();
    row.addEventListener('scroll', measure, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(row);
    return () => {
      row.removeEventListener('scroll', measure);
      resize.disconnect();
    };
  }, []);

  const scrollPage = useCallback((direction: 1 | -1) => {
    const row = ref.current;
    row?.scrollBy({ left: direction * pageWidth(row), behavior: 'smooth' });
  }, []);

  return { ref, scrollPage, ...state };
}

/** One screenful. The gap between cards equals the side padding, so the padding counts once. */
const pageWidth = (row: HTMLElement) => row.clientWidth - parseFloat(getComputedStyle(row).paddingLeft);
