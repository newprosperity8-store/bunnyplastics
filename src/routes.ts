import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';
import { readAdminPath } from './admin/admin-path';

const admin = (file: string) => `admin/routes/${file}`;

export default [
  layout('layouts/RootLayout.tsx', [
    index('pages/Home.tsx'),
    route('products', 'pages/ProductsHub.tsx'),
    route('products/category/:category', 'pages/ProductsHub.tsx', { id: 'category' }),
    route('products/:id', 'pages/ProductDetail.tsx'),
    route('about', 'pages/About.tsx'),
    route('resellers', 'pages/Resellers.tsx'),
    route('*', 'pages/NotFound.tsx'),
  ]),
  route('sitemap.xml', 'routes/sitemap.ts'),
  route('share/:file', 'routes/share-image.ts'),
  route('reseller-pass', 'routes/reseller-pass.ts'),

  // Admin panel at a secret address. Anyone not signed in as the admin gets the public 404.
  route(readAdminPath(), admin('AdminRoot.tsx'), [
    route('login', admin('Login.tsx')),
    route('logout', admin('Logout.ts')),
    layout(admin('AdminGuard.tsx'), [
      index(admin('Dashboard.tsx')),
      route('products', admin('Products.tsx')),
      route('products/new', admin('ProductEdit.tsx'), { id: 'admin-product-new' }),
      route('products/:id', admin('ProductEdit.tsx')),
      route('products/:id/photos', admin('ProductPhotos.tsx')),
    ]),
    // Upload steps answer with plain JSON; the route checks the admin itself
    route('products/:id/photos/upload', admin('PhotoUpload.ts')),
  ]),
] satisfies RouteConfig;
