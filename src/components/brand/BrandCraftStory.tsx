import Image from 'next/image';
import { CRAFT_CHAPTERS } from '@/features/brand/catalog';
import { CraftStoryMotion } from './CraftStoryMotion';

export function BrandCraftStory() {
  return (
    <CraftStoryMotion>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#9c4e2e]">
              Studio Process · Alibaug
            </p>
            <h2 className="soraia-serif mt-2 text-4xl font-normal tracking-[-0.02em] text-[#1c1814] sm:text-5xl">
              From raw earth to the quiet table
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5c5349]">
            Scroll slowly through the three stages behind every numbered stoneware batch.
          </p>
        </div>

        {/* Desktop pinned cinema stage; gracefully degrades to stacked editorial cards on mobile & reduced motion */}
        <div
          data-craft-stage=""
          className="soraia-craft-stage relative overflow-hidden rounded-[28px] border border-[#2f2822] bg-[#161310] text-[#f6f2eb] shadow-[0_32px_90px_-32px_rgba(28,24,20,0.48)]"
        >
          <div
            data-craft-glow=""
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#7c4d35]/55 blur-[110px]"
          />

          {/* Top studio HUD rail */}
          <div className="soraia-craft-hud relative z-20 hidden items-center justify-between gap-6 border-b border-white/10 px-8 py-4 lg:flex">
            <div className="flex items-center gap-6">
              {CRAFT_CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  data-craft-step=""
                  className="soraia-craft-step flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  <span>
                    {ch.index} · {ch.stageLabel}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="h-7 overflow-hidden text-right font-mono text-xs tracking-wider text-[#e8d5c2]">
                <div data-craft-reading="" className="flex flex-col">
                  {CRAFT_CHAPTERS.map((ch) => (
                    <span key={ch.id} className="flex h-7 items-center justify-end">
                      {ch.reading}
                    </span>
                  ))}
                </div>
              </div>
              <svg
                width="60"
                height="60"
                viewBox="0 0 60 60"
                aria-hidden="true"
                className="-my-3 h-11 w-11 -rotate-90"
              >
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="2.5"
                />
                <circle
                  data-craft-ring=""
                  cx="30"
                  cy="30"
                  r="26"
                  fill="none"
                  stroke="#d98963"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="soraia-craft-progress-dark relative z-20 hidden lg:block" aria-hidden="true">
            <div data-craft-progress="" className="soraia-craft-progress-fill" />
          </div>

          {/* Main cinema stage (desktop pinned / mobile stacked) */}
          <div className="soraia-craft-layout relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-12 lg:p-10">
            {/* Desktop stacked media deck */}
            <div className="soraia-craft-media-deck relative hidden lg:col-span-6 lg:block">
              <div className="relative aspect-[5/4] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0e0c0a]">
                {CRAFT_CHAPTERS.map((ch) => (
                  <div
                    key={ch.id}
                    data-craft-photo=""
                    className="soraia-craft-photo-layer"
                  >
                    <div data-craft-img-scale="" className="relative h-full w-full">
                      <Image
                        src={ch.image}
                        alt={ch.imageAlt}
                        fill
                        sizes="46vw"
                        className="object-cover"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161310]/65 via-transparent to-[#161310]/15"
                    />
                  </div>
                ))}

                {/* Floating multi-plane metric pill */}
                <div className="pointer-events-none absolute bottom-5 left-5 right-5 z-10 h-9">
                  {CRAFT_CHAPTERS.map((ch) => (
                    <span
                      key={ch.id}
                      data-craft-metric=""
                      className="soraia-craft-metric inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#161310]/70 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#f6f2eb] backdrop-blur-md"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e0936d]" />
                      {ch.metric}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop odometer + masked narrative deck */}
            <div className="soraia-craft-desktop-copy hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-center">
              <div className="mb-6 flex items-baseline gap-4 border-b border-white/12 pb-5">
                <div className="h-[78px] overflow-hidden">
                  <div data-craft-odometer="" className="flex flex-col">
                    {CRAFT_CHAPTERS.map((ch) => (
                      <span
                        key={ch.id}
                        className="soraia-serif flex h-[78px] items-center text-[78px] leading-none font-normal tracking-[-0.04em] text-[#e0936d]"
                      >
                        {ch.index}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-[#b4a898]">
                  / 0{CRAFT_CHAPTERS.length} · Studio Batch 14
                </span>
              </div>

              <div className="soraia-craft-copy-deck relative min-h-[250px]">
                {CRAFT_CHAPTERS.map((ch) => (
                  <article
                    key={ch.id}
                    data-craft-copy=""
                    className="soraia-craft-copy-layer"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#c98462]">
                      {ch.stageLabel}
                    </p>
                    <div className="overflow-hidden pt-2">
                      <h3
                        data-craft-mask=""
                        className="soraia-serif text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[#fbf9f5] xl:text-5xl"
                      >
                        {ch.title}
                      </h3>
                    </div>
                    <p className="mt-4 text-base font-medium text-[#e8ded2]">
                      {ch.subtitle}
                    </p>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#beb2a3]">
                      {ch.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {/* Mobile/tablet stacked cards with scrubbed reveals (and reduced-motion safe fallback) */}
            <div className="soraia-craft-fallback-grid space-y-8 lg:hidden">
              {CRAFT_CHAPTERS.map((ch) => (
                <article
                  key={ch.id}
                  data-craft-mobile-card=""
                  className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]"
                >
                  <div
                    data-craft-photo=""
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#0e0c0a]"
                  >
                    <div data-craft-img-scale="" className="relative h-full w-full">
                      <Image
                        src={ch.image}
                        alt={ch.imageAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                    <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-[#161310]/75 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#f6f2eb] backdrop-blur-md">
                      {ch.metric}
                    </span>
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="soraia-serif text-3xl text-[#e0936d]">{ch.index}</span>
                      <span className="font-mono text-xs text-[#cbbba8]">{ch.reading}</span>
                    </div>
                    <h3 className="soraia-serif mt-2 text-3xl font-normal text-[#fbf9f5]">
                      {ch.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium text-[#e8ded2]">{ch.subtitle}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#beb2a3]">{ch.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </CraftStoryMotion>
  );
}
