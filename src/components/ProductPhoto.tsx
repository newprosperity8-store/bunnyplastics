import type { ImgHTMLAttributes } from 'react';
import { ImageIcon } from 'lucide-react';
import { photoSrcSet, photoUrl } from '../lib/photos';

interface ProductPhotoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'srcSet'> {
  /** Small spots: loads the smallest photo, and shows the placeholder as an icon only. */
  compact?: boolean;
}

/**
 * The product photo, or a placeholder for products whose photo has not arrived yet.
 * `src` is the photo's name in storage; `sizes` tells the browser which width to load.
 * Put it straight inside a "photo-box" and that box shows a skeleton until the photo is in.
 */
export function ProductPhoto({ src, alt, compact, sizes, ...props }: ProductPhotoProps) {
  if (src) {
    // Every photo is square, so the browser can reserve its space. A new photo gets a new element, so its
    // skeleton starts over. The script in root.tsx marks loaded photos before React runs, hence suppressHydrationWarning.
    const shared = { alt, width: 800, height: 800, decoding: 'async', suppressHydrationWarning: true, ...props } as const;
    // sizes and srcSet come before src, so the browser never starts on the wrong file
    return compact
      ? <img key={src} {...shared} src={photoUrl(src, 400)} />
      : <img key={src} {...shared} sizes={sizes} srcSet={photoSrcSet(src)} src={photoUrl(src, 800)} />;
  }

  return (
    <span className="flex flex-col items-center justify-center gap-2 text-center text-slate-500">
      <ImageIcon className={compact ? 'w-6 h-6' : 'w-10 h-10'} strokeWidth={1.5} aria-hidden />
      {!compact && <span className="text-xs md:text-sm font-semibold">Photo coming soon</span>}
    </span>
  );
}
