import Image from 'next/image';
import { MARQUEE_ITEMS } from '@/features/brand/catalog';

export function BrandHero() {
  return (
    <section className="relative pt-24 pb-12 sm:pt-26 lg:pt-24 lg:pb-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 space-y-6 lg:pt-8">
            <p
              className="soraia-fade-up text-xs font-medium uppercase tracking-[0.22em] text-[#9c4e2e]"
              style={{ animationDelay: '50ms' }}
            >
              Autumn Edition · Studio Batch 14
            </p>
            <h1
              className="soraia-fade-up soraia-serif text-5xl font-normal leading-[1.03] tracking-[-0.02em] text-[#1c1814] sm:text-6xl xl:text-[72px]"
              style={{ animationDelay: '130ms' }}
            >
              Quiet objects for the{' '}
              <span className="italic text-[#7c4d35]">modern table.</span>
            </h1>
            <p
              className="soraia-fade-up max-w-md text-sm leading-relaxed text-[#5c5349] sm:text-[15px]"
              style={{ animationDelay: '210ms' }}
            >
              Wheel-thrown stoneware finished in matte mineral glazes. Shaped in small
              batches for unhurried meals and enduring architectural warmth.
            </p>
            <div
              className="soraia-fade-up flex flex-wrap items-center gap-3 pt-2"
              style={{ animationDelay: '290ms' }}
            >
              <a href="#collection" className="soraia-btn-primary">
                Shop Collection
              </a>
              <a href="#craft" className="soraia-btn-ghost">
                Our Craft
              </a>
            </div>
          </div>

          <div
            className="soraia-fade-up lg:col-span-6"
            style={{ animationDelay: '140ms' }}
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#dfd6c8] bg-[#ebe4d8] sm:aspect-[5/4] lg:aspect-auto lg:h-[min(560px,calc(100svh-12rem))]">
              <Image
                src="/brand/hero-tableware.jpg"
                alt="Soraia matte ivory stoneware tableware on raw linen in morning sunlight"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-bottom"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10 overflow-hidden border-y border-[#dfd6c8] bg-[#fbf9f5] py-3.5 lg:mt-12">
        <div className="soraia-marquee text-xs font-medium uppercase tracking-[0.2em] text-[#655b50]">
          {MARQUEE_ITEMS.map((item) => (
            <span key={item.id} className="flex items-center gap-6 whitespace-nowrap">
              <span>{item.label}</span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#9c4e2e]" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
