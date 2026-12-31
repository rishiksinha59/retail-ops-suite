'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { MARQUEE_ITEMS } from '@/features/brand/catalog';

export function BrandHero() {
  const prefersReduced = useReducedMotion();

  const ease = [0.22, 1, 0.36, 1] as const;
  const fadeUp = (delay: number) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.75, delay, ease },
        };

  return (
    <section className="relative pt-24 pb-16 sm:pt-28 lg:pt-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 space-y-6 pb-2">
            <motion.p
              {...fadeUp(0.05)}
              className="text-xs font-medium uppercase tracking-[0.22em] text-[#9c4e2e]"
            >
              Autumn Edition · Studio Batch 14
            </motion.p>
            <motion.h1
              {...fadeUp(0.14)}
              className="soraia-serif text-5xl font-normal leading-[1.03] tracking-[-0.02em] text-[#1c1814] sm:text-6xl xl:text-[72px]"
            >
              Quiet objects for the{' '}
              <span className="italic text-[#7c4d35]">modern table.</span>
            </motion.h1>
            <motion.p
              {...fadeUp(0.24)}
              className="max-w-md text-sm leading-relaxed text-[#5c5349] sm:text-[15px]"
            >
              Wheel-thrown stoneware finished in matte mineral glazes. Shaped in small
              batches for unhurried meals and enduring architectural warmth.
            </motion.p>
            <motion.div {...fadeUp(0.32)} className="flex flex-wrap items-center gap-3 pt-2">
              <a href="#collection" className="soraia-btn-primary">
                Shop Collection
              </a>
              <a href="#craft" className="soraia-btn-ghost">
                Our Craft
              </a>
            </motion.div>
          </div>

          <motion.div
            {...(prefersReduced
              ? {}
              : {
                  initial: { opacity: 0, scale: 0.97 },
                  animate: { opacity: 1, scale: 1 },
                  transition: { duration: 0.9, delay: 0.15, ease },
                })}
            className="lg:col-span-6"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#dfd6c8] bg-[#ebe4d8] sm:aspect-[5/4] lg:aspect-[4/5]">
              <Image
                src="/brand/hero-tableware.jpg"
                alt="Soraia matte ivory stoneware tableware on raw linen in morning sunlight"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>

      <div className="mt-16 overflow-hidden border-y border-[#dfd6c8] bg-[#fbf9f5] py-3.5">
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
