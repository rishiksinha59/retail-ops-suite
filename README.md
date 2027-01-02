# Cadence — Retail Ops Suite

A multi-tenant B2B retail & supply chain operations suite connecting **Inventory**, **Orders**, live **Dashboard** analytics, a zero-cost **OpenRouter AI Assistant**, and a static public D2C flagship landing page (**Soraia** at `/brand`) under one Next.js App Router codebase.

Built for the **Epigroww Global — Senior Full Stack Developer (Round 2)** assignment.

- **Live Deployment:** https://retail-ops-suite-nine.vercel.app
- **Public D2C Brand Page:** https://retail-ops-suite-nine.vercel.app/brand
- **Health Check:** https://retail-ops-suite-nine.vercel.app/api/health (`replicaSet:atlas-yylksw-shard-0`, `supportsTransactions: true`)
- **Repository:** https://github.com/rishiksinha59/retail-ops-suite

---

## Features

- **Unified Suite Home & Access (`/login`, `/dashboard`):** Single NextAuth v5 login, app switcher across modules, server-enforced RBAC (`ADMIN`, `SALES`, `WAREHOUSE`), and strict multi-tenant isolation across two seeded companies.
- **Inventory App (`/inventory`, `/inventory/[id]`, `/inventory/history`):** 500 seeded SKUs (250/company), multi-warehouse stock cards displaying **Available**, **Reserved**, and **On Hand** separately, atomic stock adjustments, append-only audit ledger, and server-side search/filter/sort/pagination.
- **Orders App (`/orders`, `/orders/new`, `/orders/customers`, `/orders/[id]`):** 50 customers and 2,200 seeded orders coherently synced with inventory reservations. Full `Draft → Submitted → Approved → Packed → Dispatched → Delivered` lifecycle plus `Rejected` and `Cancelled` flows backed by **MongoDB replica-set ACID transactions** and **idempotency keys**.
- **AI Operations Assistant (`/assistant`):** Streaming SSE chat powered by OpenRouter free-tier models (`openrouter/free` / verified `:free` only), allowlisted MongoDB analytics intents, tenant & role limits, real per-request token usage logging, and transparent deterministic DB-backed fallback on missing key or `429` outages.
- **Public D2C Brand Page (`/brand` — Soraia):** Statically rendered (`○ /brand`) editorial stoneware storefront built with React Server Components, 4 bespoke photographs, CSS `scroll-timeline` header, pinned GSAP `ScrollTrigger` cinema craft showcase, Framer Motion collection reveals, `prefers-reduced-motion` support, interactive glaze swatches, and slide-over bag preview.

---

## Test Login Credentials

**Password for all 6 seeded demo accounts:** `Cadence@2026!`

| Company | Role | Email | Warehouses |
|---|---|---|---|
| **Meridian Retail Supply** | Admin | `admin@meridian.demo` | `BOM-01`, `BLR-01` |
| **Meridian Retail Supply** | Sales | `sales@meridian.demo` | `BOM-01`, `BLR-01` |
| **Meridian Retail Supply** | Warehouse | `warehouse@meridian.demo` | `BOM-01`, `BLR-01` |
| **Northstar Wholesale Co.** | Admin | `admin@northstar.demo` | `DEL-01`, `PNQ-01` |
| **Northstar Wholesale Co.** | Sales | `sales@northstar.demo` | `DEL-01`, `PNQ-01` |
| **Northstar Wholesale Co.** | Warehouse | `warehouse@northstar.demo` | `DEL-01`, `PNQ-01` |

---

## Architecture

```text
Browser (Desktop / Tablet / Mobile)
  │
  ▼
Next.js 16 App Router (Server Components default, minimal Client Components)
  ├── src/proxy.ts             — Optimistic route redirect only (never sole security)
  ├── (auth)/login             — Accessible NextAuth v5 Credentials sign-in
  ├── (suite)/dashboard        — Live MongoDB KPIs & Recharts (force-dynamic)
  ├── (suite)/inventory        — Products, warehouse breakdown, ledger (force-dynamic)
  ├── (suite)/orders           — Customers, order composer, timeline (force-dynamic)
  ├── (suite)/assistant        — Streaming OpenRouter SSE + DB fallback
  ├── /brand                   — Static public D2C landing page (SSG)
  └── /api/*                   — Auth, health, inventory, orders, assistant SSE
  │
  ▼
Auth & RBAC Layer (src/lib/auth/session.ts, src/lib/permissions/permissions.ts)
  ├── Re-verifies active user, role, and tenant membership from MongoDB per request (deduplicated via React cache())
  └── requirePermission(ctx, permission) enforces server-side RBAC
  │
  ▼
Data Access & Services Layer (src/lib/dal/*, src/services/*, server-only)
  ├── Mandatory { tenantId } filter derived ONLY from verified server session
  ├── inventory/*  — Product CRUD, atomic adjustments, append-only ledger
  ├── orders/*     — Central transition matrix, ACID RESERVE/RELEASE/DISPATCH, idempotency
  ├── analytics/*  — Shared MongoDB aggregations for Dashboard & AI Assistant
  └── assistant/*  — Free-model catalog guard, allowlisted intents, SSE, usage logger
  │
  ▼
MongoDB (Replica Set required for multi-document ACID transactions)
  └── External: OpenRouter API (verified zero-cost models only)
```

---

## Database Design & Indexes

11 collections (`src/lib/db/indexes.ts`, **25 indexes** verified idempotently on Atlas M0):
- `companies` (`uq_company_slug`)
- `users` (`uq_user_email`, `idx_user_tenant_role`)
- `warehouses` (`uq_warehouse_tenant_code`)
- `products` (`uq_product_tenant_sku`, `idx_product_tenant_category_name`, `idx_product_text_search`)
- `customers` (`uq_customer_tenant_code`, `idx_customer_tenant_name`)
- `inventory` (`uq_inventory_tenant_product_warehouse`, `idx_inventory_tenant_warehouse`)
- `orders` (`uq_order_tenant_number`, `idx_order_tenant_created`, `idx_order_tenant_status_created`, `idx_order_tenant_customer_created`, `idx_order_tenant_status_amount`)
- `stockMovements` (`idx_movement_tenant_product_created`, `idx_movement_tenant_order`, `idx_movement_tenant_warehouse_created`, `idx_movement_tenant_created`)
- `orderEvents` (`idx_order_event_tenant_order_created`)
- `idempotencyKeys` (`uq_idempotency_tenant_key`, `ttl_idempotency_expires`)
- `aiUsageLogs` (`idx_ai_usage_tenant_created`, `idx_ai_usage_tenant_user_created`)

### Core Stock Rules, Concurrency & Idempotency
- **Invariant:** `onHand >= 0`, `reserved >= 0`, `reserved <= onHand`, `available = onHand - reserved`.
- **Approval (`SUBMITTED → APPROVED`):** conditional atomic `$expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, qty] }` + `$inc: { reserved: qty }` inside `session.withTransaction(...)`.
- **Dispatch (`PACKED → DISPATCHED`):** conditional atomic `onHand >= qty && reserved >= qty` + `$inc: { onHand: -qty, reserved: -qty }`.
- **Cancellation (`APPROVED | PACKED → CANCELLED`):** conditional atomic `reserved >= qty` + `$inc: { reserved: -qty }`.
- **Rejection (`SUBMITTED → REJECTED`):** reserves nothing; rejected orders cannot be dispatched.
- **Sequential & deadlock-safe:** Line items are sorted deterministically by `productId:warehouseId` and executed sequentially on the single MongoDB `ClientSession` (avoiding `ConflictingOperationInProgress` on replica sets).
- **Idempotency:** Every transition records a unique `(tenantId, key)` in `idempotencyKeys` inside the same transaction AND enforces optimistic status precondition (`status: existingOrder.status`). Double-clicks or concurrent retries never reserve or deduct stock twice.

---

## Tech Stack & Added Packages

Core stack (required): **Next.js 16.5.3 (App Router)**, **MongoDB (`mongodb` 7.10.1)**, **NextAuth v5 (`5.0.0-beta.32`)**, **TypeScript ~5.9.3**, **SCSS (`sass` ^1.109.0)**, **Tailwind CSS 4.3.5**, **shadcn/ui (`radix-ui`)**, **React Icons**, **GSAP 3.15**, **Framer Motion 15**, **OpenRouter**, **Vercel**.

Additional packages and why:
- `zod` (v4): strict server-side validation for API routes, Server Actions, and query params.
- `bcryptjs`: pure-JS salted password hashing with zero native build issues on Vercel.
- `recharts`: responsive 30-day order value AreaChart and order status BarChart on `/dashboard`.
- `server-only`: guarantees DAL/service/auth modules cannot accidentally enter client bundles.
- `clsx`, `tailwind-merge`, `class-variance-authority`: standard shadcn/ui class composition helpers.
- `vitest` & `mongodb-memory-server`: automated unit, RBAC, tenant isolation, ACID rollback, and **true simultaneous concurrency tests** on an in-memory MongoDB replica set.
- `tsx`: executes TypeScript seed/index scripts directly.

---

## Role-Permission Matrix

| Capability | ADMIN | SALES | WAREHOUSE |
|---|:---:|:---:|:---:|
| Dashboard & live KPIs | Yes | Yes | Fulfillment orders only |
| View inventory & stock ledger | Yes | Yes | Yes |
| Create/edit products & adjust stock | Yes | No | No |
| Create customers & create/submit orders | Yes | Yes | No |
| Approve, reject & cancel orders | Yes | No | No |
| Pack, dispatch & deliver orders | Yes | No | Yes |
| AI Assistant (`PENDING_ABOVE` restricted for Warehouse) | Yes | Yes | Restricted |
| AI usage logs | Company-wide | Own only | Own only |

---

## Rendering & Caching Strategy

| Route | Strategy | Reason |
|---|---|---|
| `/brand` | Static (`○ SSG`) | Public marketing site, zero DB dependency, fast LCP |
| `/login` | Dynamic (`ƒ SSR`) | Checks session cookie and redirects signed-in users |
| `/dashboard` | Dynamic (`ƒ SSR`) | Live operational metrics; never risk cross-tenant cache bleed |
| `/inventory`, `/inventory/[id]`, `/inventory/history` | Dynamic (`ƒ SSR`) | Authoritative stock availability & URL-query pagination |
| `/orders`, `/orders/new`, `/orders/customers`, `/orders/[id]` | Dynamic (`ƒ SSR`) | Real-time order state & server-verified stock reservations |
| `/assistant` | Dynamic (`ƒ SSR`) + SSE | Real-time streaming from OpenRouter or DB fallback |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `AUTH_SECRET` (`openssl rand -base64 32`), `MONGODB_URI` (must be a **replica set** for ACID transactions), and optional free `OPENROUTER_API_KEY` (`OPENROUTER_MODEL=openrouter/free`).
3. **Seed database (idempotent — safe to re-run):**
   ```bash
   npm run seed
   ```
   For destructive clean re-seeding, explicitly pass `--reset`:
   ```bash
   npm run seed:reset
   ```
4. **Run verification checks & tests:**
   ```bash
   npm run check:lines   # Enforces <= 300 lines per source file
   npm run lint
   npm run typecheck
   npm run test          # Uses MongoMemoryReplSet (set MONGOMS_SYSTEM_BINARY if local mongod exists)
   npm run build
   ```
5. **Start locally:**
   ```bash
   npm run dev
   ```

---

## Free-Tier Deployment (Vercel Hobby + MongoDB Atlas M0)

Currently deployed on **Vercel Hobby** backed by **MongoDB Atlas M0** (`replicaSet:atlas-yylksw-shard-0`):
- Production URL: https://retail-ops-suite-nine.vercel.app
- Health check: https://retail-ops-suite-nine.vercel.app/api/health

To deploy your own instance:
1. Provision a free **MongoDB Atlas M0** cluster (replica set enabled by default; supports ACID multi-document transactions).
2. Add environment variables on **Vercel** (`MONGODB_URI`, `MONGODB_DB_NAME`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST=true`, `NEXT_PUBLIC_APP_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL=openrouter/free`).
3. Run `MONGODB_URI="<atlas-uri>" npm run seed` once against Atlas M0.
4. Deploy from GitHub `main` branch. Verify `GET /api/health` returns `supportsTransactions: true`.

---

## Known Gaps & Intentional Scope Decisions

- **GitHub Pull Requests tab:** Development was split across 5 meaningful feature branches merged into `main` with `--no-ff` merge commits (plus `fix/audit-polish`, `fix/brand-rsc-layout`, and `perf/db-and-gsap-showcase`), and all GitHub Actions CI runs are green on `main`, but the GitHub Pull Requests UI tab currently shows `0` PRs because merges were pushed locally without opening PR objects via `gh`.
- **`/brand` (Soraia) bag & email dispatch:** Intentionally client-side showcase interactions with zero DB dependency so `/brand` stays statically prerendered (`○ /brand`), matching the assignment's landing-page scope.
- **Playwright E2E:** Verified thoroughly with Vitest replica-set integration/concurrency suites, live `fetch` API suites, and live SSR checks; Chrome remote debugging was unavailable in this environment (`DevToolsActivePort` not enabled).
- **Customer management:** Supports listing and creating customers (capped at `limit(200)`); edit/delete customer UI was kept out of scope to stay focused on the core Orders ↔ Inventory engine.
- **Optional bonus tracks:** React Native warehouse app and Shopify/WooCommerce sync were intentionally skipped to prioritize core backend correctness, concurrency safety, motion quality, and AI grounding.
- **Additional engineering notes:** See [ARCHITECTURE.md](./docs/ARCHITECTURE.md), [CHECKPOINTS.md](./docs/CHECKPOINTS.md), [BUILD_STATUS.md](./docs/BUILD_STATUS.md), [AI_WORKFLOW.md](./AI_WORKFLOW.md), and [VIDEO_SCRIPT.md](./docs/VIDEO_SCRIPT.md).
