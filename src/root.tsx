import type { ReactNode } from 'react';
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import type { Route } from './+types/root';
import bebasNeue from './fonts/bebas-neue-latin.woff2';
import quicksand from './fonts/quicksand-latin.woff2';
import { CONTACT, SITE_NAME } from './constants/site';
import { CatalogProvider } from './context/CatalogContext';
import { QuoteProvider } from './context/QuoteContext';
import { loadCatalog } from './lib/catalog.server';
import { BUSINESS } from './lib/schema';
import './index.css';

/**
 * Marks every photo once it has loaded (or failed), which ends its skeleton: see "photo-box" in index.css.
 * It runs before the page is drawn, so photos that finish before React starts are not missed.
 */
const MARK_LOADED_PHOTOS = `for (const event of ['load', 'error']) document.addEventListener(event, (e) => {
  if (e.target instanceof HTMLImageElement) e.target.setAttribute('data-loaded', '');
}, true);`;

export const loader = () => loadCatalog();

// The browser keeps the catalog while someone browses; a refresh gets the latest
export const shouldRevalidate = () => false;

// Vercel serves a saved copy for a minute, then refreshes it in the background
export const headers = () => ({
  'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400',
});

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-PH">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta httpEquiv="Content-Security-Policy" content="upgrade-insecure-requests" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" type="image/png" href="/icon-192.png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <Meta />
        {/* Facebook, Messenger and Twitter previews; the page's own title comes from Meta */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:locale" content="en_PH" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(BUSINESS) }} />
        {[quicksand, bebasNeue].map((font) => (
          <link key={font} rel="preload" href={font} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
        {/* Photos and the catalog come from here, so open the connection early */}
        <link rel="preconnect" href={import.meta.env.VITE_SUPABASE_URL} />
        <script dangerouslySetInnerHTML={{ __html: MARK_LOADED_PHOTOS }} />
        <noscript>
          <style>{'.photo-box::before, .photo-box::after { display: none !important } .photo-fade { opacity: 1 !important }'}</style>
        </noscript>
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <CatalogProvider data={loaderData}>
      <QuoteProvider>
        <Outlet />
      </QuoteProvider>
    </CatalogProvider>
  );
}

/** Shown when a page cannot load at all, for example when the database is unreachable. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="container mx-auto px-4 py-32 text-center min-h-screen">
      <title>{`Something went wrong | ${SITE_NAME}`}</title>
      <h1 className="text-4xl font-bold mb-4">Something went wrong</h1>
      <p className="mb-8">Please refresh the page. If it still doesn't work, message us and we'll help.</p>
      <a href={CONTACT.messenger} className="font-bold text-primary underline">Message us on Messenger</a>
    </main>
  );
}
