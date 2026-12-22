import { useState } from 'react';
import type { ComponentProps } from 'react';
import { useSearchParams } from 'react-router';
import type { Route } from './+types/ProductsHub';
import { CategoryIcon } from '../components/CategoryIcon';
import { ProductGridCard } from '../components/ProductGridCard';
import { SearchBar } from '../components/SearchBar';
import { COLOR_MAP } from '../constants/colors';
import { CONTACT } from '../constants/site';
import { useCatalog } from '../context/CatalogContext';
import { createCatalog, type Catalog } from '../lib/catalog';
import { pageMeta } from '../lib/meta';

/** The address decides what is shown, so links, the back button and sharing all work. No category means all products. */
const readAddress = (params: URLSearchParams, { categories }: Catalog) => ({
  query: params.get('q')?.trim() ?? '',
  category: categories.find(c => c.id === params.get('category')) ?? null,
});

export const meta: Route.MetaFunction = ({ location, matches }) => {
  const catalog = createCatalog(matches[0].loaderData);
  const { query, category } = readAddress(new URLSearchParams(location.search), catalog);
  if (query) {
    return pageMeta({ title: `Search: ${query}`, description: `Bunny products matching "${query}".`, path: '/products', noindex: true });
  }
  if (!category) {
    return pageMeta({
      title: 'Plastic Furniture & Houseware Philippines: Wholesale & Bulk',
      description: 'Every Bunny product: plastic chairs, tables, drawers, dish cabinets, storage boxes and basins, made in the Philippines since 1996. Request a wholesale or bulk quote.',
      path: '/products',
    });
  }
  return pageMeta({
    title: `Plastic ${category.name} Philippines: Wholesale & Bulk`,
    description: `Factory-direct plastic ${category.name.toLowerCase()} from Bunny, a Philippine manufacturer since 1996. See sizes and colors, and request a wholesale or bulk quote.`,
    path: `/products?category=${category.id}`,
  });
};

export default function ProductsHub() {
  const catalog = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedColor, setSelectedColor] = useState('All Colors');
  const [isColorDropdownOpen, setIsColorDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'A-Z' | 'Z-A'>('A-Z');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);

  const { query, category } = readAddress(searchParams, catalog);
  const listedProducts = query
    ? catalog.searchProducts(query)
    : category ? catalog.productsIn(category.id) : catalog.products;
  const tabs = [{ id: 'all', name: 'All' }, ...catalog.categories];
  const availableColors = ['All Colors', ...[...new Set(listedProducts.flatMap(p => p.colors))].sort()];
  // The chosen color may not exist in a newly opened category or search
  const activeColor = availableColors.includes(selectedColor) ? selectedColor : 'All Colors';
  const filteredProducts = listedProducts
    .filter(p => activeColor === 'All Colors' || p.colors.includes(activeColor))
    .sort((a, b) => sortBy === 'A-Z' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));

  return (
    <div className="flex flex-col w-full bg-white min-h-screen">

      
      {/* Hero Section */}
      <section 
        className="relative w-full min-h-[50vh] md:min-h-[60vh] flex flex-col items-center justify-center pt-20 -mt-20"
      >
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/images/banners/banner2-portrait.webp" />
          <img
            src="/images/banners/banner2.webp"
            srcSet="/images/banners/banner2-1280.webp 1280w, /images/banners/banner2.webp 1920w"
            sizes="100vw"
            alt=""
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </picture>
        {/* Above the category bar, so search results are not covered by it */}
        <div className="flex flex-col items-center relative z-45 w-full text-center mt-10">
          <div aria-hidden className="text-[4.5rem] sm:text-[8rem] md:text-[11rem] leading-[0.8] font-logo text-white tracking-wide -mb-4 md:-mb-10 relative z-0">BUNNY</div>
          
          <div className="w-full max-w-xl px-6 relative z-10">
            <SearchBar key={query} initialQuery={query} />
          </div>
        </div>
      </section>

      {/* Top Categories Navigation */}
      <div className="w-full border-b border-slate-200 pt-6 pb-0 overflow-x-auto scrollbar-none relative z-40 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-start md:justify-center gap-6 md:gap-12 overflow-x-auto scrollbar-none pb-2 px-2">
            {tabs.map((cat) => {
              const isActive = !query && (category?.id ?? 'all') === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setSearchParams(cat.id === 'all' ? {} : { category: cat.id }, { preventScrollReset: true }); setSelectedColor('All Colors'); }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 flex flex-col items-center justify-center gap-2 pb-3 border-b-2 transition-colors cursor-pointer ${isActive ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-slate-400 hover:text-[#1A1A1A]'}`}
                >
                  <CategoryIcon id={cat.id} className="w-8 h-8 md:w-9 md:h-9" />
                  <span className="text-[11px] md:text-xs font-bold uppercase tracking-widest text-center whitespace-nowrap">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>



      {/* Main Content Area */}
      <div className="container mx-auto px-6 md:px-12 xl:px-24 py-16">

        
        {/* Header row */}
        <div className="flex flex-col items-center justify-center mb-6 gap-2">
          {!query && <CategoryIcon id={category?.id ?? 'all'} className="w-12 h-12 md:w-16 md:h-16 text-[#1A1A1A]" />}

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-logo tracking-widest text-[#1A1A1A] uppercase text-center mt-4 wrap-anywhere">
            {query ? `Results for “${query}”` : category?.name ?? 'All Products'}
          </h1>
        </div>


      {/* Filters Bar */}
      <div className="w-full py-4 mb-16 bg-white hidden md:block z-30 relative">
        <div className="container mx-auto px-6 md:px-12 xl:px-24">
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-[#1A1A1A] font-medium">
            
            {/* Color Filter */}
            <div className="flex items-center gap-2 relative">
              <button
                type="button"
                aria-expanded={isColorDropdownOpen}
                className="flex items-center gap-2 cursor-pointer group"
                onClick={() => setIsColorDropdownOpen(!isColorDropdownOpen)}
              >
                <span>{activeColor === 'All Colors' ? 'Choose Colors' : `Color: ${activeColor}`}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 group-hover:text-[#1A1A1A] transition-transform ${isColorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isColorDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsColorDropdownOpen(false)}></div>
                  <div className="absolute top-full right-0 md:left-0 md:right-auto mt-3 w-[320px] md:w-100 bg-white border border-slate-100 shadow-xl rounded-2xl p-5 z-50">
                    <h4 className="text-base font-bold text-[#1A1A1A] mb-4">Colors</h4>
                    <div className="flex flex-wrap gap-2.5">
                      {availableColors.map(color => (
                        <button
                          key={color}
                          onClick={() => {
                            setSelectedColor(color);
                            setIsColorDropdownOpen(false);
                          }}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold transition-all ${activeColor === color ? 'bg-slate-100 ring-1 ring-slate-200 shadow-sm' : 'bg-[#f4f5f7] hover:bg-slate-100 text-slate-700'}`}
                        >
                          {color !== 'All Colors' && (
                            <div 
                              className="w-3.5 h-3.5 rounded-full shadow-inner ring-1 ring-black/5" 
                              style={{ background: COLOR_MAP[color] || '#e5e7eb' }} 
                            />
                          )}
                          {color === 'All Colors' ? 'Any Colors' : color}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <div className="h-6 w-px bg-slate-200"></div>
            
            {/* Sort Filter */}
            <div className="flex items-center gap-2 relative">
              <button
                type="button"
                aria-expanded={isSortDropdownOpen}
                className="flex items-center gap-2 cursor-pointer group"
                onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
              >
                <span className="text-[#1A1A1A]">Sort: Model ({sortBy})</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 group-hover:text-[#1A1A1A] transition-transform ${isSortDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isSortDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsSortDropdownOpen(false)}></div>
                  <div className="absolute top-full right-0 mt-3 w-50 bg-white border border-slate-100 shadow-xl rounded-xl py-2 z-50">
                    <button
                      onClick={() => { setSortBy('A-Z'); setIsSortDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm font-medium transition-colors ${sortBy === 'A-Z' ? 'bg-slate-50 text-[#1A1A1A]' : 'text-slate-500 hover:bg-slate-50 hover:text-[#1A1A1A]'}`}
                    >
                      Model (A-Z)
                    </button>
                    <button
                      onClick={() => { setSortBy('Z-A'); setIsSortDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm font-medium transition-colors ${sortBy === 'Z-A' ? 'bg-slate-50 text-[#1A1A1A]' : 'text-slate-500 hover:bg-slate-50 hover:text-[#1A1A1A]'}`}
                    >
                      Model (Z-A)
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>



        {filteredProducts.length === 0 && (
          <p className="text-center text-lg">
            No products found.{' '}
            <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">Message us</a>
            {' '}and we'll help.
          </p>
        )}

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-6 md:gap-x-8 gap-y-12 md:gap-y-16">
          {filteredProducts.map(product => (
            <ProductGridCard key={product.id} product={product} color={activeColor === 'All Colors' ? undefined : activeColor} />
          ))}
        </div>

      </div>

    </div>
  );
}

function ChevronDown(props: ComponentProps<'svg'>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
