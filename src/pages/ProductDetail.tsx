import { useState, type FormEvent, type ReactNode } from 'react';
import { data } from 'react-router';
import type { Route } from './+types/ProductDetail';
import { ChevronDown, ChevronLeft, ChevronRight, ClipboardPlus } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductPhoto } from '../components/ProductPhoto';
import { QuantityPicker } from '../components/QuantityPicker';
import { SwipeRow } from '../components/SwipeRow';
import { Button } from '../components/ui/Button';
import { Link } from '../components/ui/Link';
import { COLOR_MAP } from '../constants/colors';
import { CONTACT } from '../constants/site';
import { useCatalog } from '../context/CatalogContext';
import { useQuote } from '../context/QuoteContext';
import { findPhoto, formatDimensions, photoAlt, type Product, type ProductSize } from '../lib/catalog';
import { loadCatalog } from '../lib/catalog.server';
import { QTY_TIERS } from '../lib/quote';
import { pageMeta } from '../lib/meta';
import { breadcrumbs, productDetails } from '../lib/schema';
import { formatUnits } from '../utils/quoteEmail';
import { NotFoundMessage, notFoundMeta } from './NotFound';

/** Only sets the status, so unknown products answer with a real 404. The page reads the shared catalog. */
export async function loader({ params }: Route.LoaderArgs) {
  const { products } = await loadCatalog();
  return data(null, products.some(p => p.id === params.id) ? 200 : 404);
}

// Inside the site the catalog is already loaded, so opening a product needs no server trip
export const clientLoader = () => null;

export const meta: Route.MetaFunction = ({ params, matches }) => {
  const { products, categories } = matches[0].loaderData;
  const product = products.find(p => p.id === params.id);
  if (!product) return notFoundMeta('Product');
  const category = categories.find(c => c.id === product.category)?.name ?? product.category;
  return pageMeta({
    title: `${product.name}${product.code ? ` ${product.code}` : ''}: Wholesale Philippines`,
    description: `${product.intro}${product.sizes.length === 1 ? ` ${formatDimensions(product.sizes[0])}.` : ''} Request a wholesale or bulk quote from Bunny.`,
    path: `/products/${product.id}`,
    // Products without a photo keep the Bunny logo as their preview
    image: product.mainImage ? { path: `/share/${product.id}.jpg`, alt: photoAlt(product, product.mainImage) } : undefined,
    schema: [
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: category, path: `/products/category/${product.category}` },
        { name: product.name, path: `/products/${product.id}` },
      ]),
      productDetails(product, category),
    ],
  });
};

export default function ProductDetail({ params }: Route.ComponentProps) {
  const product = useCatalog().getProduct(params.id);

  // The key gives every product a fresh page, so no photo or color carries over from the last one
  return product ? <ProductView key={product.id} product={product} /> : <NotFoundMessage what="Product" />;
}

function ProductView({ product }: { product: Product }) {
  const mainPhoto = product.images.find(img => img.src === product.mainImage);
  const [selectedColor, setSelectedColor] = useState(mainPhoto?.colors[0] ?? product.colors[0]);
  const [selectedSize, setSelectedSize] = useState(mainPhoto?.size ?? product.sizes[0]?.label);
  const [pickedImage, setPickedImage] = useState<string | null>(null);
  const [qty, setQty] = useState<number | string>(QTY_TIERS[0]);
  const [thumbnailStartIndex, setThumbnailStartIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });
  const { addToQuote } = useQuote();
  const { categoryName, productsIn } = useCatalog();

  const category = categoryName(product.category);
  const size = product.sizes.find(s => s.label === selectedSize);
  const hasSizeChoice = product.sizes.some(s => s.label);
  const code = size?.code ?? product.code ?? undefined;
  const matchingPhoto = selectedColor ? findPhoto(product, selectedColor, selectedSize) : product.mainImage;
  const activeImage = pickedImage ?? matchingPhoto ?? product.mainImage;
  const colorHasNoPhoto = activeImage !== '' && !pickedImage && !matchingPhoto;

  const handleAddToQuote = () => {
    addToQuote({
      productId: product.id,
      name: product.name,
      code,
      color: selectedColor,
      size: selectedSize,
      qty,
      image: matchingPhoto ?? product.mainImage
    });
  };

  const emailInquiry = () => {
    const subject = `Inquiry regarding ${product.name}`;
    const codeStr = code ? ` (Product Code: ${code})` : '';
    const sizeStr = selectedSize ? `\n- Size: ${selectedSize}` : '';
    const colorStr = selectedColor ? `\n- Color: ${selectedColor}` : '';
    const qtyStr = `\n- Quantity: ${formatUnits(qty)}`;
    const body = `Hi BunnyPlastics Team,\n\nI am interested in inquiring about ${product.name}${codeStr}.${colorStr}${sizeStr}${qtyStr}\n\nPlease reply with product availability, pricing, and ordering instructions.\n\nThank you!`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // The browser first checks that a custom quantity has a number; then the button pressed decides what happens
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (action === 'email') emailInquiry();
    else handleAddToQuote();
  };

  const relatedProducts = productsIn(product.category)
    .filter(p => p.id !== product.id)
    .slice(0, 4);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100));
    setMousePosition({ x, y });
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 md:py-16 min-h-screen">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-500 font-medium">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link to="/" className="inline-block py-2 hover:text-primary transition-colors">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link to={`/products/category/${product.category}`} className="inline-block py-2 hover:text-primary transition-colors">{category}</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-[#1A1A1A] font-semibold">{product.name}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 xl:gap-24 items-start">
        {/* Product Images */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <Link to={`/products/category/${product.category}`} className="inline-flex items-center justify-center px-6 py-2 border border-[#1A1A1A] rounded-full text-[#1A1A1A] font-bold text-[10px] md:text-xs tracking-widest uppercase hover:bg-primary hover:border-primary hover:text-white transition-colors group w-max">
            <ChevronLeft className="mr-2 w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            BACK TO PRODUCTS
          </Link>
          <div 
            className={`photo-box aspect-square bg-white rounded-3xl shadow-sm border border-slate-100 p-8 md:p-12 lg:p-16 flex items-center justify-center overflow-hidden group ${!activeImage ? '' : isZooming ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
            onClick={() => setIsZooming(!isZooming && activeImage !== '')}
            onMouseLeave={() => setIsZooming(false)}
            onMouseMove={handleMouseMove}
          >
            <ProductPhoto 
              src={activeImage} 
              sizes={isZooming ? '100vw' : '(min-width: 1024px) 35vw, 80vw'}
              fetchPriority="high"
              alt={photoAlt(product, activeImage)}
              className="w-full h-full object-contain mix-blend-multiply"
              style={{
                transform: isZooming ? 'scale(2.5)' : 'scale(1)',
                transformOrigin: `${mousePosition.x}% ${mousePosition.y}%`,
                transition: isZooming ? 'none' : 'transform 0.5s var(--ease-premium)'
              }}
            />
          </div>
          
          {colorHasNoPhoto && (
            <p className="text-sm text-slate-500 text-center">Photo may show a different color.</p>
          )}

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setThumbnailStartIndex(Math.max(0, thumbnailStartIndex - 1))}
                disabled={thumbnailStartIndex === 0}
                aria-label="Previous photos"
                className="p-2 rounded-full border border-slate-200 bg-white shadow-sm hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-5 h-5 text-slate-700" />
              </button>
              
              <div className="flex-1 grid grid-cols-3 gap-4">
                {product.images.slice(thumbnailStartIndex, thumbnailStartIndex + 3).map(({ src: img }, idx) => (
                  <button 
                    key={thumbnailStartIndex + idx}
                    onClick={() => setPickedImage(img)}
                    className={`photo-box aspect-square bg-white rounded-2xl shadow-sm border p-2 flex items-center justify-center transition-all ${activeImage === img ? 'border-[#1A1A1A] ring-2 ring-[#1A1A1A]/20' : 'border-slate-100 hover:border-slate-300'}`}
                  >
                    <ProductPhoto compact loading="lazy" src={img} alt={`${product.name} thumbnail ${thumbnailStartIndex + idx + 1}`} className="w-full h-full object-contain mix-blend-multiply" />
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setThumbnailStartIndex(Math.min(product.images.length - 3, thumbnailStartIndex + 1))}
                disabled={thumbnailStartIndex >= product.images.length - 3}
                aria-label="Next photos"
                className="p-2 rounded-full border border-slate-200 bg-white shadow-sm hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-5 h-5 text-slate-700" />
              </button>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="min-w-0 flex flex-col pt-4 lg:pt-0 lg:col-span-7">
          <div className="mb-2">
             <span className="text-sm font-semibold text-slate-600">Bunny® · Since 1996</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-logo mb-6 text-[#1A1A1A] tracking-wide">{product.name}</h1>

          <dl className="mb-8 grid grid-cols-[auto_1fr] gap-x-8 md:gap-x-12 gap-y-3 text-base md:text-lg">
            {code && <SpecRow label="Product Code">{code}</SpecRow>}
            {size && <SpecRow label="Dimensions">{formatDimensions(size)}</SpecRow>}
            {size?.capacity && <SpecRow label="Capacity">{size.capacity}</SpecRow>}
            <SpecRow label="Category">
              <Link to={`/products/category/${product.category}`} className="inline-block py-1 -my-1 hover:text-primary transition-colors">{category}</Link>
            </SpecRow>
          </dl>

          <div className="mb-10 text-slate-600 text-base md:text-lg leading-relaxed flex flex-col gap-8">
            {product.intro && <p>{product.intro}</p>}
            {(product.features.length > 0 || product.sizes.length > 1) && (
              <div className="border-y border-slate-200 divide-y divide-slate-200">
                {product.features.length > 0 && (
                  <Fold title="Key Features" defaultOpen>
                    <ul className="list-disc pl-6 flex flex-col gap-1.5">
                      {product.features.map(feature => <li key={feature}>{feature}</li>)}
                    </ul>
                  </Fold>
                )}
                {product.sizes.length > 1 && (
                  <Fold title="Detailed Product Dimensions">
                    <SizesTable sizes={product.sizes} />
                  </Fold>
                )}
              </div>
            )}
          </div>

          {/* Sizes */}
          {hasSizeChoice && (
            <div className="mb-8">
              <h2 className="text-sm font-bold text-[#1A1A1A] mb-4">Size</h2>
              <div className="flex flex-wrap gap-3">
                {product.sizes.map(({ label }) => (
                  <button
                    key={label}
                    onClick={() => { setSelectedSize(label); setPickedImage(null); }}
                    aria-pressed={selectedSize === label}
                    className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all border cursor-pointer ${selectedSize === label ? 'border-slate-400 bg-slate-50 text-[#1A1A1A] shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mb-10">
              <h2 className="text-sm font-bold text-[#1A1A1A] mb-4">Color</h2>
              <div className="flex flex-wrap gap-3">
                {product.colors.map(color => (
                  <button
                    key={color}
                    onClick={() => { setSelectedColor(color); setPickedImage(null); }}
                    aria-pressed={selectedColor === color}
                    className={`cursor-pointer flex items-center gap-2.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${selectedColor === color ? 'ring-2 ring-slate-400 bg-white shadow-sm' : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700'}`}
                  >
                    <div 
                      className="w-4 h-4 rounded-full shadow-inner ring-1 ring-black/5" 
                      style={{ background: COLOR_MAP[color] || '#e5e7eb' }} 
                    />
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
          {/* Quantity Options */}
          <div className="mb-12">
            <h2 className="text-sm font-bold text-[#1A1A1A] mb-4">Quantity</h2>
            <QuantityPicker size="large" qty={qty} productName={product.name} onChange={setQty} />
          </div>

          {/* Action Row */}
          <div className="flex flex-col gap-4 mb-12">
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                type="submit"
                value="quote"
                size="lg" 
                className="flex-1 shadow-md text-lg h-14 bg-primary hover:bg-primary/90 text-white rounded-full flex items-center justify-center gap-2 cursor-pointer"
              >
                <ClipboardPlus className="w-5 h-5" />
                Add to Quote
              </Button>
            </div>
            <Button 
              type="submit"
              value="email"
              size="lg" 
              variant="outline" 
              className="w-full text-lg h-14 rounded-full border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Contact Us
            </Button>
          </div>
          </form>
        </div>
      </div>

      {/* You May Also Like Section */}
      {relatedProducts.length > 0 && (
        <div className="mt-24 md:mt-32">
          <div className="flex flex-col items-center mb-16 text-center">
            <h2 className="text-4xl md:text-5xl font-logo text-[#1A1A1A] mb-4 uppercase">Explore More {category}</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Discover our wide range of durable, stylish, and high-quality {category.toLowerCase()} perfect for any setting.
            </p>
          </div>
          
          <SwipeRow label="products" className="[--gutter:1rem] md:[--gutter:2rem] lg:mx-0 lg:px-0 lg:grid lg:grid-cols-4 lg:gap-5" controlsClassName="lg:hidden">
            {relatedProducts.map(related => <ProductCard key={related.id} product={related} />)}
          </SwipeRow>

          <div className="flex justify-center mt-12">
            <Link to={`/products/category/${product.category}`} className="inline-flex items-center justify-center px-8 py-3 border-2 border-[#1A1A1A] rounded-full text-[#1A1A1A] font-bold text-xs tracking-widest uppercase hover:bg-primary hover:border-primary hover:text-white transition-colors group">
              View All {category}
              <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function SpecRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-bold text-[#1A1A1A]">{label}:</dt>
      <dd className="text-slate-600">{children}</dd>
    </>
  );
}

/** A heading that opens and closes the details under it. */
function Fold({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group">
      <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <h2 className="text-lg md:text-xl font-bold text-[#1A1A1A]">{title}</h2>
        <ChevronDown className="w-5 h-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

/** Every size in one table. */
function SizesTable({ sizes }: { sizes: ProductSize[] }) {
  const hasCapacity = sizes.some(s => s.capacity);
  return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm md:text-base">
          <thead>
            <tr className="border-b border-slate-200 text-[#1A1A1A]">
              <th className="font-bold py-3 pr-6">Size</th>
              <th className="font-bold py-3 pr-6">Product Code</th>
              {hasCapacity && <th className="font-bold py-3 pr-6">Capacity</th>}
              <th className="font-bold py-3">Dimensions</th>
            </tr>
          </thead>
          <tbody>
            {sizes.map((s, i) => (
              <tr key={s.label ?? i} className="border-b border-slate-100 last:border-0">
                <td className="py-3 pr-6 font-bold text-slate-700 whitespace-nowrap">{s.label ?? '—'}</td>
                <td className="py-3 pr-6 whitespace-nowrap">{s.code ?? '—'}</td>
                {hasCapacity && <td className="py-3 pr-6 whitespace-nowrap">{s.capacity ?? '—'}</td>}
                <td className="py-3">{formatDimensions(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );
}
