import { Button } from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFound({ what = 'Page' }: { what?: 'Page' | 'Product' }) {
  usePageMeta({
    title: `${what} Not Found`,
    description: `Sorry, we couldn't find the ${what.toLowerCase()} you're looking for.`,
    noindex: true,
  });

  return (
    <div className="container mx-auto px-4 py-32 text-center min-h-[60vh]">
      <h1 className="text-4xl font-bold mb-4">{what} Not Found</h1>
      <p className="mb-8">Sorry, we couldn't find the {what.toLowerCase()} you're looking for.</p>
      <Button href="/products">Browse Products</Button>
    </div>
  );
}
