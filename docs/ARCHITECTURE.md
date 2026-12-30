# Cadence Retail Ops Suite — Architecture

## 1. Product Identity & Scope
- **Suite Name:** Cadence (B2B retail & supply chain operations suite)
- **Tenants (Isolated):**
  1. `Meridian Retail Supply` (`meridian`) — Mumbai Central Hub (`BOM-01`), Bengaluru South Depot (`BLR-01`)
  2. `Northstar Wholesale Co.` (`northstar`) — Delhi NCR Hub (`DEL-01`), Pune West Depot (`PNQ-01`)
- **Public D2C Brand (`/brand`):** Soraia — architectural stoneware & modern table essentials (built in Checkpoint 5)
- **Roles:** `ADMIN`, `SALES`, `WAREHOUSE` (single login, server-enforced RBAC, app switcher across suite apps)

## 2. High-Level Architecture

```text
Browser (Desktop / Tablet / Mobile)
  │
  ▼
Next.js App Router (Server Components default, minimal Client Components)
  ├── proxy.ts (optimistic redirect only — NEVER sole security layer)
  ├── (auth)/login             — Credentials sign-in
  ├── (suite)/dashboard        — Live operational KPIs & trends (SSR, uncached)
  ├── (suite)/inventory        — Products, multi-warehouse stock, audit ledger
  ├── (suite)/orders           — Customers, multi-item orders, timeline & actions
  ├── (suite)/assistant        — Streaming OpenRouter AI assistant + DB fallback
  ├── /brand                   — Static public D2C landing page (SSG)
  └── /api/*                   — Auth, health, REST/SSE endpoints
  │
  ▼
Authentication (NextAuth v5 / Auth.js, JWT strategy + DB membership re-verification)
  │
  ▼
Authorization & Data Access Layer (src/lib/permissions, src/lib/dal)
  ├── Derives tenantId ONLY from verified session + DB user membership
  ├── requirePermission({ user, permission }) — centralized RBAC guard
  └── Enforces { tenantId } filter on every tenant-owned query & mutation
  │
  ▼
Business Services Layer (src/services/*, server-only)
  ├── inventoryService         — Products, stock queries, atomic adjustments, ledger
  ├── orderService             — Transitions, multi-item reserve/release/deduct
  ├── analyticsService         — Aggregations for dashboard & AI allowlist
  └── assistantService         — Intent validation, OpenRouter SSE, fallback
  │
  ▼
MongoDB (Replica Set required for multi-document ACID transactions)
```

## 3. Database Relationship Diagram

```text
companies (1)
  ├──< users (N)                 [tenantId, email unique]
  ├──< warehouses (N)            [tenantId, code unique]
  ├──< products (N)              [tenantId, sku unique]
  ├──< customers (N)             [tenantId, email/code indexed]
  ├──< inventory (N)             [tenantId, productId, warehouseId unique]
  ├──< orders (N)                [tenantId, orderNumber unique]
  │      └──< orderEvents (N)    [tenantId, orderId, timestamp]
  ├──< stockMovements (N)        [tenantId, productId, warehouseId, createdAt]
  ├──< idempotencyKeys (N)       [tenantId, key unique, TTL expiry optional]
  └──< aiUsageLogs (N)           [tenantId, userId, createdAt]
```

### Core Schema Invariants
- `inventory`: `onHand >= 0`, `reserved >= 0`, `reserved <= onHand`, `available = onHand - reserved` (computed, never mutated independently).
- `stockMovements`: append-only ledger recording `movementType` (`INITIAL`, `ADJUSTMENT`, `RESERVE`, `RELEASE`, `DISPATCH`), `quantityDelta`, `reservedDelta`, `onHandAfter`, `reservedAfter`, `reason`, `performedBy`, `orderId?`, `createdAt`.
- `orderEvents`: append-only audit log of `previousStatus`, `newStatus`, `performedBy`, `notes`, `createdAt`.
- `idempotencyKeys`: unique `(tenantId, key)` prevents duplicate reservation/deduction from double-clicks or retries.

## 4. Database Index Strategy
| Collection | Index Keys | Purpose |
|---|---|---|
| `companies` | `{ slug: 1 }` (unique) | Tenant lookup & idempotent seed |
| `users` | `{ email: 1 }` (unique), `{ tenantId: 1, role: 1 }` | Auth lookup & tenant roster |
| `warehouses` | `{ tenantId: 1, code: 1 }` (unique) | Tenant-scoped warehouse resolution |
| `products` | `{ tenantId: 1, sku: 1 }` (unique), `{ tenantId: 1, category: 1, name: 1 }`, `{ tenantId: 1, name: 'text', sku: 'text' }` | Fast search, filter, SKU uniqueness |
| `customers` | `{ tenantId: 1, code: 1 }` (unique), `{ tenantId: 1, name: 1 }` | Customer selection & lookup |
| `inventory` | `{ tenantId: 1, productId: 1, warehouseId: 1 }` (unique), `{ tenantId: 1, warehouseId: 1, productId: 1 }` | Atomic reservation & warehouse views |
| `orders` | `{ tenantId: 1, orderNumber: 1 }` (unique), `{ tenantId: 1, status: 1, createdAt: -1 }`, `{ tenantId: 1, customerId: 1, createdAt: -1 }`, `{ tenantId: 1, status: 1, totalAmount: -1 }` | Fast lists, dashboard, AI queries |
| `stockMovements` | `{ tenantId: 1, productId: 1, createdAt: -1 }`, `{ tenantId: 1, orderId: 1 }`, `{ tenantId: 1, createdAt: -1 }` | Product ledger & audit trail |
| `orderEvents` | `{ tenantId: 1, orderId: 1, createdAt: 1 }` | Order timeline rendering |
| `idempotencyKeys` | `{ tenantId: 1, key: 1 }` (unique), `{ expiresAt: 1 }` (TTL) | Replay/double-click protection |
| `aiUsageLogs` | `{ tenantId: 1, userId: 1, createdAt: -1 }` | Token usage tracking |

## 5. Order Lifecycle & Stock Rules

```text
  [Sales creates]
        ▼
     DRAFT ──(Sales submits)──► SUBMITTED ──(Admin rejects)──► REJECTED
                                   │
                            (Admin approves)
                     [TX: RESERVE stock per item]
                                   ▼
                               APPROVED ──(Admin cancels)──► CANCELLED
                                   │                    [TX: RELEASE stock]
                           (Warehouse packs)
                                   ▼
                                PACKED ───(Admin cancels)──► CANCELLED
                                   │                    [TX: RELEASE stock]
                         (Warehouse dispatches)
                     [TX: DEDUCT onHand & RELEASE reserved]
                                   ▼
                              DISPATCHED
                                   │
                         (Warehouse delivers)
                                   ▼
                               DELIVERED
```

### Concurrency & Atomicity Guarantee
- Every reservation executes inside a MongoDB multi-document transaction using `session.withTransaction(...)` (with automatic retry on `TransientTransactionError`).
- Reservation uses conditional atomic update:
  `{ tenantId, productId, warehouseId, $expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, qty] } }` with `{ $inc: { reserved: qty } }`.
- Order status change uses conditional filter `{ tenantId, _id: orderId, status: expectedStatus }`.
- If any line item fails the stock check, the entire transaction aborts — zero partial reservations, zero orphan movements.
- Every state-changing endpoint requires an idempotency key (stored atomically in `idempotencyKeys` within the same transaction).

## 6. Role-Permission Matrix
| Permission | ADMIN | SALES | WAREHOUSE |
|---|:---:|:---:|:---:|
| `dashboard:read` | Yes | Yes | Yes |
| `inventory:read` | Yes | Yes | Yes |
| `inventory:write` (create/edit product) | Yes | No | No |
| `inventory:adjust` (stock adjustment) | Yes | No | No |
| `customer:read` | Yes | Yes | Yes |
| `customer:write` | Yes | Yes | No |
| `order:read` | Yes | Yes | Yes (approved+) |
| `order:create` / `order:submit` | Yes | Yes | No |
| `order:approve` / `order:reject` | Yes | No | No |
| `order:cancel` | Yes | No | No |
| `order:pack` / `order:dispatch` / `order:deliver` | Yes | No | Yes |
| `assistant:query` | Yes | Yes | Yes |
| `ai:usage:read` | Yes | Own | Own |

> Note: Server-side `requirePermission` also constrains data visibility (e.g. `WAREHOUSE` queries for orders scope to operational statuses unless explicitly expanded).

## 7. Rendering & Caching Strategy
| Route | Strategy | Rationale |
|---|---|---|
| `/login` | Dynamic / Client form | Auth session check redirects signed-in users |
| `/dashboard` | Dynamic SSR (uncached) | Live operational numbers must reflect mutations immediately |
| `/inventory` & `/inventory/[id]` | Dynamic SSR + Client filters | Fresh stock availability, URL query pagination |
| `/orders` & `/orders/[id]` | Dynamic SSR + Client actions | Live order state & reservations; never cache stock checks |
| `/assistant` | Dynamic SSR shell + Client SSE | Real-time streaming from OpenRouter or DB fallback |
| `/brand` | Static (SSG) | Public marketing site, zero DB dependency, fast LCP |
| `/api/*` | Dynamic Route Handlers | Authoritative DB operations & streaming endpoints |

## 8. Key Risks & Mitigations
1. **Cross-tenant data leakage:** Mitigated by deriving `tenantId` solely from verified DB membership via `getAuthContext()`, mandatory `tenantId` filter in every DAL helper, and automated cross-tenant tests.
2. **Overselling under race conditions:** Mitigated by conditional atomic `$expr` stock guards inside MongoDB replica-set transactions.
3. **Standalone MongoDB lacking transaction support:** Local dev uses replica-set `mongod` or Atlas M0; integration tests use `mongodb-memory-server` (`MongoMemoryReplSet`); startup/health check reports transaction capability.
4. **Paid AI spend or free-tier 429 outages:** Mitigated by enforcing verified `:free` / `openrouter/free` models only, server-side catalog pricing check, zero paid fallbacks, and deterministic DB-backed fallback mode.
5. **Next.js 16 conventions (`proxy.ts`, `cacheComponents`):** Keep `proxy.ts` strictly for optimistic routing; leave tenant-private routes dynamic/uncached rather than risking cross-tenant cache leaks.

## 9. Deployment Strategy (Free Tier Only)
- **Hosting:** Vercel Hobby
- **Database:** MongoDB Atlas M0 Free Cluster (replica set, supports transactions)
- **AI:** OpenRouter free-tier models (`openrouter/free` or verified `:free` model via env var)
- **CI:** GitHub Actions (free tier) — lint, typecheck, tests, build on every PR
