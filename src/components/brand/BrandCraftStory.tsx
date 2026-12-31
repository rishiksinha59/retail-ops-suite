'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CRAFT_CHAPTERS } from '@/features/brand/catalog';

gsap.registerPlugin(ScrollTrigger);

export function BrandCraftStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (progressRef.current) {
          gsap.to(progressRef.current, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              end: 'bottom 65%',
              scrub: 0.4,
            },
          });
        }

        if (imageRef.current) {
          gsap.fromTo(
            imageRef.current,
            { scale: 1.08, yPercent: -4 },
            {
              scale: 1,
              yPercent: 4,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        gsap.utils.toArray<HTMLElement>('.soraia-chapter').forEach((card) => {
          gsap.fromTo(
            card,
            { opacity: 0.25, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 80%',
                end: 'top 45%',
                scrub: 0.35,
              },
            }
          );
        });
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="craft"
      ref={sectionRef}
      className="border-y border-[#dfd6c8] bg-[#ebe4d8]/55 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9c4e2e]">
              Studio Process
            </p>
            <h2 className="soraia-serif mt-2 text-4xl font-normal tracking-[-0.02em] text-[#1c1814] sm:text-5xl">
              From raw earth to the quiet table
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5c5349]">
            Scroll through the three unhurried stages behind every numbered Soraia piece.
          </p>
        </div>

        <div className="soraia-craft-progress mb-12" aria-hidden="true">
          <div ref={progressRef} className="soraia-craft-progress-fill" />
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#d6cbb9] bg-[#1c1814]">
                <div ref={imageRef} className="relative h-full w-full">
                  <Image
                    src="/brand/craft-kiln.jpg"
                    alt="Ceramic artisan hands shaping a stoneware vessel on a wheel"
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[#655b50]">
                Workshop · Alibaug Studio, Maharashtra
              </p>
            </div>
          </div>

          <div className="space-y-8 lg:col-span-7 lg:py-8">
            {CRAFT_CHAPTERS.map((chapter) => (
              <article
                key={chapter.id}
                className="soraia-chapter rounded-2xl border border-[#dfd6c8] bg-[#fbf9f5] p-7 sm:p-9"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="soraia-serif text-3xl text-[#9c4e2e]">
                    {chapter.index}
                  </span>
                  <span className="rounded-full border border-[#dfd6c8] bg-[#f6f2eb] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#5c5349]">
                    {chapter.metric}
                  </span>
                </div>
                <h3 className="soraia-serif mt-5 text-3xl font-normal text-[#1c1814]">
                  {chapter.title}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#3d362f]">
                  {chapter.subtitle}
                </p>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#655b50]">
                  {chapter.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
