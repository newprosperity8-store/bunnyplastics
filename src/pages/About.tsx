import { Link } from '../components/ui/Link';
import { ArrowRight } from 'lucide-react';
import { pageMeta } from '../lib/meta';

export const meta = () => pageMeta({
  title: 'About Us: Philippine Plastic Manufacturer Since 1996',
  description: 'Bunny has made durable plastic furniture and houseware for Filipino homes since 1996, from our base in Caloocan City, Metro Manila.',
  path: '/about',
});

export default function About() {
  return (
    <div className="flex flex-col w-full bg-white min-h-screen overflow-hidden">
      {/* Wrapper for Red Background */}
      <div className="w-full bg-primary relative pt-10">
        {/* Our History Section */}
        <section className="relative w-full pb-16 md:pb-24">
          <div className="container mx-auto px-6 md:px-12 xl:px-24">
            
            {/* Giant Title */}
            <div className="w-full flex justify-center relative z-10 overflow-visible pointer-events-none">
              <h1 className="text-[3.5rem] sm:text-[5rem] md:text-[7rem] lg:text-[8rem] xl:text-[10rem] font-logo text-white leading-[0.8] tracking-tighter uppercase whitespace-nowrap">
                ABOUT US
              </h1>
            </div>
          </div>

          {/* Scattered Polaroid Gallery */}
          <div className="w-full relative pb-4 md:pb-8 flex justify-center items-center -space-x-4 sm:-space-x-6 md:-space-x-10 lg:-space-x-14 z-40 -mt-1 sm:-mt-2 md:-mt-3 lg:-mt-4">
            {[
              { src: '/images/gallery/rattan-chair-890-black.webp', rotate: '-rotate-12', translateY: 'translate-y-10 md:translate-y-16', zIndex: 'z-10' },
              { src: '/images/gallery/storage-box-111-transparent-red.webp', rotate: 'rotate-12', translateY: '-translate-y-2 md:-translate-y-4', zIndex: 'z-20' },
              { src: '/images/gallery/rattan-chair-890-orange.webp', rotate: '-rotate-6', translateY: 'translate-y-6 md:translate-y-8', zIndex: 'z-30' },
              { src: '/images/gallery/drawer-with-keys-18000-aqua.webp', rotate: 'rotate-3', translateY: '-translate-y-4 md:-translate-y-6', zIndex: 'z-40' },
              { src: '/images/gallery/platinum-dish-organizer-0088-blue.webp', rotate: '-rotate-6', translateY: 'translate-y-0 md:translate-y-2', zIndex: 'z-30' },
              { src: '/images/gallery/rattan-chair-890-green.webp', rotate: 'rotate-12', translateY: 'translate-y-8 md:translate-y-12', zIndex: 'z-20' },
              { src: '/images/gallery/rattan-chair-890-red.webp', rotate: '-rotate-6', translateY: 'translate-y-2 md:translate-y-4', zIndex: 'z-10' },
            ].map((item, index) => (
              <div 
                key={index}
                className={`w-16 sm:w-24 md:w-36 lg:w-48 bg-white p-1 sm:p-1.5 md:p-2 pb-4 sm:pb-6 md:pb-10 border border-[#E5E5E5] shrink-0 ${item.rotate} ${item.translateY} ${item.zIndex}`}
              >
                <div className="photo-box w-full aspect-square bg-[#F5F2F0] flex items-center justify-center overflow-hidden">
                  <img src={item.src} alt="" suppressHydrationWarning className="w-[90%] h-auto object-contain" />
                </div>
              </div>
            ))}
          </div>

          {/* WAVY SVG BOTTOM CUTOUT */}
          <div className="absolute bottom-0 left-0 w-full leading-none z-20 pointer-events-none">
            <svg viewBox="0 0 1440 160" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto block transform translate-y-px">
              <path fill="#ffffff" fillOpacity="1" d="M0,96L48,106.7C96,117,192,139,288,128C384,117,480,75,576,64C672,53,768,75,864,90.7C960,107,1056,117,1152,106.7C1248,96,1344,64,1392,48L1440,32L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
            </svg>
          </div>
        </section>
      </div>

      {/* New NextSpace / Offer Section */}
      <section className="relative w-full bg-white pt-12 pb-24 md:pt-16 md:pb-32 px-6 md:px-12 xl:px-24">
        <div className="container mx-auto">
          {/* Bottom part: What We Offer (Moved to Top) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-24 items-start mb-32">
            <div className="lg:col-span-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 block">Our Mission</span>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-logo text-[#1A1A1A] leading-tight">What We<br/>Offer</h2>
            </div>
            <div className="lg:col-span-8 flex flex-col gap-6 pt-2">
              <p className="text-xl md:text-2xl font-medium text-[#1A1A1A] leading-relaxed max-w-3xl">
                Three decades later, our mission remains the same: to uplift the standard of daily living through dependable, proudly local plastic products made to last. Because every Filipino home deserves the best, and that's exactly what Bunny is here for. That's what making homes happy means to us.
              </p>
            </div>
          </div>

          {/* Top part: Text & Collage (Moved to Bottom) */}
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="lg:w-1/3">
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-medium text-[#1A1A1A] leading-snug font-sans tracking-tight">
                Since 1996, Bunny creates durable, thoughtfully designed plastic products that turn every Filipino house into an organized, beautiful home.
              </h2>
            </div>
            <div className="lg:w-2/3 w-full">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-8 w-full">
                <div className="photo-box rounded-4xl overflow-hidden shadow-lg aspect-4/3 border border-slate-100 hover:shadow-2xl transition-all">
                  <img loading="lazy" suppressHydrationWarning width={960} height={1280} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 90vw" srcSet="/images/factory/factory1-640.webp 640w, /images/factory/factory1.webp 960w" src="/images/factory/factory1.webp" alt="Bunny Plastics factory in the Philippines, photo 1" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="photo-box rounded-4xl overflow-hidden shadow-lg aspect-4/3 border border-slate-100 hover:shadow-2xl transition-all">
                  <img loading="lazy" suppressHydrationWarning width={960} height={1280} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 90vw" srcSet="/images/factory/factory2-640.webp 640w, /images/factory/factory2.webp 960w" src="/images/factory/factory2.webp" alt="Bunny Plastics factory in the Philippines, photo 2" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="photo-box rounded-4xl overflow-hidden shadow-lg aspect-4/3 border border-slate-100 hover:shadow-2xl transition-all">
                  <img loading="lazy" suppressHydrationWarning width={960} height={1280} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 90vw" srcSet="/images/factory/factory3-640.webp 640w, /images/factory/factory3.webp 960w" src="/images/factory/factory3.webp" alt="Bunny Plastics factory in the Philippines, photo 3" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                </div>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="bg-[#1A1A1A] rounded-[2.5rem] w-full relative mt-32 md:mt-48 overflow-hidden md:overflow-visible">
            {/* Desktop-Only Bursting Images on the Right */}
            <div 
              className="absolute inset-0 pointer-events-none hidden md:block"
              style={{ clipPath: 'inset(-100% -100% 0 -100% round 0 0 2.5rem 2.5rem)' }}
            >
              <div className="absolute bottom-0 right-0 w-full h-full flex justify-end items-end">
                 <div className="flex items-end -mr-10 md:-mr-16 translate-y-24 md:translate-y-40">
                    <img 
                      loading="lazy"
                      src="/images/gallery/mega-bunny-brown.webp" width={375} height={666} 
                      alt="Mega Bunny Brown" 
                      className="w-56 sm:w-72 md:w-80 lg:w-104 drop-shadow-2xl z-10 -mr-32 sm:-mr-40 md:-mr-56 lg:-mr-72" 
                    />
                    <img loading="lazy" 
                      src="/images/gallery/mega-bunny-white.webp" width={375} height={666} 
                      alt="Mega Bunny White" 
                      className="w-64 sm:w-80 md:w-96 lg:w-120 drop-shadow-2xl z-20" 
                    />
                  </div>
              </div>
            </div>

            {/* Mobile-Only Wardrobes (Centered in Mobile View) */}
            <div className="flex md:hidden w-full pt-8 justify-center items-center">
              <div className="flex items-end justify-center -mb-4">
                <img loading="lazy" 
                  src="/images/gallery/mega-bunny-brown.webp" width={375} height={666} 
                  alt="Mega Bunny Brown" 
                  className="w-32 sm:w-40 h-auto drop-shadow-xl z-10 -mr-14" 
                />
                <img loading="lazy" 
                  src="/images/gallery/mega-bunny-white.webp" width={375} height={666} 
                  alt="Mega Bunny White" 
                  className="w-36 sm:w-44 h-auto drop-shadow-xl z-20" 
                />
              </div>
            </div>

            {/* Content */}
            <div className="p-8 md:p-16 flex flex-col md:flex-row items-center justify-between relative z-10">
              <div className="md:w-1/2 flex flex-col items-center md:items-start text-center md:text-left">
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-logo text-white mb-4">Umasenso Kasama ang Bunny!</h2>
                <p className="text-white mb-8 max-w-md text-sm md:text-base leading-relaxed">
                  Maging Bunny reseller ngayon, and let's make every Filipino home happy, one Bunny product at a time.
                </p>
                <Link 
                  to="/resellers"
                  className="inline-flex items-center justify-center px-8 py-3 bg-white text-[#1A1A1A] rounded-full font-bold text-sm tracking-widest uppercase hover:bg-slate-200 transition-colors group cursor-pointer"
                >
                  Apply Now
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>

              <div className="hidden md:block md:w-1/2 w-full h-64 md:h-auto"></div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
