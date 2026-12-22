import type { ProductImage } from '../../lib/catalog';

/** A product's photo list and which one is the main photo. Changes return a new value. */
export interface PhotoSet {
  images: ProductImage[];
  mainImage: string;
}

/** A new photo goes last. A product with one colour gets it tagged straight away. */
export function addPhoto({ images, mainImage }: PhotoSet, src: string, productColors: string[]): PhotoSet {
  const colors = productColors.length === 1 ? [...productColors] : [];
  return { images: [...images, { src, colors }], mainImage: mainImage || src };
}

/** Swaps the file, keeping the old photo's place, colours and size. */
export function replacePhoto({ images, mainImage }: PhotoSet, oldSrc: string, newSrc: string): PhotoSet | null {
  if (!images.some((img) => img.src === oldSrc)) return null;
  return {
    images: images.map((img) => (img.src === oldSrc ? { ...img, src: newSrc } : img)),
    mainImage: mainImage === oldSrc ? newSrc : mainImage,
  };
}

/** Removes a photo. If it was the main photo, the next one takes over (or none). */
export function removePhoto({ images, mainImage }: PhotoSet, src: string): PhotoSet | null {
  if (!images.some((img) => img.src === src)) return null;
  const rest = images.filter((img) => img.src !== src);
  return { images: rest, mainImage: mainImage === src ? rest[0]?.src ?? '' : mainImage };
}

/**
 * A new order, tags and main photo sent from the browser. It may only rearrange the photos
 * the product already has, never add or point at other files.
 */
export function isValidArrangement(current: ProductImage[], next: PhotoSet): boolean {
  const have = current.map((img) => img.src).sort();
  const sent = next.images.map((img) => img.src).sort();
  const sameFiles = have.length === sent.length && have.every((src, i) => src === sent[i]);
  const mainOk = next.images.length === 0 ? next.mainImage === '' : sent.includes(next.mainImage);
  return sameFiles && mainOk;
}
