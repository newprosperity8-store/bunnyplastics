import type { ReactNode } from 'react';
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import type { Route } from './+types/root';
import { CONTACT, SITE_NAME, SITE_URL } from './constants/site';
import { CatalogProvider } from './context/CatalogContext';
import { QuoteProvider } from './context/QuoteContext';
import { loadCatalog } from './lib/catalog.server';
import './index.css';

const SHARE_IMAGE = `${SITE_URL}/images/banners/share-logo.jpg`;

const BUSINESS = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: SITE_NAME,
  description: 'Philippine manufacturer of plastic furniture and houseware since 1996.',
  url: `${SITE_URL}/`,
  image: SHARE_IMAGE,
  logo: `${SITE_URL}/images/brand/bunnylogo.webp`,
  foundingDate: '1996',
  email: CONTACT.email,
  telephone: ['+639175078886', '+63283638924'],
  address: {
    '@type': 'PostalAddress',
    streetAddress: '54B B. Serrano Street corner 7th Avenue',
    addressLocality: 'Caloocan City',
    addressRegion: 'Metro Manila',
    postalCode: '1400',
    addressCountry: 'PH',
  },
  sameAs: [CONTACT.facebook, CONTACT.instagram.href],
};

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
        <meta property="og:image" content={SHARE_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(BUSINESS) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Quicksand:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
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
