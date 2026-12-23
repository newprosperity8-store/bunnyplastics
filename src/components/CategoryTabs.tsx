import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useScrollRow } from '../lib/useScrollRow';
import { CategoryIcon } from './CategoryIcon';
import { Link } from './ui/Link';

interface CategoryTabsProps {
  tabs: { id: string; name: string; path: string }[];
  /** Null during a search, when no category is open. */
  activeId: string | null;
  onSelect: () => void;
}

/** The category bar. Where it is wider than the screen it swipes, fades out at the edges and shows arrows. */
export function CategoryTabs({ tabs, activeId, onSelect }: CategoryTabsProps) {
  const { ref, canPrev, canNext, scrollPage } = useScrollRow<HTMLDivElement>();

  // Bring the open category into the middle, so it is never the one hidden past the edge
  useEffect(() => {
    const row = ref.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [activeId, ref]);

  return (
    <nav aria-label="Product categories" className="w-full border-b border-slate-200 relative z-40 bg-white">
      {/* The only scrolling element here: iPhones can drop a swipe when one scroller sits inside another */}
      <div ref={ref} className="relative flex gap-7 md:gap-12 overflow-x-auto overscroll-x-contain scrollbar-none px-6 pt-6">
        {tabs.map(({ id, name, path }) => {
          const isActive = id === activeId;
          return (
            // The auto margins center the tabs when they fit and give way when they do not
            <Link
              key={id}
              to={path}
              viewTransition={false}
              preventScrollReset
              onClick={onSelect}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 first:ml-auto last:mr-auto flex flex-col items-center justify-center gap-2 pb-3 border-b-2 transition-colors cursor-pointer ${isActive ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-slate-400 hover:text-[#1A1A1A]'}`}
            >
              <CategoryIcon id={id} className="w-8 h-8 md:w-9 md:h-9" />
              <span className="text-[11px] md:text-xs font-bold uppercase tracking-widest text-center whitespace-nowrap">{name}</span>
            </Link>
          );
        })}
      </div>
      <EdgeArrow side="left" visible={canPrev} onClick={() => scrollPage(-1)} />
      <EdgeArrow side="right" visible={canNext} onClick={() => scrollPage(1)} />
    </nav>
  );
}

function EdgeArrow({ side, visible, onClick }: { side: 'left' | 'right'; visible: boolean; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <div
      inert={!visible}
      className={`absolute inset-y-0 w-24 flex items-center pointer-events-none transition-opacity from-white from-45% to-transparent ${side === 'left' ? 'left-0 justify-start pl-2 bg-linear-to-r' : 'right-0 justify-end pr-2 bg-linear-to-l'} ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={side === 'left' ? 'Previous categories' : 'More categories'}
        className={`w-11 h-11 grid place-items-center rounded-full border border-slate-200 bg-white shadow-sm text-slate-700 hover:bg-slate-50 transition-all cursor-pointer ${visible ? 'pointer-events-auto' : ''}`}
      >
        <Icon className="w-5 h-5" />
      </button>
    </div>
  );
}
