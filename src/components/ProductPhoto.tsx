import type { ImgHTMLAttributes } from 'react';
import { ImageIcon } from 'lucide-react';

interface ProductPhotoProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Icon only, for spots too small for text. */
  compact?: boolean;
}

/** The product photo, or a placeholder for products whose photo has not arrived yet. */
export function ProductPhoto({ src, alt, compact, ...props }: ProductPhotoProps) {
  if (src) return <img src={src} alt={alt} {...props} />;

  return (
    <span className="flex flex-col items-center justify-center gap-2 text-center text-slate-500">
      <ImageIcon className={compact ? 'w-6 h-6' : 'w-10 h-10'} strokeWidth={1.5} aria-hidden />
      {!compact && <span className="text-xs md:text-sm font-semibold">Photo coming soon</span>}
    </span>
  );
}
