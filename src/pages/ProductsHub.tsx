import { useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { data, redirect, useSearchParams } from 'react-router';
import type { Route } from './+types/ProductsHub';
import { CategoryIcon } from '../components/CategoryIcon';
import { CategoryTabs } from '../components/CategoryTabs';
import { HeroPhoto } from '../components/HeroPhoto';
import { ProductGridCard } from '../components/ProductGridCard';
import { SearchBar } from '../components/SearchBar';
import { categoryText } from '../constants/categories';
import { COLOR_MAP } from '../constants/colors';
import { CONTACT } from '../constants/site';
import { useCatalog } from '../context/CatalogContext';
import { createCatalog, type Category } from '../lib/catalog';
import { loadCatalog } from '../lib/catalog.server';
import { pageMeta } from '../lib/meta';
import { breadcrumbs, productList } from '../lib/schema';
import { useFadeOnChange } from '../lib/useFadeOnChange';
import { NotFoundMessage, notFoundMeta } from './NotFound';

/** Sets the status of unknown categories to a real 404, and forwards the old ?category= addresses. */
export async function loader({ request, params }: Route.LoaderArgs) {
  const { products } = await loadCatalog();
  const hasProducts = (category: string) => products.some((p) => p.category === category);
  if (params.category !== undefined) return data(null, hasProducts(params.category) ? 200 : 404);

  const oldCategory = new URL(request.url).searchParams.get('category');
  if (oldCategory !== null) throw redirect(hasProducts(oldCategory) ? `/products/category/${oldCategory}` : '/products', 301);
  return null;
}

// Inside the site the catalog is already loaded, so changing category needs no server trip
export const clientLoader = () => null;

export const meta: Route.MetaFunction = ({ location, matches, params }) => {
  const { categories, productsIn } = createCatalog(matches[0].loaderData);
  const query = new URLSearchParams(location.search).get('q')?.trim();
  if (query) {
    return pageMeta({ title: `Search: ${query}`, description: `Bunny products matching "${query}".`, path: '/products', noindex: true });
  }
  if (params.category === undefined) {
    return pageMeta({
      title: 'Plastic Furniture & Houseware Philippines: Wholesale & Bulk',
      description: 'Every Bunny product: plastic chairs, tables, drawers, dish cabinets, storage boxes and basins, made in the Philippines since 1996. Request a wholesale quote.',
      path: '/products',
      schema: [breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }])],
    });
  }
  const category = categories.find((c) => c.id === params.category);
  if (!category) return notFoundMeta('Category');
  const { title, intro } = categoryText(category);
  const path = `/products/category/${category.id}`;
  return pageMeta({
    title,
    description: intro,
    path,
    schema: [
      breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }, { name: category.name, path }]),
      productList(category.name, productsIn(category.id)),
    ],
  });
};

export default function ProductsHub({ params }: Route.ComponentProps) {
  const { categories } = useCatalog();
  const category = categories.find((c) => c.id === params.category);
  return params.category !== undefined && !category
    ? <NotFoundMessage what="Category" />
    : <ProductList category={category} />;
}

/** The address decides what is shown, so links, the back button and sharing all work. No category means all products. */
function ProductList({ category }: { category?: Category }) {
  const catalog = useCatalog();
  const [searchParams] = useSearchParams();
  const [selectedColor, setSelectedColor] = useState('All Colors');
  const [isColorDropdownOpen, setIsColorDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'A-Z' | 'Z-A'>('A-Z');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);

  const query = searchParams.get('q')?.trim() ?? '';
  const listedProducts = query
    ? catalog.searchProducts(query)
    : category ? catalog.productsIn(category.id) : catalog.products;
  const tabs = [
    { id: 'all', name: 'All', path: '/products' },
    ...catalog.categories.map(({ id, name }) => ({ id, name, path: `/products/category/${id}` })),
  ];
  const availableColors = ['All Colors', ...[...new Set(listedProducts.flatMap(p => p.colors))].sort()];
  // The chosen color may not exist in a newly opened category or search
  const activeColor = availableColors.includes(selectedColor) ? selectedColor : 'All Colors';
  const filteredProducts = listedProducts
    .filter(p => activeColor === 'All Colors' || p.colors.includes(activeColor))
    .sort((a, b) => sortBy === 'A-Z' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));

  const gridRef = useRef<HTMLDivElement>(null);
  useFadeOnChange(gridRef, [category?.id, query, activeColor, sortBy].join('|'));

  return (
    <div className="flex flex-col w-full bg-white min-h-screen">

      
      {/* Hero Section */}
      <section 
        className="relative w-full min-h-[50vh] md:min-h-[60vh] flex flex-col items-center justify-center pt-20 -mt-20"
      >
        <HeroPhoto name="banner2" />
        <div className="absolute inset-0 bg-black/40 pointer-events-none"></div>
        {/* Above the category bar, so search results are not covered by it */}
        <div className="flex flex-col items-center relative z-45 w-full text-center mt-10">
          <div aria-hidden className="text-[4.5rem] sm:text-[8rem] md:text-[11rem] leading-[0.8] font-logo text-white tracking-wide -mb-4 md:-mb-10 relative z-0">BUNNY</div>
          
          <div className="w-full max-w-xl px-6 relative z-10">
            <SearchBar key={query} initialQuery={query} />
          </div>
        </div>
      </section>

      {/* Top Categories Navigation */}
      <CategoryTabs
        tabs={tabs}
        activeId={query ? null : category?.id ?? 'all'}
        onSelect={() => setSelectedColor('All Colors')}
      />



      {/* Main Content Area */}
      <div className="container mx-auto px-6 md:px-12 xl:px-24 py-16">

        
        {/* Header row */}
        <div className="flex flex-col items-center justify-center mb-6 gap-2">
          {!query && <CategoryIcon id={category?.id ?? 'all'} className="w-12 h-12 md:w-16 md:h-16 text-[#1A1A1A]" />}

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-logo tracking-widest text-[#1A1A1A] uppercase text-center mt-4 wrap-anywhere">
            {query ? `Results for “${query}”` : category?.name ?? 'All Products'}
          </h1>
          {!query && category && (
            <p className="mt-3 max-w-2xl text-center text-sm md:text-base leading-relaxed text-slate-600">{categoryText(category).intro}</p>
          )}
        </div>


      {/* Filters Bar */}
      <div className="w-full py-4 mb-10 md:mb-16 bg-white z-30 relative">
        <div className="md:container mx-auto md:px-12 xl:px-24">
          {/* On phones both panels open across the full width of this row */}
          <div className="relative flex items-center justify-center gap-3 sm:gap-5 md:gap-6 text-sm text-[#1A1A1A] font-medium">
            
            {/* Color Filter */}
            <div className="flex items-center gap-2 md:relative">
              <button
                type="button"
                aria-expanded={isColorDropdownOpen}
                className="min-h-11 flex items-center gap-2 whitespace-nowrap cursor-pointer group"
                onClick={() => setIsColorDropdownOpen(!isColorDropdownOpen)}
              >
                <span>{activeColor === 'All Colors' ? 'Choose Colors' : `Color: ${activeColor}`}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 group-hover:text-[#1A1A1A] transition-transform ${isColorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isColorDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsColorDropdownOpen(false)}></div>
                  <div className="absolute top-full inset-x-0 md:right-auto mt-3 md:w-100 max-h-[60vh] overflow-y-auto bg-white border border-slate-100 shadow-xl rounded-2xl p-5 z-50">
                    <p className="text-base font-bold text-[#1A1A1A] mb-4">Colors</p>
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
            <div className="flex items-center gap-2 md:relative">
              <button
                type="button"
                aria-expanded={isSortDropdownOpen}
                className="min-h-11 flex items-center gap-2 whitespace-nowrap cursor-pointer group"
                onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
              >
                <span className="text-[#1A1A1A]">Sort: Model ({sortBy})</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 group-hover:text-[#1A1A1A] transition-transform ${isSortDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isSortDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsSortDropdownOpen(false)}></div>
                  <div className="absolute top-full inset-x-0 md:left-auto mt-3 md:w-50 bg-white border border-slate-100 shadow-xl rounded-xl py-2 z-50">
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
        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-6 md:gap-x-8 gap-y-12 md:gap-y-16">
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
