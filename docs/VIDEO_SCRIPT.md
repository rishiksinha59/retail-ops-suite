# Video Demo Script (10–15 Minutes)

Record screen + voice (camera on preferred). Upload to Google Drive with **"Anyone with the link"** access and verify in an incognito window.

## 0:00 – 1:00 · Intro & Product Overview
- Introduce **Cadence Retail Ops Suite** — multi-tenant B2B wholesale supply platform (like Zoho ecosystem) with one login connecting **Inventory**, **Orders**, live **Dashboard**, **AI Assistant**, plus the public **Soraia** D2C page (`/brand`).
- Briefly mention the 2 isolated companies (**Meridian Retail Supply** and **Northstar Wholesale Co.**) and 3 roles (`ADMIN`, `SALES`, `WAREHOUSE`).

## 1:00 – 5:30 · The Product (Live Order Flow Across Roles)
1. **Login (`/login`):** Show the 6 demo accounts and sign in as **Meridian · Sales** (`sales@meridian.demo`).
2. **Inventory baseline (`/inventory`):** Open a SKU (e.g. `MER-AUD-0001`), note exact `Available`, `Reserved`, and `On Hand` on `BOM-01` or `BLR-01`.
3. **Create & submit order (`/orders/new`):** Add 2 products, save as **Draft**, show 6-step `OrderTimeline`, then click **Submit for approval**.
4. **Admin approval (`admin@meridian.demo`):** Switch roles, open `/orders`, approve the order → click SKU link to show **Reserved increased**, **Available decreased**, **On Hand unchanged**, and the new `RESERVE` ledger entry.
5. **Warehouse fulfillment (`warehouse@meridian.demo`):** Show Warehouse **cannot see** `DRAFT` or `SUBMITTED` orders. Click **Mark packed** (stock still reserved), **Dispatch & deduct stock** (both `On Hand` and `Reserved` deduct atomically!), then **Mark delivered**. Re-open the SKU's **Recent Stock History** showing `Opening → Reserved → Dispatched`.
6. **Tenant isolation:** Briefly log in as `admin@northstar.demo` to show completely separate products, warehouses (`DEL-01`, `PNQ-01`), dashboard metrics, and orders.

## 5:30 – 7:30 · Dashboard, AI Assistant & Brand Page
1. **Dashboard (`/dashboard`):** Show live KPIs, 30-day trend, status distribution, warehouse capacity bars, low-stock watchlist, top products.
2. **AI Assistant (`/assistant`):**
   - Click **"Which products will run out first?"** → point out live streaming, **`Live LLM`** badge, grounded table matching DB, and real token counts in **Recent AI Usage Logs**.
   - Click **"Show pending orders above 50,000"**.
   - Type `"Tell me a joke about the above orders"` → show safe `UNSUPPORTED` guard.
   - Briefly explain Warehouse RBAC restriction & free-tier `openrouter/free` zero-cost fallback.
3. **Brand Page (`/brand` — Soraia):** Scroll slowly through the hero, glaze swatch switcher, slide-over shopping bag, and **GSAP ScrollTrigger** craft section (*"From raw earth to the quiet table"*). Mention static SSG + `prefers-reduced-motion`.

## 7:30 – 11:00 · The Code (Architecture & Concurrency)
- Show clean folder layout (`src/app`, `src/services`, `src/lib/dal`, `src/components`, `scripts`, `docs`).
- Open `src/lib/db/indexes.ts` — point out the 22 compound/unique/TTL indexes.
- Open `src/lib/auth/session.ts` & `src/lib/permissions/permissions.ts` — explain MongoDB re-verification + server-side `requirePermission`.
- Open `src/services/orders/stock-effects.ts` & `src/services/orders/order-transitions.ts` — walk through:
  1. Deterministic `(productId, warehouseId)` lock ordering
  2. Sequential single-session ACID `session.withTransaction`
  3. Conditional atomic `$expr` check (`onHand - reserved >= qty`)
  4. `idempotencyKeys` unique index + optimistic status precondition
- Open `src/tests/orders-concurrency.test.ts` — show the 2-way & 5-way simultaneous race tests on `MongoMemoryReplSet` and run `npm run test` briefly (or show passing terminal output).

## 11:00 – 12:30 · Your Process & AI Workflow
- Show `git log --oneline --graph` (5 feature branches & `--no-ff` merges + CI workflow `.github/workflows/ci.yml`).
- Highlight `docs/ARCHITECTURE.md`, `docs/CHECKPOINTS.md`, and `AI_WORKFLOW.md`.
- Share 2 real bugs caught & fixed: (1) `Promise.all` on a MongoDB transaction `ClientSession`, (2) OpenRouter free reasoning model exhausting tokens before emitting `delta.content`.

## 12:30 – 14:00 · Looking Back
- **With one more week:** Add Playwright automated browser E2E suite in CI, background BullMQ/queue for async notifications/webhooks, CSV export + bulk import on Inventory/Orders, and the optional Expo/React Native warehouse scanner app.
- **What breaks first at 100× data (25,000 SKUs, 220,000+ orders):**
  1. Unindexed regex substring search (`$or: [{ name: safe }]`) on `products`/`orders` → replace with MongoDB Atlas Search or prefix-anchored indexed queries.
  2. Real-time `$lookup` + `$facet` aggregations on `/dashboard` and `/inventory` → materialize daily rollups and pre-computed `totalAvailable` fields maintained inside the same write transactions.
  3. Single hot SKU under extreme flash-sale contention → shard/partition inventory reservations or queue approvals per `(tenantId, sku)` key to reduce WiredTiger write-conflict retries.
