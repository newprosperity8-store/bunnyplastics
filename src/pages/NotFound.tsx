import { data } from 'react-router';
import { Button } from '../components/ui/Button';
import { pageMeta } from '../lib/meta';

type Missing = 'Page' | 'Product' | 'Category';

// eslint-disable-next-line react-refresh/only-export-components
export const notFoundMeta = (what: Missing) => pageMeta({
  title: `${what} Not Found`,
  description: `Sorry, we couldn't find the ${what.toLowerCase()} you're looking for.`,
  path: '/',
  noindex: true,
});

export const loader = () => data(null, 404);

export const meta = () => notFoundMeta('Page');

export function NotFoundMessage({ what }: { what: Missing }) {
  return (
    <div className="container mx-auto px-4 py-32 text-center min-h-[60vh]">
      <h1 className="text-4xl font-bold mb-4">{what} Not Found</h1>
      <p className="mb-8">Sorry, we couldn't find the {what.toLowerCase()} you're looking for.</p>
      <Button href="/products">Browse Products</Button>
    </div>
  );
}

export default function NotFound() {
  return <NotFoundMessage what="Page" />;
}
