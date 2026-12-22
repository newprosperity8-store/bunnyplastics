import { PHOTO_WIDTHS } from '../../lib/photos';

/** The stored files of one photo, e.g. "chairs-101/p-1a2b-400.webp", in PHOTO_WIDTHS order. */
export const photoFileNames = (name: string) => PHOTO_WIDTHS.map((width) => `${name}-${width}.webp`);
