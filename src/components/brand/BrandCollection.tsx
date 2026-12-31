'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { HiOutlineCheck } from 'react-icons/hi2';
import {
  BRAND_PRODUCTS,
  GLAZE_OPTIONS,
  type BrandProduct,
  type GlazeOption,
} from '@/features/brand/catalog';
import { useBrandBag } from './BrandBagProvider';

export function BrandCollection() {
  const { addToBag } = useBrandBag();
  const prefersReduced = useReducedMotion();
  const [selectedGlaze, setSelectedGlaze] = useState<GlazeOption>(GLAZE_OPTIONS[0]!);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const handleAdd = (product: BrandProduct) => {
    addToBag(product, selectedGlaze);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <section id="collection" className="scroll-mt-18 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9c4e2e]">
              Edition 04
            </p>
            <h2 className="soraia-serif mt-2 text-4xl font-normal tracking-[-0.02em] text-[#1c1814] sm:text-5xl">
              The Permanent Collection
            </h2>
          </div>

          <div className="flex flex-col gap-2 md:items-end">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#655b50]">
              Finish: <strong className="text-[#1c1814]">{selectedGlaze.label}</strong>
            </span>
            <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Select mineral glaze finish">
              {GLAZE_OPTIONS.map((glaze) => {
                const active = glaze.id === selectedGlaze.id;
                return (
                  <button
                    key={glaze.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={glaze.label}
                    onClick={() => setSelectedGlaze(glaze)}
                    className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                      active ? 'scale-110 ring-2 ring-[#1c1814] ring-offset-2 ring-offset-[#f6f2eb]' : 'border-[#bfb4a3] hover:scale-105'
                    }`}
                    style={{ backgroundColor: glaze.swatchHex }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {BRAND_PRODUCTS.map((product, index) => {
            const added = justAddedId === product.id;
            return (
              <motion.article
                key={product.id}
                {...(prefersReduced
                  ? {}
                  : {
                      initial: { opacity: 0, y: 20 },
                      whileInView: { opacity: 1, y: 0 },
                      viewport: { once: true, amount: 0.2 },
                      transition: { duration: 0.55, delay: index * 0.08 },
                    })}
                className="group flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#dfd6c8] bg-[#ebe4d8]">
                  <Image
                    src={product.image}
                    alt={`${product.name} in ${selectedGlaze.label}`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#fbf9f5]/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#3d362f] backdrop-blur-xs">
                    {product.edition}
                  </span>
                </div>

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="soraia-serif text-xl font-medium text-[#1c1814]">
                      {product.name}
                    </h3>
                    <span className="shrink-0 text-sm font-medium text-[#1c1814] tabular-nums">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#655b50]">{product.subtitle}</p>
                  <p className="mt-0.5 text-[11px] text-[#84786b]">{product.dimensions}</p>

                  <button
                    type="button"
                    onClick={() => handleAdd(product)}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full border py-2.5 text-xs font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      added
                        ? 'border-[#1c1814] bg-[#1c1814] text-[#fbf9f5]'
                        : 'border-[#1c1814] bg-transparent text-[#1c1814] hover:bg-[#1c1814] hover:text-[#fbf9f5]'
                    }`}
                  >
                    {added ? (
                      <>
                        <HiOutlineCheck className="h-3.5 w-3.5" />
                        Added to bag
                      </>
                    ) : (
                      `Add · ${selectedGlaze.label}`
                    )}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
