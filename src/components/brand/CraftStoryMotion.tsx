'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const RING_CIRCUMFERENCE = 2 * Math.PI * 26;

export function CraftStoryMotion({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    // Desktop pinned scrollytelling stage (clip-path shutters, odometer numeral, kiln ring, ember glow)
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const stage = section.querySelector<HTMLElement>('[data-craft-stage]');
        const progressEl = section.querySelector<HTMLElement>('[data-craft-progress]');
        const ringEl = section.querySelector<SVGCircleElement>('[data-craft-ring]');
        const glowEl = section.querySelector<HTMLElement>('[data-craft-glow]');
        const odometerEl = section.querySelector<HTMLElement>('[data-craft-odometer]');
        const readingEl = section.querySelector<HTMLElement>('[data-craft-reading]');
        const photos = gsap.utils.toArray<HTMLElement>('[data-craft-photo]');
        const innerImgs = gsap.utils.toArray<HTMLElement>('[data-craft-img-scale]');
        const copies = gsap.utils.toArray<HTMLElement>('[data-craft-copy]');
        const masks = gsap.utils.toArray<HTMLElement>('[data-craft-mask]');
        const metrics = gsap.utils.toArray<HTMLElement>('[data-craft-metric]');
        const steps = gsap.utils.toArray<HTMLElement>('[data-craft-step]');

        if (!stage || photos.length < 3 || copies.length < 3) return;

        // Establish initial cinema state safely inside JS so reduced-motion / no-JS stay fully legible.
        gsap.set(photos[0]!, { clipPath: 'inset(0% 0% 0% 0%)', zIndex: 1 });
        gsap.set(photos[1]!, { clipPath: 'inset(100% 0% 0% 0%)', zIndex: 2 });
        gsap.set(photos[2]!, { clipPath: 'inset(100% 0% 0% 0%)', zIndex: 3 });
        gsap.set(innerImgs[0]!, { scale: 1.06, yPercent: -2 });
        gsap.set([innerImgs[1]!, innerImgs[2]!], { scale: 1.18, yPercent: 6 });

        gsap.set(copies[0]!, { autoAlpha: 1, yPercent: 0 });
        gsap.set([copies[1]!, copies[2]!], { autoAlpha: 0, yPercent: 18 });
        gsap.set(metrics[0]!, { y: 0, autoAlpha: 1 });
        gsap.set([metrics[1]!, metrics[2]!], { y: 18, autoAlpha: 0 });

        if (ringEl) {
          gsap.set(ringEl, {
            strokeDasharray: RING_CIRCUMFERENCE,
            strokeDashoffset: RING_CIRCUMFERENCE,
          });
        }
        if (odometerEl) gsap.set(odometerEl, { yPercent: 0 });
        if (readingEl) {
          gsap.set(readingEl, { yPercent: 0 });
        }
        if (steps[0]) steps[0].setAttribute('data-active', 'true');

        const setActiveStep = (idx: number) => {
          steps.forEach((step, i) => {
            step.setAttribute('data-active', i === idx ? 'true' : 'false');
          });
        };

        const tl = gsap.timeline({
          defaults: { ease: 'power3.inOut' },
          scrollTrigger: {
            trigger: stage,
            start: 'center center',
            end: '+=240%',
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            onUpdate: (self) => {
              const p = self.progress;
              setActiveStep(p < 0.34 ? 0 : p < 0.68 ? 1 : 2);
            },
          },
        });

        // Continuous master indicators across full pin range (duration 3 units).
        if (progressEl) {
          tl.to(progressEl, { scaleX: 1, ease: 'none', duration: 3 }, 0);
        }
        if (ringEl) {
          tl.to(ringEl, { strokeDashoffset: 0, ease: 'none', duration: 3 }, 0);
        }
        if (innerImgs[0]) {
          tl.to(innerImgs[0], { scale: 1, yPercent: 4, ease: 'none', duration: 1.2 }, 0);
        }

        // Subtle ambient studio-to-kiln ember drift.
        if (glowEl) {
          tl.to(
            glowEl,
            { xPercent: 18, yPercent: -12, scale: 1.2, opacity: 0.85, ease: 'none', duration: 1.5 },
            0.2
          ).to(
            glowEl,
            { xPercent: -8, yPercent: 8, scale: 1.45, opacity: 0.78, backgroundColor: '#b8532a', ease: 'none', duration: 1.3 },
            1.7
          );
        }

        // Chapter 01 -> 02 (shutter wipe + mask lift + odometer roll)
        tl.to(copies[0]!, { autoAlpha: 0, yPercent: -22, scale: 0.98, duration: 0.65 }, 0.72)
          .to(metrics[0]!, { autoAlpha: 0, y: -16, duration: 0.45 }, 0.72)
          .to(photos[1]!, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95 }, 0.75)
          .to(innerImgs[1]!, { scale: 1.02, yPercent: -2, duration: 1.2, ease: 'power2.out' }, 0.75)
          .to(odometerEl!, { yPercent: -33.333, duration: 0.75 }, 0.82)
          .to(readingEl!, { yPercent: -33.333, duration: 0.75 }, 0.82)
          .to(copies[1]!, { autoAlpha: 1, yPercent: 0, duration: 0.7 }, 1.02)
          .fromTo(
            masks[1] ?? [],
            { yPercent: 105 },
            { yPercent: 0, duration: 0.7, ease: 'power3.out', immediateRender: false },
            1.02
          )
          .to(metrics[1]!, { autoAlpha: 1, y: 0, duration: 0.55 }, 1.12);

        // Chapter 02 -> 03 (warm kiln ember crescendo)
        tl.to(copies[1]!, { autoAlpha: 0, yPercent: -22, scale: 0.98, duration: 0.65 }, 1.82)
          .to(metrics[1]!, { autoAlpha: 0, y: -16, duration: 0.45 }, 1.82)
          .to(photos[2]!, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95 }, 1.85)
          .to(innerImgs[2]!, { scale: 1.0, yPercent: -3, duration: 1.15, ease: 'power2.out' }, 1.85)
          .to(odometerEl!, { yPercent: -66.666, duration: 0.75 }, 1.92)
          .to(readingEl!, { yPercent: -66.666, duration: 0.75 }, 1.92)
          .to(copies[2]!, { autoAlpha: 1, yPercent: 0, duration: 0.7 }, 2.12)
          .fromTo(
            masks[2] ?? [],
            { yPercent: 105 },
            { yPercent: 0, duration: 0.7, ease: 'power3.out', immediateRender: false },
            2.12
          )
          .to(metrics[2]!, { autoAlpha: 1, y: 0, duration: 0.55 }, 2.22);
      }, section);

      return () => ctx.revert();
    });

    // Tablet & mobile: unpinned scrubbed shutter reveals per chapter (smooth & never scroll-traps)
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-craft-mobile-card]');
        cards.forEach((card) => {
          const media = card.querySelector<HTMLElement>('[data-craft-photo]');
          const inner = card.querySelector<HTMLElement>('[data-craft-img-scale]');
          if (media) {
            gsap.fromTo(
              media,
              { clipPath: 'inset(18% 0% 0% 0%)', opacity: 0.4 },
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                opacity: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: card,
                  start: 'top 88%',
                  end: 'top 42%',
                  scrub: 0.45,
                },
              }
            );
          }
          if (inner) {
            gsap.fromTo(
              inner,
              { scale: 1.12 },
              {
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: card,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
          }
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
