'use client';

import { useState, type FormEvent } from 'react';

export function BrandNewsletterForm() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  if (subscribed) {
    return (
      <p role="status" className="text-sm font-medium text-[#e0b699]">
        Thank you — you&apos;re on the Batch 15 studio dispatch list.
      </p>
    );
  }

  return (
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
  );
}
