'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HiOutlineShoppingBag } from 'react-icons/hi2';
import { useBrandBag } from './BrandBagProvider';

export function BrandHeader() {
  const { bagCount, openBag } = useBrandBag();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Modern browsers drive the frosted header transition purely in CSS via scroll-timeline.
    if (CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="soraia-nav" data-scrolled={scrolled}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <nav aria-label="Primary brand navigation" className="hidden items-center gap-7 text-xs font-medium uppercase tracking-[0.14em] text-[#3d362f] md:flex">
          <a href="#collection" className="hover:text-[#9c4e2e] transition-colors">Collection</a>
          <a href="#craft" className="hover:text-[#9c4e2e] transition-colors">The Craft</a>
          <a href="#journal" className="hover:text-[#9c4e2e] transition-colors">Journal</a>
        </nav>

        <Link
          href="/brand"
          className="soraia-serif text-2xl font-medium tracking-[0.22em] uppercase text-[#1c1814]"
        >
          Soraia
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="hidden text-xs font-medium uppercase tracking-[0.12em] text-[#655b50] hover:text-[#1c1814] transition-colors sm:inline"
          >
            Ops Suite ↗
          </Link>
          <button
            type="button"
            onClick={openBag}
            aria-label={`Open shopping bag (${bagCount} items)`}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c8] bg-[#fbf9f5] px-3.5 py-2 text-xs font-medium uppercase tracking-[0.1em] text-[#1c1814] transition-colors hover:border-[#1c1814] cursor-pointer"
          >
            <HiOutlineShoppingBag className="h-4 w-4" />
            <span>Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
