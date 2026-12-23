import { useId, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router';
import { CONTACT } from '../constants/site';
import { useCatalog } from '../context/CatalogContext';
import { ProductPhoto } from './ProductPhoto';

const MAX_SUGGESTIONS = 5;

interface SearchBarProps {
  initialQuery?: string;
  /** "compact" is the slim bar in the site header; its suggestions open wider than the bar. */
  size?: 'hero' | 'compact';
  /** In the search sheet of phones and tablets: focused at once, and the sheet sliding away is the page transition. */
  inSheet?: boolean;
}

export function SearchBar({ initialQuery = '', size = 'hero', inSheet = false }: SearchBarProps) {
  const compact = size === 'compact';
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const listId = useId();
  const navigate = useNavigate();
  const { searchProducts } = useCatalog();

  const trimmed = query.trim();
  const results = searchProducts(trimmed);
  const suggestions = results.slice(0, MAX_SUGGESTIONS);
  const showPanel = isOpen && trimmed.length > 0;

  const goTo = (path: string) => {
    setIsOpen(false);
    setActiveIdx(-1);
    navigate(path, { viewTransition: !inSheet });
  };
  const seeAll = () => goTo(`/products?q=${encodeURIComponent(trimmed)}`);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (showPanel && suggestions[activeIdx]) goTo(`/products/${suggestions[activeIdx].id}`);
    else if (trimmed) seeAll();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIdx(-1);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && suggestions.length > 0) {
      e.preventDefault();
      setIsOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      // -1 is the text field itself
      setActiveIdx((idx) => ((idx + 1 + step + suggestions.length + 1) % (suggestions.length + 1)) - 1);
    }
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
      }}
      className="relative w-full text-left"
    >
      <div className={compact
        ? 'relative flex items-center w-full h-11 rounded-full bg-[#F1F3F6] overflow-hidden ring-2 ring-transparent hover:bg-white hover:ring-[#1A1A1A] focus-within:bg-white focus-within:ring-[#1A1A1A] transition-all'
        : 'relative flex items-center w-full h-14 md:h-16 rounded-full focus-within:shadow-xl bg-white overflow-hidden shadow-lg ring-2 ring-transparent hover:ring-[#1A1A1A] focus-within:ring-[#1A1A1A] transition-all'}>
        <div className={`grid place-items-center h-full shrink-0 ${compact ? 'w-11' : 'w-16'}`}>
          <Search className={`text-slate-400 ${compact ? 'w-4 h-4' : 'w-5 h-5'}`} aria-hidden />
        </div>
        <input
          autoFocus={inSheet}
          className={`h-full w-full outline-none bg-transparent text-gray-700 font-medium ${compact ? 'text-[16px] pr-4 tracking-normal normal-case' : 'text-base pr-6'}`}
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search products or codes"
          aria-label="Search products by name, code or category"
          role="combobox"
          aria-expanded={showPanel && suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIdx(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {showPanel && (
        <div className={`absolute top-full mt-2 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden text-[#1A1A1A] z-10 ${compact ? 'inset-x-0 xl:left-auto xl:w-[26rem]' : 'inset-x-0'}`}>
          {suggestions.length > 0 ? (
            <>
              <ul id={listId} role="listbox" aria-label="Matching products" className="max-h-[45vh] overflow-y-auto overscroll-contain py-2">
                {suggestions.map((product, idx) => (
                  <li
                    key={product.id}
                    id={`${listId}-${idx}`}
                    role="option"
                    aria-selected={idx === activeIdx}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => goTo(`/products/${product.id}`)}
                    className={`flex items-center gap-4 px-4 py-2 cursor-pointer transition-colors ${idx === activeIdx ? 'bg-slate-100' : ''}`}
                  >
                    <span className="photo-box w-14 h-14 shrink-0 bg-[#F5F5F5] rounded-xl p-1.5 flex items-center justify-center">
                      <ProductPhoto compact src={product.mainImage} alt="" className="max-w-full max-h-full object-contain" />
                    </span>
                    <span className="flex flex-col min-w-0">
                      <span className="font-bold text-sm md:text-base leading-snug">{product.name}</span>
                      {product.code && <span className="text-xs text-slate-500">Product Code: {product.code}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={seeAll}
                className="w-full px-4 py-3.5 border-t border-slate-100 text-sm font-bold text-primary hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {results.length === 1 ? 'See 1 result' : `See all ${results.length} results`} for “{trimmed}”
              </button>
            </>
          ) : (
            <p role="status" className="px-6 py-5 text-sm">
              No products found.{' '}
              <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">Message us</a>
              {' '}and we'll help.
            </p>
          )}
        </div>
      )}
    </form>
  );
}
