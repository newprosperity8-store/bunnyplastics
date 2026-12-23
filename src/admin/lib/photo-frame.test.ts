import sharp from 'sharp';
import { expect, it } from 'vitest';
import { PHOTO_WIDTHS } from '../../lib/photos';
import { framePhoto } from './photo-frame';

it('stores a tall photo as a square at exactly each photo width', async () => {
  const background = { r: 0, g: 0, b: 0, alpha: 0 };
  const product = { create: { width: 500, height: 1600, channels: 4 as const, background: '#884422' } };
  const photo = await sharp({ create: { width: 1200, height: 1800, channels: 4, background } })
    .composite([{ input: product, left: 350, top: 100 }]).png().toBuffer();

  const framed = await framePhoto(photo);
  for (const width of PHOTO_WIDTHS) {
    const { data, info } = await framed.clone().resize({ width, withoutEnlargement: true }).webp().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([width, width]);
    expect((await sharp(data).stats()).isOpaque).toBe(false);
  }
});
