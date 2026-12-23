import { useEffect, useState } from 'react';
import { Check, ClipboardPlus } from 'lucide-react';
import { Link } from './ui/Link';
import { useQuote } from '../context/QuoteContext';
import { findPhoto, formatDimensions, photoAlt, type Product } from '../lib/catalog';
import { QTY_TIERS } from '../lib/quote';
import { ProductPhoto } from './ProductPhoto';

/** Which photo a card opens with: the same one on every visit, but varied across the grid. */
function defaultPhoto(product: Product) {
  const index = [...product.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % (product.images.length || 1);
  return product.images[index]?.src ?? product.mainImage;
}

/** A product in the catalog grid: photo, name, code and size, with a button that adds it to the quote straight away. */
export function ProductGridCard({ product, color }: { product: Product; color?: string }) {
  const { addToQuote } = useQuote();
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const photo = (color && findPhoto(product, color)) || defaultPhoto(product);
  const photoInfo = product.images.find(img => img.src === photo);
  const size = product.sizes.find(s => s.label === photoInfo?.size) ?? product.sizes[0];
  const sizeText = product.sizes.length > 1
    ? `${product.sizes.length} sizes, from ${formatDimensions(product.sizes[0])}`
    : size && formatDimensions(size);

  const quickAdd = () => {
    addToQuote({
      productId: product.id,
      name: product.name,
      code: size?.code ?? product.code ?? undefined,
      color: color ?? photoInfo?.colors[0] ?? product.colors[0],
      size: size?.label,
      qty: QTY_TIERS[0],
      image: photo,
    });
    setJustAdded(true);
  };

  return (
    <div className="group relative flex flex-col text-center">
      <Link to={`/products/${product.id}`} className="flex flex-col items-center">
        <div className="photo-box w-full aspect-[235/270] rounded-3xl bg-[#F1F3F6] flex items-center justify-center overflow-hidden">
          <ProductPhoto
            loading="lazy"
            src={photo}
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 28vw, (min-width: 640px) 44vw, 88vw"
            alt={photoAlt(product, photo)}
            className="w-4/5 h-4/5 object-contain mix-blend-multiply transition-transform duration-700 group-hover:scale-105"
          />
        </div>
        <h2 className="mt-6 md:mt-7 mb-1 text-2xl md:text-[1.75rem] leading-tight font-logo tracking-wide uppercase text-[#1A1A1A] transition-colors group-hover:text-primary">
          {product.name}
        </h2>
        {product.code && <p className="text-sm font-bold tracking-[0.12em] text-slate-600">{product.code}</p>}
        {sizeText && <p className="mt-0.5 text-sm text-slate-400">{sizeText}</p>}
      </Link>

      <button
        type="button"
        onClick={quickAdd}
        aria-label={`Add ${product.name} to quote`}
        title="Add to quote"
        className={`absolute top-3 right-3 md:top-4 md:right-4 w-11 h-11 md:w-12 md:h-12 rounded-full grid place-items-center cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.10)] transition-[background-color,color,box-shadow,transform] hover:shadow-[0_10px_24px_rgba(206,13,58,0.28)] hover:-translate-y-0.5 active:translate-y-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${justAdded ? 'bg-primary text-white' : 'bg-white text-[#1A1A1A] hover:bg-primary hover:text-white'}`}
      >
        <span className="relative w-5 h-5 md:w-6 md:h-6">
          <ClipboardPlus className={`absolute inset-0 w-full h-full transition-[opacity,transform] ${justAdded ? 'opacity-0 scale-50' : 'opacity-100 scale-100'}`} aria-hidden />
          <Check className={`absolute inset-0 w-full h-full transition-[opacity,transform] ${justAdded ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`} strokeWidth={2.5} aria-hidden />
        </span>
      </button>
    </div>
  );
}
