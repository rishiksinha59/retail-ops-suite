# Checkpoint Execution Log

This file is the chronological engineering log for **Cadence Retail Ops Suite**.
Every checkpoint records what was planned, what was actually built, every bug caught and fixed, exact verification evidence, and user approval status.

> Source-of-truth design & invariants: [ARCHITECTURE.md](./ARCHITECTURE.md)
> Live status & 100-point rubric tracker: [BUILD_STATUS.md](./BUILD_STATUS.md)

---

## Checkpoint 0 — Project Inspection & Implementation Plan
- **Status:** Completed
- **Branch:** `feat/foundation-auth-tenancy`
- **Inspected:**
  - Empty repo at `/Users/rishiksinha/Desktop/retail-ops-suite` (`origin`: `https://github.com/rishiksinha59/retail-ops-suite.git`).
  - Runtime: Node `v25.8.1`, npm `11.11.0`, local `mongod` `v8.2.2`, `mongosh` `2.5.9`.
  - Existing standalone `mongod` on port `27017` left untouched; dedicated replica set `rs0` started on port `27018` (`--dbpath /tmp/cadence-mongo-rs0`).
- **Planned:**
  - Next.js `16.5.3` App Router, React `19.3.1`, TypeScript `~5.9.3`, MongoDB driver `7.10.1`, NextAuth `5.0.0-beta.32`, Zod `4.6.7`, `bcryptjs`, `sass@^1.109.0`, Tailwind CSS `4.3.5`, shadcn/ui (`radix-ui`), `react-icons`, Vitest `5.1.2`, `mongodb-memory-server`.
  - 11 collections, 22 indexes, 2 isolated tenants (`Meridian Retail Supply`, `Northstar Wholesale Co.`), 4 warehouses, 6 seeded accounts, 500+ products, 2,200+ orders, static `/brand` (`Soraia`), OpenRouter free-tier AI assistant.
  - 5-PR Git strategy targeting `main`.

---

## Checkpoint 1 — Foundation, Authentication & Multi-Tenancy
- **Status:** Approved (`APPROVED CHECKPOINT 1`) · Merged to `main` (`b8e517b`)
- **Branch:** `feat/foundation-auth-tenancy`
- **Commits:**
  - `4eb66c5` — `chore: initialize Next.js 16 foundation, CI workflow, and architecture docs`
  - `67f0e07` — `feat(auth): add MongoDB replica-set DAL, NextAuth v5, RBAC, and seed script`
  - `0f6f173` — `feat(ui): add SCSS design system, login flow, suite shell, and app switcher`
  - `8fdbced` — `fix(auth): invoke logoutAction directly via DropdownMenuItem onSelect`
- **Built:**
  - Config, ESLint, TypeScript `strict` + `noUncheckedIndexedAccess`, 300-line file cap guard (`scripts/check-file-lines.mjs`), GitHub Actions CI (`.github/workflows/ci.yml`), `.env.example`.
  - MongoDB singleton (`src/lib/db/client.ts`), collection registry (`src/lib/db/collections.ts`), 22 indexes (`src/lib/db/indexes.ts`).
  - NextAuth v5 edge/server split (`src/lib/auth/auth.edge.ts`, `auth.ts`, `session.ts`), Next.js 16 `src/proxy.ts`, centralized RBAC (`src/lib/permissions/permissions.ts`), tenant-isolated DAL (`src/lib/dal/tenant.ts`).
  - Seed script (`scripts/seed.ts`): 2 companies, 4 warehouses, 6 role-specific users (idempotent without `--reset`).
  - Accessible `/login` form, desktop sidebar, mobile `<dialog>` drawer, `AppSwitcher`, `UserMenu`, `/dashboard` tenant overview shell.
- **Bugs Caught & Fixed:**
  1. `sass@2.3.0` conflicted with `next@16.5.3` (`peerOptional sass@"^1.3.0"`) → pinned `sass@^1.109.0`.
  2. `mongodb@8.0.0` required `node >= 22.24.0` → selected `mongodb@7.10.1` (`node >= 20.19.0`) for Vercel compatibility.
  3. React 19 `ref` typing failed on `Input` / `Button` (`InputHTMLAttributes` → `ComponentProps<'input'>`).
  4. Radix `DropdownMenuItem` unmounted nested logout `<form>` on click → switched to `onSelect` + `useTransition` invoking `logoutAction()`.
- **Verification:**
  - `check:lines`: 64/64 pass · `lint`: 0 errors · `typecheck`: 0 errors · `test`: 11/11 pass (`MongoMemoryReplSet`) · `build`: pass.
  - Live API: health `replicaSet:rs0`, unauth `307`/`401`, bad login rejected, all 6 logins OK, cross-tenant warehouse `404`, RBAC `200`/`403`.

---

## Checkpoint 2 — Inventory Application
- **Status:** Approved (`APPROVED CHECKPOINT 2`) · Merged to `main` (`dd790b0`)
- **Branch:** `feat/inventory-module`
- **Commits:**
  - `320355b` — `feat(inventory): add transactional stock services, 500-product seed, and replica-set tests`
  - `20f326a` — `feat(inventory): add RBAC-protected inventory API routes and server actions`
  - `1720c68` — `feat(ui): add reusable DataTable, inventory catalog, product detail, and stock ledger views`
  - *(plus `fix(inventory)` commit removing `'use client'` and function prop from `Pagination`)*
- **Built:**
  - Reusable `DataTable`, `SearchInput`, `Pagination`, `LoadingState`, `ModalDialog`.
  - Seed (`scripts/seed-inventory.ts`): 500 products (250 Meridian + 250 Northstar), 1,000 warehouse stock rows, 940 opening movements.
  - Services: `inventory-queries.ts`, `movement-queries.ts`, `inventory-mutations.ts`, `stock-adjustments.ts`.
  - APIs: `/api/inventory/products`, `/api/inventory/products/[id]`, `/api/inventory/adjust`, `/api/inventory/movements`.
  - Server Actions: `createProductAction`, `updateProductAction`, `adjustStockAction`.
  - Pages: `/inventory` (server-side search/filters/sort/pagination, per-warehouse Available vs Reserved), `/inventory/[id]` (warehouse cards, Edit, Adjust, product history), `/inventory/history` (global ledger).
- **Bugs Caught & Fixed:**
  1. `ConflictingOperationInProgress` inside `adjustStock` transaction caused by `Promise.all` running two reads concurrently on one MongoDB `ClientSession` → converted to sequential `await` calls.
  2. `inventory-mutations.ts` hit 302 lines → split `adjustStock` into `stock-adjustments.ts` so all files are <= 300 lines.
  3. ESLint `react-hooks/set-state-in-effect` in `SearchInput.tsx` → replaced `useEffect` sync with ref-based debounce timer.
  4. **RSC runtime error on `/inventory` (reported by user):** `Pagination.tsx` was marked `'use client'` while accepting function prop `buildHref` from Server Components → removed `'use client'` and switched props to serializable `prevHref: string | null` and `nextHref: string | null`.
- **Verification:**
  - `check:lines`: 92/92 pass · `lint`: 0 errors · `typecheck`: 0 errors · `test`: 17/17 pass (`MongoMemoryReplSet`) · `build`: pass.
  - Live API: unauth `401`, Meridian `250` products / `13` pages, SKU search, low (`35`) & out (`15`) filters, pagination boundary (`13→10`, `14→0`), cross-tenant `404`, Sales adjust `403`, movements `470`.
  - Live SSR: verified `/inventory`, `/inventory/prd_mer_0001`, `/inventory/history` return `200` with zero RSC serialization errors.

---

## Checkpoint 3 — Orders Application & Transactional Inventory Engine
- **Status:** Approved by user with screenshot verification (`BLR-01` Opening `165/0` → Reserved `165/2` → Dispatched `163/0` exact match!) · Merged to `main` (`177e627`)
- **Branch:** `feat/orders-inventory-engine`
- **Built:**
  - Types & validation: `src/types/orders.ts`, `src/lib/validation/orders.ts`.
  - Services (`server-only`):
    - `src/services/orders/order-rules.ts` (central transition matrix, timeline steps, Warehouse visibility allowlist).
    - `src/services/orders/stock-effects.ts` (deterministic lock ordering, sequential single-session ACID `RESERVE` / `RELEASE` / `DISPATCH` updates with conditional `$expr` guards and append-only `stockMovements`).
    - `src/services/orders/order-mutations.ts` (customer creation, multi-item order creation with server-computed prices & duplicate `(productId, warehouseId)` merging).
    - `src/services/orders/order-transitions.ts` (optimistic status precondition + `idempotencyKeys` inside same MongoDB transaction + `E11000` race replay).
    - `src/services/orders/order-queries.ts` (tenant-scoped customer/order queries with server-enforced Warehouse status visibility).
  - Seed (`scripts/seed-orders.ts`, `scripts/seed-order-fixtures.ts`): 50 customers (25/company), **2,200 orders** (1,100/company), **9,647 timeline events**, **471 active reservations** matching inventory mathematically (`1,694 === 1,694`, `badInv === 0`).
  - APIs & Server Actions: `/api/orders`, `/api/orders/[id]`, `/api/orders/[id]/transition`, `/api/orders/customers`, `src/features/orders/actions.ts`.
  - UI: `/orders`, `/orders/new`, `/orders/customers`, `/orders/[id]`, `OrderTimeline`, `OrderToolbar`, `OrderActionButtons`, `NewOrderForm`, `CreateCustomerModal`.
- **Bugs Caught & Fixed:**
  1. `orders-transactions.test.ts` hit 339 lines → split into `orders-transactions.test.ts` + `orders-guards.test.ts` so all 118/118 files stay `<= 300` lines.
  2. React 19 `react-hooks/purity` in `OrderActionButtons.tsx` (`Date.now`/`Math.random` fallback) → switched to `crypto.randomUUID()`.
  3. Stale `next dev` manifest after running `next build` caused `/orders/ord_mer_00001` SSR 404 while API returned 200 → restarted `next dev`; verified `200 ok=true`.
- **Verification:**
  - `npm run check:lines`: **118/118 pass** (<= 300 lines)
  - `npm run lint` & `npm run typecheck`: **0 errors**
  - `npm run build`: **PASS** (compiled in 1.47s)
  - `MONGOMS_SYSTEM_BINARY=/opt/homebrew/bin/mongod npm run test`: **6/6 files, 25/25 tests pass across 3 consecutive runs** (including 2-way last-unit race, 5-way race, 3-way same-idempotency-key race, partial multi-item rollback, cross-tenant & RBAC guards).
  - Live DB invariant audit: `badInv: 0`, `totalResInv: 1694`, `totalResOrders: 1694`, `coherent: true`.
  - Live API checks: unauth `401`, Meridian `1100` orders / `55` pages, `SUBMITTED > 50k`: `97`, Warehouse drafts visible: `0` (total `809`), cross-tenant `404`, Sales approve `403`.
  - Live SSR checks: `/orders`, `/orders/new`, `/orders/customers`, `/orders/ord_mer_00001` all `200 ok=true`.

---

## Checkpoint 4 — Live Operational Dashboard
- **Status:** Approved (`APPROVED CHECKPOINT 4`)
- **Branch:** `feat/dashboard-brand-site`
- **Built:**
  - `src/types/analytics.ts`, `src/services/analytics/analytics-queries.ts`, `src/services/analytics/analytics-service.ts` (`server-only` live MongoDB aggregations reusable by CP6 AI Assistant).
  - `src/components/dashboard/OrderTrendChart.tsx` (Recharts 30-day AreaChart), `src/components/dashboard/StatusBreakdownChart.tsx` (Recharts status BarChart).
  - Upgraded `/dashboard` (`force-dynamic`) with live KPIs (total order value, delivered value, pending approvals + >₹50k count, low/out-of-stock SKUs, available/reserved units), 30-day trend, status chart, warehouse capacity bars, low-stock watchlist, top selling products, and role-scoped recent orders.
  - `src/tests/analytics-service.test.ts` verifying tenant isolation, Warehouse visibility filtering, and immediate post-mutation freshness.
- **Verification:**
  - `npm run check:lines`: **125/125 pass** (split `analytics-queries.ts` from `analytics-service.ts` when initial draft hit 342 lines)
  - `npm run lint` & `npm run typecheck`: **0 errors**
  - `MONGOMS_SYSTEM_BINARY=/opt/homebrew/bin/mongod npm run test`: **7/7 files, 26/26 tests pass**
  - Live SSR `/dashboard` (Meridian Admin, Meridian Warehouse, Northstar Admin): all `200 ok=true`, zero cross-tenant leakage.

---

## Checkpoint 5 — Premium Public D2C Brand Website (`/brand` — Soraia)
- **Status:** Approved (`APPROVED CHECKPOINT 5`) · Merged to `main` (`41a1078`)
- **Branch:** `feat/dashboard-brand-site`
- **Built:**
  - Dedicated visual identity (`src/styles/brand.scss`, `Cormorant Garamond` display serif + `Plus Jakarta Sans` sans, warm limestone/espresso/clay palette) isolated from internal admin dashboard.
  - 4 bespoke photorealistic editorial images stored in `public/brand/` (`hero-tableware.jpg`, `product-vessel.jpg`, `product-dinnerware.jpg`, `craft-kiln.jpg`) rendered via optimized `next/image`.
  - **GSAP + ScrollTrigger** scroll-driven narrative (`BrandCraftStory.tsx`): scrubbed progress rail, parallax scale on sticky studio photograph, and sequential chapter reveals wrapped in `gsap.matchMedia()` for `(prefers-reduced-motion: no-preference)`.
  - **Framer Motion** hero entrance choreography, infinite marquee, staggered product grid reveals, tactile **glaze swatch switcher** (Chalk Matte / Warm Oat / Iron Clay), interactive **slide-over shopping bag drawer** (`<dialog>`) with quantity/subtotal state, press quotes, and studio dispatch email signup.
- **Verification:**
  - `npm run check:lines`: **135/135 pass** (<= 300 lines)
  - `npm run lint` & `npm run typecheck`: **0 errors**
  - Visually inspected all 4 bespoke generated images via `read_file`.
  - Live SSR `GET /brand`: `200`, all 4 images served `200 (image/jpeg)`, zero errors.

---

## Checkpoint 6 — OpenRouter Free-Tier AI Assistant
- **Status:** Verified live by user (`particle-ai/particle-1:free`, `837` tokens, exact DB match + `UNSUPPORTED` guard!)
- **Branch:** `feat/ai-assistant-hardening`
- **Additional Fix (`aa2bfe9`):** Disabled hidden reasoning tokens (`reasoning: { max_tokens: 0 }`, `max_tokens: 1200`) after live diagnostic caught `nvidia/nemotron-3.5-lightning:free` burning all 450 tokens on reasoning with empty `delta.content`. Added `status: 1` to `PENDING_ABOVE` projection.

## Checkpoint 7 — Quality, Security & Final Documentation Hardening
- **Status:** Completed
- **Branch:** `feat/ai-assistant-hardening`
- **Built:**
  - Polished `MovementTable.tsx` to avoid duplicating the order number inside the reason cell when already present.
  - Wrote complete `README.md`, `AI_WORKFLOW.md`, and 10–15 min `docs/VIDEO_SCRIPT.md`.
  - Updated `docs/BUILD_STATUS.md` with full 100-point rubric audit and deployment checklist.
- **Security & Quality Verification:** Run clean secret scan, `check:lines`, `lint`, `typecheck`, `test`, and production `build`.

---

## Checkpoint 8 — Production Deployment & Post-Audit Polish (`fix/audit-polish`)
- **Status:** Deployed & Live Verified (`https://retail-ops-suite-nine.vercel.app`)
- **Production Infrastructure:** MongoDB Atlas M0 (`replicaSet:atlas-yylksw-shard-0`, `cadence`, seeded `500` products / `2200` orders / `totalResInv: 1702 === totalResOrders: 1702`, `badInv: 0`) + Vercel Hobby.
- **Post-Audit Polish (`fix/audit-polish`):**
  1. Short-circuited `restricted: true` AI queries (e.g., `WAREHOUSE` asking `PENDING_ABOVE`) in `src/app/api/assistant/chat/route.ts` so OpenRouter is skipped (`0` tokens, crisp deterministic refusal, never leaks `VERIFIED_DATA`).
  2. Parsed inline mid-stream SSE `data: {"error": ...}` chunks in `src/services/assistant/openrouter-stream.ts` (outside JSON parse `try/catch` so `RateLimitError` / `Error` propagate cleanly).
  3. Added `src/services/inventory/orderable-products.ts` so `/orders/new` loads all active tenant SKUs (`250+`) instead of capping at `pageSize: 100`.
  4. Added `stockStatus: 'attention'` (`available <= reorderLevel`) in inventory validation, query, and toolbar; pointed Dashboard Low-Stock Watchlist `View all →` to `/inventory?stockStatus=attention`.
  5. Controlled `email` input state in `src/components/shared/LoginForm.tsx` so failed login attempts preserve the entered email.
  6. Added live Vercel URL and accurate GitHub PR tab status to `README.md`.
- **Remaining User Actions:**
  - Record 10–15 min Google Drive video (*Anyone with the link*), verify in incognito, email `hr@epigrowwglobal.com` (CC `arkalal@epigrowwglobal.com`).
- **Built:**
  - Strict zero-cost policy (`src/services/assistant/model-policy.ts`): permits ONLY `openrouter/free` or `:free` models with catalog pricing verification (`prompt===0 && completion===0`, fail-closed).
  - Allowlisted tenant- & role-scoped analytics intents (`src/services/assistant/analytics-intent.ts`): `STOCKOUT_RISK`, `PENDING_ABOVE`, `LOW_STOCK`, `WAREHOUSE_STOCK`, `TOP_PRODUCTS`, `ORDER_SUMMARY`, `UNSUPPORTED` — zero arbitrary DB queries; Warehouse blocked from `PENDING_ABOVE`.
  - Real SSE streaming client (`src/services/assistant/openrouter-stream.ts`) handling `429`, HTTP/timeout errors, malformed events, empty responses, and final `usage` chunks.
  - Token usage logger (`src/services/assistant/usage-logger.ts`) recording real counts (or explicit `null` in fallback mode) into `aiUsageLogs`; Admin sees tenant-wide, Sales/Warehouse see own.
  - Route Handlers: `POST /api/assistant/chat` (`text/event-stream`), `GET /api/assistant/usage`.
  - UI: `/assistant`, `AssistantChat.tsx`, `AssistantMessageBubble.tsx`, `AssistantUsageCard.tsx` with mode badge (**Live LLM** vs **DB Fallback**), sample chips, grounded data tables, retry button, and usage history.
- **Verification:**
  - `npm run check:lines`: **145/145 pass** (split `AssistantMessageBubble` & `AssistantUsageCard` after initial `AssistantChat` hit 378 lines).
  - `npm run lint` & `npm run typecheck`: **0 errors**.
  - `MONGOMS_SYSTEM_BINARY=/opt/homebrew/bin/mongod npm run test`: **8/8 files, 30/30 tests pass**.
  - Live SSE checks: unauth `401`, Admin SSE `200 text/event-stream` (`meta`/`delta`/`table`/`usage`/`done`), Warehouse `PENDING_ABOVE` restricted (`true`), usage logs recorded (`2`), SSR `/assistant` `200`.

---

## Upcoming Checkpoints (Planned — Refer to `docs/ARCHITECTURE.md`)
- **Checkpoint 7 (`feat/ai-assistant-hardening`):** Final QA/security/perf hardening (remove duplicate parenthetical order number in `MovementTable`, remove unused `@types/bcryptjs`), full `README.md` with architecture diagram & test credentials, `AI_WORKFLOW.md`, and 10–15 minute timed video recording script.
- **Checkpoint 8:** Free-tier production deployment (Vercel Hobby + MongoDB Atlas M0 + OpenRouter free key) & final rubric audit.
