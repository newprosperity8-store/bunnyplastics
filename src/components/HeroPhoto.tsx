/** The banners in public/images/banners, each with a square version for phones. */
const BANNERS = {
  // Raise the version after replacing a banner in place, so browsers fetch the new file
  banner1: { widths: { 'banner1-1280': 1280, banner1: 1920 }, version: '' },
  banner2: { widths: { 'banner2-1280': 1280, banner2: 1920, 'banner2-2846': 2846 }, version: '?v=2' },
};

/** A page's full-width banner photo. It fills its section and loads before anything else. */
export function HeroPhoto({ name }: { name: keyof typeof BANNERS }) {
  const { widths, version } = BANNERS[name];
  const url = (file: string, type: 'avif' | 'webp') => `/images/banners/${file}.${type}${version}`;
  const srcSet = (type: 'avif' | 'webp') =>
    Object.entries(widths).map(([file, width]) => `${url(file, type)} ${width}w`).join(', ');
  const tall = '(max-aspect-ratio: 1/1)';

  return (
    <picture>
      <source media={tall} type="image/avif" srcSet={url(`${name}-portrait`, 'avif')} />
      <source media={tall} srcSet={url(`${name}-portrait`, 'webp')} />
      <source type="image/avif" srcSet={srcSet('avif')} sizes="100vw" />
      <img
        src={url(name, 'webp')}
        srcSet={srcSet('webp')}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 w-full h-full object-cover"
      />
    </picture>
  );
}
