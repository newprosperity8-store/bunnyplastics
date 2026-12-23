import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { useScrollRow } from '../lib/useScrollRow';

interface SwipeRowProps {
  /** What the row holds, for the arrow labels, e.g. "categories". */
  label: string;
  children: ReactNode;
  /** Layout from the breakpoint where the row stops scrolling, e.g. "lg:grid lg:grid-cols-4". */
  className?: string;
  /** Hides the arrows and dots from that same breakpoint, e.g. "lg:hidden". */
  controlsClassName?: string;
  /** "light" is for red backgrounds. */
  tone?: 'dark' | 'light';
}

/** Cards that swipe sideways on small screens. Whole cards fill the screen at rest, and arrows do the same as a swipe. */
export function SwipeRow({ label, children, className, controlsClassName, tone = 'dark' }: SwipeRowProps) {
  const { ref, page, pages, canPrev, canNext, scrollPage } = useScrollRow<HTMLDivElement>();
  const light = tone === 'light';
  const arrow = cn(
    'w-11 h-11 grid place-items-center rounded-full bg-white shadow-sm cursor-pointer transition-all disabled:cursor-not-allowed',
    light ? 'text-primary hover:bg-slate-100 disabled:opacity-50' : 'border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-30',
  );

  return (
    <>
      <div ref={ref} className={cn('swipe-row', className)}>{children}</div>
      <div className={cn('flex items-center justify-center gap-5 mt-4 min-h-11', controlsClassName)}>
        {pages > 1 && (
          <>
            <button type="button" onClick={() => scrollPage(-1)} disabled={!canPrev} aria-label={`Previous ${label}`} className={arrow}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5" aria-hidden>
              {Array.from({ length: pages }, (_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    idx === page ? 'w-6' : 'w-2',
                    light ? (idx === page ? 'bg-white' : 'bg-white/40') : (idx === page ? 'bg-[#1A1A1A]' : 'bg-slate-300'),
                  )}
                />
              ))}
            </div>
            <button type="button" onClick={() => scrollPage(1)} disabled={!canNext} aria-label={`More ${label}`} className={arrow}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </>
  );
}
