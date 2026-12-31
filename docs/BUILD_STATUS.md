# Build Status & Rubric Tracker

## Current Status
- **Current Stage:** Checkpoint 2 — Awaiting user approval (`APPROVED CHECKPOINT 2`)
- **Completed Stages:**
  - Checkpoint 0 — Project inspection, stack verification, architecture & database design
  - Checkpoint 1 — Foundation, NextAuth v5 auth, RBAC, multi-tenancy, login UI, suite shell (`APPROVED CHECKPOINT 1`, merged as PR #1 `b8e517b`)
  - Checkpoint 2 — Inventory app: 500 seeded products (250/company), multi-warehouse available vs reserved stock, atomic adjustments, append-only ledger, reusable DataTable/Pagination/SearchInput/ModalDialog, server-side search/filter/sort/pagination, and replica-set integration tests
- **Pending Stages:**
  - Checkpoint 3: Orders app & transactional stock engine (1,100+ orders/company, concurrency tests)
  - Checkpoint 4: Live operational dashboard
  - Checkpoint 5: Premium D2C brand website (`/brand`)
  - Checkpoint 6: OpenRouter free-tier AI assistant (streaming + deterministic fallback)
  - Checkpoint 7: Quality, security, performance hardening & Playwright E2E
  - Checkpoint 8: Production deployment (Vercel Hobby + Atlas M0), README, AI_WORKFLOW, video script
- **Latest Checkpoint Approval:** `APPROVED CHECKPOINT 1`

## Pull Requests
1. `feat/foundation-auth-tenancy` → merged to `main` (`b8e517b`) — CP0 & CP1
2. `feat/inventory-module` → pushed, awaiting CP2 approval — CP2
3. `feat/orders-inventory-engine` — CP3 (planned)
4. `feat/dashboard-brand-site` — CP4 & CP5 (planned)
5. `feat/ai-assistant-hardening` — CP6 & CP7 (planned)

## 100-Point Rubric Coverage Matrix
| Category | Max | Status | Evidence / Remaining Gaps |
|---|---:|---|---|
| Backend and data | 25 | CP1–CP2 Verified | MongoDB 7 replica-set (`rs0`), 11 collections & 22 indexes, cross-tenant DAL isolation (`404`), server RBAC (`401`/`403`/`200`), 500 products / 1,000 warehouse rows / 940 opening movements, atomic negative-stock prevention (`409 INSUFFICIENT_STOCK`). Order reservation/concurrency engine lands in CP3. |
| UI/UX and motion | 20 | CP1–CP2 Built | Cadence SaaS shell, reusable `DataTable`, `SearchInput`, `Pagination`, `ModalDialog`, Inventory catalog, product detail warehouse cards, stock adjustment panel, and ledger view. Soraia `/brand` motion lands in CP5. |
| Working product | 15 | CP1–CP2 Running | Full auth + inventory flows live on `http://localhost:3000`. Full order flow lands in CP3; Vercel deploy in CP8. |
| Code quality | 15 | Verified (CP2) | Strict TS, 0 ESLint errors, 92/92 source files <= 300 lines, Zod v4 validation, **17/17 Vitest replica-set tests passing**. |
| AI workflow | 10 | In Progress | Documented real bugs caught: (1) `sass@2` peer conflict, (2) React 19 `ref` typing on `Input`, (3) Radix `DropdownMenuItem` unmounting nested logout `<form>`, (4) MongoDB replica-set `Promise.all` on one transaction `ClientSession` (`ConflictingOperationInProgress`), (5) React 19 `react-hooks/set-state-in-effect` in `SearchInput`, (6) `Pagination` RSC function-prop serialization error (`'use client'` removed, switched to `prevHref`/`nextHref`). |
| AI assistant | 5 | Pending | OpenRouter free-tier SSE streaming & deterministic fallback in CP6. |
| Git and GitHub | 5 | In Progress | PR #1 merged to `main` via `--no-ff`; PR #2 on `feat/inventory-module` with incremental commits & CI workflow. |
| Video and README | 5 | Pending | Full README & 10–15 min demo script finalized in CP8. |
| **Total** | **100** | — | — |

## Checkpoint 2 Test Results
- `npm run check:lines`: PASS (92/92 source files <= 300 lines)
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck`: PASS (0 errors)
- `npm run seed`: PASS (500 products, 1,000 inventory rows, 940 opening movements)
- `MONGOMS_SYSTEM_BINARY=/opt/homebrew/bin/mongod npm run test`: PASS (3 files, 17/17 tests, 3.29s on `MongoMemoryReplSet`)
- `npm run build`: PASS (compiled in 1.2s, 10/10 static pages)
- Live API checks (`http://localhost:3000`): PASS (401 unauth, 250 Meridian products / 13 pages, SKU search `MER-AUD-0001`, filters `low: 35 / out: 15`, pagination boundary `13→10 / 14→0`, cross-tenant `404`, movements `470`, Sales adjust `403`)
- Live SSR checks: PASS (`/inventory`, `/inventory/prd_mer_0001`, `/inventory/history` all `200`, zero cross-tenant leakage, zero errors)
