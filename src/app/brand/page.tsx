import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function BrandPlaceholderPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f3ee] px-6 text-center text-[#1f1d1a]">
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#7c5c43]">
        Soraia · Public D2C Brand
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        Quiet Objects for the Modern Table
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#5c554d]">
        The full statically rendered D2C landing page with scroll-driven GSAP &amp;
        Framer Motion storytelling will be unveiled in Checkpoint 5.
      </p>
      <div className="mt-8">
        <Button asChild>
          <Link href="/login">Back to Cadence Suite</Link>
        </Button>
      </div>
    </main>
  );
}
