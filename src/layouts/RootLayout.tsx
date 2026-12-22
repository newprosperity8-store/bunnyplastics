import { Outlet, Link, useLocation } from 'react-router';
import { Menu, X, ClipboardList, ArrowRight, Megaphone, Search } from 'lucide-react';
import { useState, useEffect, type ReactNode } from 'react';
import { CONTACT } from '../constants/site';
import { useQuote } from '../context/QuoteContext';
import { QuoteDrawer } from '../components/QuoteDrawer';
import { SearchBar } from '../components/SearchBar';
import { Button } from '../components/ui/Button';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

/** Instagram's colored app icon, to sit beside the colored Facebook one. */
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden>
    <defs>
      <radialGradient id="instagram-glow" cx="0.3" cy="1.07" r="1.2">
        <stop offset="0" stopColor="#fdf497" />
        <stop offset="0.1" stopColor="#fdf497" />
        <stop offset="0.5" stopColor="#fd5949" />
        <stop offset="0.68" stopColor="#d6249f" />
        <stop offset="1" stopColor="#285AEB" />
      </radialGradient>
    </defs>
    <rect width="24" height="24" rx="6" fill="url(#instagram-glow)" />
    <rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#fff" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.8" />
    <circle cx="16.3" cy="7.7" r="1" fill="#fff" />
  </svg>
);

export default function RootLayout() {
  return <SiteChrome><Outlet /></SiteChrome>;
}

/** Site header, footer and quote drawer around a page. Also used for 404s outside this layout. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const location = useLocation();
  // Remembers the page the menu was opened on, so moving to another page closes it
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const isMobileMenuOpen = menuOpenOn === location.pathname;
  const setIsMobileMenuOpen = (isOpen: boolean) => setMenuOpenOn(isOpen ? location.pathname : null);
  const { quoteCount, setIsQuoteOpen, isQuoteOpen } = useQuote();
  // Same idea for the search sheet on small screens: any navigation, even to a new search, closes it
  const [searchOpenOn, setSearchOpenOn] = useState<string | null>(null);
  const isSearchOpen = searchOpenOn === location.key;

  useEffect(() => {
    if (!isSearchOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') setSearchOpenOn(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isSearchOpen]);

  useEffect(() => {
    if (isMobileMenuOpen || isQuoteOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen, isQuoteOpen]);

  const isQuotePage = location.pathname === '/quote';
  const isWhiteBgPage = location.pathname.startsWith('/resellers') || location.pathname.startsWith('/products') || location.pathname.startsWith('/about');

  return (
    <div className={`min-h-screen flex flex-col relative ${isWhiteBgPage ? 'bg-white' : 'bg-background'}`}>
      <style>{`
        .notch {
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 140px;
          height: 110px;
          background-color: white;
          border-bottom-left-radius: 70px;
          border-bottom-right-radius: 70px;
          z-index: -1;
        }
        .notch::before, .notch::after {
          content: '';
          position: absolute;
          top: 0;
          width: 30px;
          height: 30px;
          background-color: transparent;
        }
        .notch::before {
          left: -30px;
          border-top-right-radius: 30px;
          box-shadow: 15px -15px 0 0 white;
        }
        .notch::after {
          right: -30px;
          border-top-left-radius: 30px;
          box-shadow: -15px -15px 0 0 white;
        }
      `}</style>

      {!isQuotePage && (
        <>
          <header className="sticky top-0 z-50 w-full flex flex-col">
            {/* Announcement Strip */}
            <div className="w-full bg-primary text-white py-2 flex items-center justify-center text-[10px] md:text-xs font-bold tracking-widest uppercase relative z-50">
              <Megaphone size={14} className="mr-2 inline-block" />
              <span>
                We're looking for resellers{' '}
                <Link to="/resellers" className="underline hover:text-slate-200 transition-colors">
                  Apply Here
                </Link>
              </span>
            </div>
            <div className="w-full bg-white h-20 relative flex items-center justify-between px-6 md:px-12 xl:px-24">
              
              {/* The Notch Background */}
              <div className="notch hidden md:block"></div>

              {/* Universal Left Navigation (Hamburger Menu) */}
              <div className="flex-1 flex justify-start items-center">
                <button 
                  className="min-h-11 min-w-11 flex items-center gap-3 text-foreground hover:text-primary transition-colors group cursor-pointer"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="Open Menu"
                >
                  <Menu className="w-6 h-6 md:w-7 md:h-7" strokeWidth={2.5} />
                  <span className="hidden md:block text-sm font-bold tracking-widest uppercase mt-1">Menu</span>
                </button>
              </div>

              {/* Logo inside the notch */}
              <div className="shrink-0 flex flex-col justify-center items-center absolute left-1/2 -translate-x-1/2 top-0 h-27.5 w-35 pointer-events-auto z-10 pt-2 pb-4">
                <Link to="/" className="w-full h-full flex items-center justify-center">
                  <img src="/images/brand/bunnylogo.webp" alt="BunnyPlastics Logo" className="h-full w-auto max-w-full object-contain mix-blend-multiply rounded-full" />
                </Link>
              </div>

              {/* Universal Right Navigation (Quote) */}
              <div className="flex flex-1 items-center justify-end gap-2 md:gap-6 xl:gap-8">
                <div className="hidden lg:block w-56 xl:w-72">
                  <SearchBar size="compact" />
                </div>
                <button
                  onClick={() => setSearchOpenOn(location.key)}
                  className="lg:hidden min-h-11 min-w-11 grid place-items-center text-foreground hover:text-primary transition-colors cursor-pointer"
                  aria-label="Search products"
                  aria-expanded={isSearchOpen}
                >
                  <Search className="w-6 h-6 md:w-7 md:h-7" />
                </button>
                <button 
                  onClick={() => setIsQuoteOpen(true)} 
                  className="relative p-2 text-foreground hover:text-primary transition-colors cursor-pointer group flex items-center gap-3"
                  aria-label="Open quote list"
                >
                  <span className="hidden md:block text-sm font-bold tracking-widest uppercase mt-1">Quote</span>
                  <div className="relative">
                    <ClipboardList className="w-6 h-6 md:w-7 md:h-7" />
                    {quoteCount > 0 && (
                      <span className="absolute top-0 right-0 transform translate-x-1 -translate-y-1 bg-primary text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
                        {quoteCount}
                      </span>
                    )}
                  </div>
                </button>
              </div>
            </div>
          </header>

          {/* Search sheet for phones and tablets: slides down over the header */}
          <div
            className={`lg:hidden fixed inset-0 bg-black/50 z-90 transition-opacity ${isSearchOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setSearchOpenOn(null)}
          />
          <div
            role="dialog"
            aria-label="Search products"
            aria-hidden={!isSearchOpen}
            inert={!isSearchOpen}
            className={`lg:hidden fixed top-0 inset-x-0 z-100 bg-white shadow-2xl rounded-b-[2rem] px-5 pt-6 pb-7 transition-transform duration-500 ${isSearchOpen ? 'translate-y-0' : '-translate-y-full'}`}
          >
            <div className="max-w-xl mx-auto flex items-center gap-3">
              <div className="flex-1">
                {isSearchOpen && <SearchBar size="compact" autoFocus />}
              </div>
              <button
                onClick={() => setSearchOpenOn(null)}
                className="min-h-11 min-w-11 grid place-items-center text-slate-400 hover:text-primary transition-colors cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-7 h-7" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Menu Backdrop */}
          <div 
            className={`fixed inset-0 bg-black/60 z-90 transition-opacity ${
              isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Side Drawer Menu */}
          <div 
            className={`fixed top-0 left-0 h-full w-[85vw] max-w-100 bg-white z-100 shadow-2xl flex flex-col px-8 md:px-10 py-10 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            {/* Close Button */}
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-8 right-6 md:right-8 text-slate-400 hover:text-primary transition-colors p-2 cursor-pointer z-50"
              aria-label="Close menu"
            >
              <X className="w-8 h-8 pointer-events-none" strokeWidth={1.5} />
            </button>

            {/* Centered Content Wrapper */}
            <div className="flex-1 flex flex-col justify-center mb-8">
              {/* Header */}
              <div className="flex justify-center items-center mb-12 relative">
                <div className="flex items-center gap-3">
                  <img src="/images/brand/bunnylogo.webp" alt="BunnyPlastics Logo" className="h-12 w-auto mix-blend-multiply" />
                  <span className="text-3xl font-logo tracking-widest uppercase text-foreground">Menu</span>
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="flex flex-col gap-8 items-center text-center">
                {[
                  { path: '/', label: 'HOME' },
                  { path: '/products', label: 'PRODUCTS' },
                  { path: '/about', label: 'ABOUT US' },
                  { path: '/resellers', label: 'RESELLERS' }
                ].map((item, i) => (
                  <Link 
                    key={item.path} 
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="relative text-2xl md:text-3xl font-bold text-foreground uppercase tracking-widest hover:text-primary flex items-center group w-max transition-all duration-500"
                    style={{
                      transitionDelay: isMobileMenuOpen ? `${i * 50 + 100}ms` : '0ms',
                      opacity: isMobileMenuOpen ? 1 : 0,
                      transform: isMobileMenuOpen ? 'translateX(0)' : 'translateX(-10px)'
                    }}
                  >
                    <span className="absolute -left-6 md:-left-8 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 ease-out text-primary flex items-center">
                      <ArrowRight className="w-6 h-6 md:w-8 md:h-8" strokeWidth={3} />
                    </span>
                    <span className="transform transition-transform duration-300 ease-out group-hover:translate-x-3 md:group-hover:translate-x-4">
                      {item.label}
                    </span>
                  </Link>
                ))}
              </nav>
            </div>

            {/* Menu Footer CTA */}
            <div className="mt-auto w-full">
              <div className="bg-[#1A1A1A] rounded-2xl p-6 relative overflow-hidden w-full h-40 flex flex-col justify-center group shadow-lg">
                <div className="relative z-10 w-3/4">
                  <h4 className="text-2xl font-logo text-white leading-none mb-2 tracking-wide uppercase drop-shadow-md">
                    Interested in Reselling?
                  </h4>
                  <Link 
                    to="/resellers" 
                    className="text-white text-[10px] sm:text-xs font-bold uppercase tracking-widest hover:text-primary flex items-center mt-3 w-max transition-colors"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Apply Now <ArrowRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
                {/* Image */}
                <div className="absolute -right-8 -bottom-4 h-[130%] w-3/5 z-0 pointer-events-none">
                  <img src="/images/gallery/mega-bunny-white.webp" alt="White Cabinet" className="w-full h-full object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]" />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {isQuotePage && (
        <header className="w-full bg-white h-20 flex items-center justify-center px-4">
           <Link to="/">
             <img src="/images/brand/bunnylogo.webp" alt="BunnyPlastics Logo" className="h-12 object-contain mix-blend-multiply" />
           </Link>
        </header>
      )}

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <footer className="relative bg-[#1A1A1A] pt-32 pb-12 mt-32 text-white rounded-t-[40px] md:rounded-t-[80px]">
        {/* Popping out logo */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 aspect-square bg-white rounded-full flex items-center justify-center p-2 shadow-2xl">
          <Link to="/" className="w-full h-full flex items-center justify-center rounded-full overflow-hidden">
            <img src="/images/brand/bunnylogo.webp" alt="BunnyPlastics Logo" className="w-full h-full object-contain rounded-full" />
          </Link>
        </div>

        <div className="container mx-auto px-6 md:px-12 xl:px-24">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-0">
            {/* Left Column */}
            <div className="flex flex-col items-center lg:items-start text-center lg:text-left h-full lg:border-r border-white/20 lg:pr-8 xl:pr-16 py-4">
              <div className="flex flex-col items-center lg:items-start gap-6 font-logo text-2xl md:text-3xl tracking-widest uppercase mb-12">
                <Link to="/" className="hover:text-primary transition-colors">Home</Link>
                <Link to="/products" className="hover:text-primary transition-colors">Products</Link>
                <Link to="/about" className="hover:text-primary transition-colors">About Us</Link>
                <Link to="/resellers" className="hover:text-primary transition-colors">Become a Reseller</Link>
              </div>
              <div className="mt-auto flex flex-col items-center lg:items-start gap-3">
                <h4 className="font-sans text-sm font-bold tracking-widest uppercase text-white">Contact Us</h4>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
                  Let's work together. Become a reseller, get a wholesale quote, or have your own plastic product made. Message us today!
                </p>
                <div className="flex flex-col items-center lg:items-start gap-1 text-sm text-slate-300">
                  <a href={CONTACT.messenger} target="_blank" rel="noopener noreferrer" className="py-1 flex items-center gap-2.5 hover:text-white transition-colors">
                    <img src="/images/icons/facebook_icon.webp" alt="" className="w-6 h-6 object-contain" />
                    Facebook Messenger
                  </a>
                  <a href={CONTACT.instagram.href} target="_blank" rel="noopener noreferrer" className="py-1 flex items-center gap-2.5 hover:text-white transition-colors">
                    <InstagramIcon />
                    Instagram {CONTACT.instagram.label}
                  </a>
                  <a href={CONTACT.mobile.href} className="py-1 hover:text-white transition-colors">Mobile: {CONTACT.mobile.label}</a>
                  <a href={CONTACT.landline.href} className="py-1 hover:text-white transition-colors">Landline: {CONTACT.landline.label}</a>
                  <a href={`mailto:${CONTACT.email}`} className="py-1 hover:text-white transition-colors">Email: {CONTACT.email}</a>
                </div>
              </div>
            </div>

            {/* Middle Column */}
            <div className="flex flex-col items-center justify-center h-full lg:px-8 xl:px-16 text-center py-4">
              <h3 className="text-4xl md:text-5xl font-logo mb-4 tracking-wide">Ready to get started?</h3>
              <p className="text-slate-300 mb-10 max-w-sm mx-auto leading-relaxed">
                Register your store today and gain access to exclusive reseller benefits and new products!
              </p>
              <div className="flex justify-center w-full max-w-sm mx-auto">
                <Button href="/resellers" className="w-full uppercase tracking-wider group text-sm whitespace-nowrap">
                  APPLY NOW <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>

            {/* Right Column */}
            <div className="flex flex-col items-center lg:items-end text-center lg:text-right h-full lg:border-l border-white/20 lg:pl-8 xl:pl-16 py-4">
              <a 
                href="https://maps.google.com/?q=54B+B.+Serrano+Street+corner+7th+Avenue,+Caloocan+City+1400,+Metro+Manila,+Philippines" 
                target="_blank" 
                rel="noopener noreferrer"
                className="block relative w-72 max-w-full h-48 rounded-3xl overflow-hidden shadow-lg group border-2 border-white/10 hover:border-primary transition-all mb-8"
              >
                 <iframe 
                   title="Map to Bunny Plastics in Caloocan City"
                   src="https://maps.google.com/maps?q=54B%20B.%20Serrano%20Street%20corner%207th%20Avenue,%20Caloocan%20City,%20Philippines&t=m&z=15&output=embed&iwloc=near" 
                   width="100%" 
                   height="100%" 
                   style={{ border: 0 }} 
                   allowFullScreen={false} 
                   loading="lazy" 
                   referrerPolicy="no-referrer-when-downgrade"
                   className="pointer-events-none scale-125 origin-center"
                 ></iframe>
                 <div className="absolute inset-0 bg-[#1A1A1A]/30 group-hover:bg-transparent transition-colors"></div>
              </a>

              <div className="mt-auto flex flex-col items-center lg:items-end gap-3 text-slate-300 font-medium">
                <h4 className="font-logo text-2xl md:text-3xl tracking-widest uppercase text-white">Visit Us At:</h4>
                <div className="text-center lg:text-right leading-relaxed max-w-70">
                  <p>54B B. Serrano Street corner 7th Avenue, Caloocan City 1400, Metro Manila, Philippines</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <QuoteDrawer />
      <Analytics />
      <SpeedInsights />
    </div>
  );
}
