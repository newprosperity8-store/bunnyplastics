import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { useCatalog } from '../context/CatalogContext';
import { photoAlt, type Product } from '../lib/catalog';
import { ProductPhoto } from './ProductPhoto';

export function ProductCard({ product, image = product.mainImage }: { product: Product; image?: string }) {
  const { categoryName } = useCatalog();

  return (
    <Link to={`/products/${product.id}`} className="group w-[82vw] sm:w-auto sm:min-w-72 lg:min-w-0 shrink-0 snap-center snap-always bg-white rounded-[2.5rem] p-4 flex flex-col items-center overflow-hidden relative shadow-sm aspect-4/5 transition-all duration-300 border-2 border-transparent hover:border-primary">
      <div className="w-full min-h-0 bg-[#F5F5F5] rounded-3xl grow flex items-center justify-center mb-4 overflow-hidden relative transition-all duration-300">
        <ProductPhoto
          loading="lazy"
          src={image}
          sizes="(min-width: 1024px) 20vw, 62vw"
          alt={photoAlt(product, image)}
          className="object-contain w-3/4 h-3/4 transition-transform duration-500 group-hover:scale-110"
        />
      </div>
      <div className="w-full flex flex-col items-start px-2 pb-2">
        <h3 className="text-xl md:text-2xl font-logo tracking-widest text-[#1A1A1A] mb-1 uppercase leading-tight">{product.name}</h3>
        {product.code && <p className="text-xs font-bold text-slate-500 mb-1">Product Code: {product.code}</p>}
        <p className="text-xs md:text-sm text-slate-500">{categoryName(product.category)}</p>
        <div className="w-full overflow-hidden transition-all duration-300 ease-in-out max-h-0 opacity-0 mt-0 group-hover:max-h-16 group-hover:opacity-100 group-hover:mt-4">
          <div className="w-full bg-transparent border-2 border-[#1A1A1A] text-[#1A1A1A] py-2.5 rounded-full font-bold uppercase tracking-widest text-xs hover:bg-primary hover:border-primary hover:text-white transition-colors flex items-center justify-center gap-2 group/btn">
            View Details
            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>
    </Link>
  );
}
