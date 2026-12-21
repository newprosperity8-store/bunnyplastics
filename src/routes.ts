import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  layout('layouts/RootLayout.tsx', [
    index('pages/Home.tsx'),
    route('products', 'pages/ProductsHub.tsx'),
    route('products/:id', 'pages/ProductDetail.tsx'),
    route('about', 'pages/About.tsx'),
    route('resellers', 'pages/Resellers.tsx'),
    route('*', 'pages/NotFound.tsx'),
  ]),
  route('sitemap.xml', 'routes/sitemap.ts'),
] satisfies RouteConfig;
