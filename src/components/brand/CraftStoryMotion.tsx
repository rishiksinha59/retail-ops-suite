'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function CraftStoryMotion({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const progressEl = section.querySelector<HTMLElement>('[data-craft-progress]');
    const imageEl = section.querySelector<HTMLElement>('[data-craft-image]');
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (progressEl) {
          gsap.to(progressEl, {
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

        if (imageEl) {
          gsap.fromTo(
            imageEl,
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
      className="scroll-mt-18 border-y border-[#dfd6c8] bg-[#ebe4d8]/55 py-20 lg:py-28"
    >
      {children}
    </section>
  );
}
