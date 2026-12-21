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
 */
export function ProductPhoto({ src, alt, compact, sizes, ...props }: ProductPhotoProps) {
  if (src) {
    // sizes and srcSet come before src, so the browser never starts on the wrong file
    return compact
      ? <img src={photoUrl(src, 400)} alt={alt} {...props} />
      : <img sizes={sizes} srcSet={photoSrcSet(src)} src={photoUrl(src, 800)} alt={alt} {...props} />;
  }

  return (
    <span className="flex flex-col items-center justify-center gap-2 text-center text-slate-500">
      <ImageIcon className={compact ? 'w-6 h-6' : 'w-10 h-10'} strokeWidth={1.5} aria-hidden />
      {!compact && <span className="text-xs md:text-sm font-semibold">Photo coming soon</span>}
    </span>
  );
}
