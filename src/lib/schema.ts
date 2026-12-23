import { CONTACT, SITE_NAME, SITE_URL } from '../constants/site';
import { formatDimensions, photoAlt, type Product } from './catalog';
import { photoUrl } from './photos';

/** Structured data (schema.org): tells search engines what each page is about. */

const BUSINESS_ID = `${SITE_URL}/#business`;

/** The company itself, on every page. */
export const BUSINESS = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'LocalBusiness',
      '@id': BUSINESS_ID,
      name: SITE_NAME,
      description: 'Philippine manufacturer of plastic furniture and houseware since 1996.',
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/images/banners/share-logo.jpg`,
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
      areaServed: { '@type': 'Country', name: 'Philippines' },
      sameAs: [CONTACT.facebook, CONTACT.instagram.href],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: 'en-PH',
      publisher: { '@id': BUSINESS_ID },
    },
  ],
};

/** The trail shown in search results instead of the bare address. */
export const breadcrumbs = (steps: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(({ name, path }, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: SITE_URL + path,
  })),
});

export const productList = (name: string, products: Product[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  numberOfItems: products.length,
  itemListElement: products.map((product, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: product.name,
    url: `${SITE_URL}/products/${product.id}`,
  })),
});

/** No offer, because the site shows no prices: buyers ask for a quote. */
export const productDetails = (product: Product, categoryName: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.name,
  description: product.intro || undefined,
  sku: product.code ?? undefined,
  url: `${SITE_URL}/products/${product.id}`,
  category: categoryName,
  brand: { '@type': 'Brand', name: 'Bunny' },
  manufacturer: { '@id': BUSINESS_ID },
  material: 'Plastic',
  color: product.colors.length > 0 ? product.colors.join(', ') : undefined,
  size: product.sizes.length > 0
    ? product.sizes.map((size) => [size.label, formatDimensions(size)].filter(Boolean).join(': '))
    : undefined,
  image: product.images.map(({ src }) => ({
    '@type': 'ImageObject',
    contentUrl: photoUrl(src, 1600),
    caption: photoAlt(product, src),
  })),
});
