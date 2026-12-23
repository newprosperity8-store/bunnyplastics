import { cn } from '../lib/utils';

const Bone = ({ className }: { className: string }) => <div className={cn('skeleton', className)} />;

/**
 * The outline of the page being opened, shown only when its code takes a moment to arrive.
 * It covers the old page instead of replacing it, so the scroll position is still there on the way back.
 */
export function PageSkeleton({ pathname }: { pathname: string }) {
  return (
    <div role="status" className="page-skeleton fixed inset-0 z-45 bg-white overflow-hidden pt-28">
      <span className="sr-only">Loading page</span>
      <div aria-hidden>
        {/^\/products\/(?!category\/)/.test(pathname) ? <ProductSkeleton />
          : pathname.startsWith('/products') ? <GridSkeleton />
          : <StorySkeleton />}
      </div>
    </div>
  );
}

function GridSkeleton() {
  return (
    <>
      <Bone className="h-[38vh] md:h-[46vh] rounded-none" />
      <div className="container mx-auto px-6 md:px-12 xl:px-24 pt-16">
        <Bone className="h-14 w-56 md:w-80 mx-auto mb-16 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-6 md:gap-x-8 gap-y-12">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={cn('flex flex-col items-center', i === 3 && 'md:max-xl:hidden')}>
              <Bone className="w-full aspect-[235/270] rounded-3xl" />
              <Bone className="mt-7 h-7 w-2/3" />
              <Bone className="mt-3 h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="container mx-auto px-4 md:px-8 py-8 md:py-16">
      <Bone className="h-4 w-56 mb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 xl:gap-24">
        <div className="lg:col-span-5 space-y-6">
          <Bone className="h-9 w-44 rounded-full" />
          <Bone className="w-full aspect-square rounded-3xl" />
          <div className="grid grid-cols-3 gap-4 px-12">
            {Array.from({ length: 3 }, (_, i) => <Bone key={i} className="aspect-square rounded-2xl" />)}
          </div>
        </div>
        <div className="lg:col-span-7">
          <Bone className="h-4 w-36 mb-5" />
          <Bone className="h-14 w-4/5 mb-8 rounded-2xl" />
          {['w-2/5', 'w-3/5', 'w-1/2'].map((width) => <Bone key={width} className={cn('h-5 mb-4', width)} />)}
          <Bone className="h-24 w-full mt-10 mb-10 rounded-2xl" />
          <Bone className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

function StorySkeleton() {
  return (
    <>
      <Bone className="h-[46vh] md:h-[56vh] rounded-none" />
      <div className="container mx-auto px-6 md:px-12 xl:px-24 pt-16 flex flex-col items-center">
        <Bone className="h-12 w-64 md:w-96 mb-6 rounded-2xl" />
        <Bone className="h-4 w-full max-w-xl mb-3" />
        <Bone className="h-4 w-3/4 max-w-md mb-14" />
        <div className="w-full grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
          {Array.from({ length: 3 }, (_, i) => <Bone key={i} className={cn('aspect-4/3 rounded-3xl', i === 2 && 'max-md:hidden')} />)}
        </div>
      </div>
    </>
  );
}
