# AI Workflow

How AI tools were used to move fast **without losing ownership, correctness, or code quality** on Cadence Retail Ops Suite.

## 1. Tools Used & Responsibilities
- **Antigravity Agent (Gemini):** Architectural planning, modular implementation across Next.js 16 App Router, MongoDB replica-set transaction services, SCSS/shadcn/ui views, Vitest integration & concurrency suites, live terminal diagnostics, and documentation.
- **Image Generation Subagent:** Created 4 cohesive, watermark-free editorial stoneware photographs for **Soraia** (`/brand`).
- **Human Product Owner (Reviewer):** Enforced checkpoint-by-checkpoint review, caught live UX bugs in the browser (sign-out & `/inventory` RSC error), verified end-to-end order stock math with screenshot inspection, supplied the free OpenRouter API key, and approved every stage before proceeding.

## 2. How Work Was Planned, Contextualized & Verified
1. **Source-of-truth docs first:** Created [ARCHITECTURE.md](./docs/ARCHITECTURE.md), [BUILD_STATUS.md](./docs/BUILD_STATUS.md), and [CHECKPOINTS.md](./docs/CHECKPOINTS.md) before writing feature code so every checkpoint stayed anchored to the exact DB schema, 22 indexes, RBAC matrix, and order lifecycle.
2. **Stage-by-stage checkpoint gates:** Worked sequentially through Checkpoints 0 → 8 with explicit approval gates and 5 feature-branch merges into `main`.
3. **Automated & live verification at every stage:**
   - `npm run check:lines` (hard **300-line** cap per source file — 146/146 pass)
   - `npm run lint` & `npm run typecheck` (0 errors, zero `@ts-ignore` / `any`)
   - `vitest` with real `MongoMemoryReplSet` (8 files, 30/30 tests including 2-way & 5-way simultaneous race tests)
   - Live HTTP API, SSE streaming, DB invariant audit (`totalResInv === totalResOrders === 1694`), and SSR HTML checks.

## 3. Three Prompts / Rules That Helped Most
1. **Hard 300-line file cap (`scripts/check-file-lines.mjs`):** Forced clean separation of concerns automatically (e.g., splitting `stock-adjustments.ts`, `analytics-queries.ts`, `orders-guards.test.ts`, `AssistantMessageBubble.tsx`, `AssistantUsageCard.tsx`).
2. **Mandatory replica-set concurrency tests (`Promise.allSettled`):** Replaced naive sequential mocks with real competing transactions — immediately exposing MongoDB session concurrency pitfalls.
3. **Strict checkpoint validation protocol:** Requiring automated tests + live API checks + manual browser walkthrough before moving on caught real bugs early before they compounded.

## 4. Real Mistakes Caught & How They Were Fixed
1. **Parallel reads inside a MongoDB transaction (`ConflictingOperationInProgress`):**
   - *What happened:* In `adjustStock`, `Promise.all` ran two `findOne` calls sharing the same `ClientSession` inside `session.withTransaction()`.
   - *How caught:* Our real `MongoMemoryReplSet` integration test in `inventory-service.test.ts` failed immediately with MongoDB error code `117`.
   - *Fix:* Converted all reads/writes inside transaction callbacks to sequential `await` calls (`stock-adjustments.ts`, `stock-effects.ts`, `order-mutations.ts`, `order-transitions.ts`).
2. **Next.js Server → Client function-prop serialization error on `/inventory`:**
   - *What happened:* `Pagination.tsx` had `'use client'` at the top while accepting a `buildHref` function prop from Server Components.
   - *How caught:* User hit the live runtime error on `/inventory`.
   - *Fix:* Removed `'use client'` (no hooks needed) and changed props to serializable `prevHref: string | null` and `nextHref: string | null`.
3. **Radix `DropdownMenuItem` unmounting nested logout `<form>`:**
   - *What happened:* Clicking **Sign out** closed the Radix dropdown portal before the nested `<form action={logoutAction}>` finished submitting.
   - *How caught:* User reported sign-out did nothing while logged in as `admin@meridian.demo`.
   - *Fix:* Switched to `onSelect` with `event.preventDefault()` invoking `logoutAction()` inside `useTransition()`.
4. **OpenRouter free reasoning model emitting empty `delta.content`:**
   - *What happened:* `openrouter/free` routed to `nvidia/nemotron-3.5-lightning:free`, which spent all `max_tokens: 450` on hidden reasoning tokens and returned empty visible content.
   - *How caught:* Live terminal SSE diagnostic inspecting raw OpenRouter JSON chunks.
   - *Fix:* Passed `reasoning: { max_tokens: 0 }` and raised `max_tokens: 1200` (with automatic `400` retry fallback without `reasoning`).
5. **Upstream dependency peer conflict & React 19 typing rules:**
   - `sass@2.3.0` conflicted with `next@16.5.3` (`peerOptional sass@"^1.3.0"`) → pinned `sass@^1.109.0`.
   - `mongodb@8.0.0` required `node >= 22.24.0` → selected `mongodb@7.10.1` (`>= 20.19.0`) for Vercel compatibility.
   - React 19 `ref` typing on `Input`/`Button`, `react-hooks/set-state-in-effect` in `SearchInput.tsx`, and `react-hooks/purity` in `OrderActionButtons.tsx` → all fixed cleanly without disabling lint rules.
