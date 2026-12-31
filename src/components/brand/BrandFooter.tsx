'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PRESS_QUOTES } from '@/features/brand/catalog';

export function BrandFooter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <div id="journal">
      <section className="border-t border-[#dfd6c8] bg-[#fbf9f5] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {PRESS_QUOTES.map((item) => (
              <blockquote
                key={item.id}
                className="flex flex-col justify-between gap-4 border-l border-[#dfd6c8] pl-5"
              >
                <p className="soraia-serif text-xl italic leading-snug text-[#1c1814]">
                  {item.quote}
                </p>
                <cite className="not-italic text-xs font-medium uppercase tracking-[0.18em] text-[#9c4e2e]">
                  {item.source}
                </cite>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#1c1814] text-[#f6f2eb] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <p className="soraia-serif text-3xl tracking-[0.18em] uppercase">Soraia</p>
              <p className="max-w-md text-sm leading-relaxed text-[#c9bfb0]">
                Receive studio dispatches when new wood-ash batches leave the Alibaug kiln.
              </p>
              {subscribed ? (
                <p role="status" className="text-sm font-medium text-[#e0b699]">
                  Thank you — you&apos;re on the Batch 15 studio dispatch list.
                </p>
              ) : (
                <form onSubmit={handleSubscribe} className="flex max-w-md flex-col gap-3 sm:flex-row">
                  <label htmlFor="soraia-newsletter" className="visually-hidden">
                    Email address
                  </label>
                  <input
                    id="soraia-newsletter"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="h-11 flex-1 rounded-full border border-white/20 bg-white/5 px-4 text-sm text-white placeholder:text-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c98462]"
                  />
                  <button
                    type="submit"
                    className="h-11 rounded-full bg-[#f6f2eb] px-6 text-xs font-medium uppercase tracking-[0.14em] text-[#1c1814] transition-colors hover:bg-[#c98462] hover:text-white cursor-pointer"
                  >
                    Join list
                  </button>
                </form>
              )}
            </div>

            <div className="grid grid-cols-2 gap-8 lg:col-span-6 lg:justify-items-end text-sm">
              <div className="space-y-2.5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#a79c8d]">Explore</p>
                <ul className="space-y-2 text-[#dfd6c8]">
                  <li><a href="#collection" className="hover:text-white">Collection</a></li>
                  <li><a href="#craft" className="hover:text-white">The Craft</a></li>
                  <li><a href="#journal" className="hover:text-white">Press</a></li>
                </ul>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#a79c8d]">Wholesale</p>
                <ul className="space-y-2 text-[#dfd6c8]">
                  <li><Link href="/login" className="hover:text-white">Cadence Ops Suite →</Link></li>
                  <li><Link href="/dashboard" className="hover:text-white">Partner Dashboard</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#9c9182] sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Soraia Studio. Fictional D2C brand built inside Cadence Retail Ops Suite.</p>
            <p>Static SSG · GSAP ScrollTrigger · Framer Motion</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
