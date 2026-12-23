import sharp from 'sharp';
import type { Route } from './+types/share-image';
import { loadCatalog } from '../lib/catalog.server';
import { photoUrl } from '../lib/photos';

const WIDTH = 1200;
const HEIGHT = 630;

/** /share/<product id>.jpg: the product on white, for Facebook and Messenger previews, which need a JPG. */
export async function loader({ params }: Route.LoaderArgs) {
  const { products } = await loadCatalog();
  const product = products.find((p) => `${p.id}.jpg` === params.file);
  if (!product?.mainImage) return new Response('Not found', { status: 404 });

  const photo = await fetch(photoUrl(product.mainImage, 800));
  if (!photo.ok) return new Response('Photo unavailable', { status: 502 });

  const preview = await sharp(await photo.arrayBuffer())
    .resize({ width: WIDTH - 120, height: HEIGHT - 60, fit: 'inside' })
    .toBuffer();
  const jpg = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: '#ffffff' } })
    .composite([{ input: preview, gravity: 'centre' }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000' },
  });
}
