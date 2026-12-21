/** Every product photo is stored at these widths, as `<name>-<width>.webp`. */
export const PHOTO_WIDTHS = [400, 800, 1600] as const;

export const photoUrl = (name: string, width: (typeof PHOTO_WIDTHS)[number]) =>
  `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/product-images/${name}-${width}.webp`;

export const photoSrcSet = (name: string) =>
  PHOTO_WIDTHS.map((width) => `${photoUrl(name, width)} ${width}w`).join(', ');
