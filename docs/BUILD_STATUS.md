# Build Status & Rubric Tracker

## Current Status
- **Current Stage:** Checkpoint 1 — Awaiting user approval (`APPROVED CHECKPOINT 1`)
- **Completed Stages:**
  - Checkpoint 0 — Project inspection, stack verification, architecture & database design
  - Checkpoint 1 — Foundation, NextAuth v5 auth, RBAC, multi-tenancy, indexes, seed, login UI, suite shell (verified via automated tests, API tests, build, and SSR HTML checks)
- **Pending Stages:**
  - Checkpoint 2: Inventory app (250+ products/company, warehouses, ledger, server table)
  - Checkpoint 3: Orders app & transactional stock engine (1,100+ orders/company, concurrency tests)
  - Checkpoint 4: Live operational dashboard
  - Checkpoint 5: Premium D2C brand website (`/brand`)
  - Checkpoint 6: OpenRouter free-tier AI assistant (streaming + deterministic fallback)
  - Checkpoint 7: Quality, security, performance hardening & Playwright E2E
  - Checkpoint 8: Production deployment (Vercel Hobby + Atlas M0), README, AI_WORKFLOW, video script
- **Latest Checkpoint Approval:** Pending Checkpoint 1 review

## Planned Pull Requests (5+ Meaningful PRs)
1. `feat/foundation-auth-tenancy` — CP0 & CP1 (Foundation, auth, RBAC, multi-tenancy, app shell, CI)
2. `feat/inventory-module` — CP2 (Inventory CRUD, warehouses, stock ledger, server table, seed)
3. `feat/orders-inventory-engine` — CP3 (Orders, customers, ACID stock engine, concurrency tests, seed)
4. `feat/dashboard-brand-site` — CP4 & CP5 (Live dashboard aggregations + Soraia `/brand` D2C page)
5. `feat/ai-assistant-hardening` — CP6 & CP7 (OpenRouter streaming AI, fallback, E2E, docs, hardening)

## 100-Point Rubric Coverage Matrix
| Category | Max | Status | Evidence / Remaining Gaps |
|---|---:|---|---|
| Backend and data | 25 | Foundation Verified | MongoDB 7 replica-set (`rs0`) connected, 11 collections & 22 indexes verified, cross-tenant DAL isolation tested (`404` on foreign ID), server RBAC verified (`401`/`403`/`200`). Stock rules & concurrency land in CP3. |
| UI/UX and motion | 20 | Foundation Built | Clean Cadence SaaS shell, SCSS tokens + Tailwind v4 + shadcn/ui + React Icons, accessible login form with show/hide password & quick demo picker, responsive mobile `<dialog>` drawer, app switcher. Soraia `/brand` motion lands in CP5. |
| Working product | 15 | Foundation Running | Local dev & production build verified; all 6 demo accounts sign in & isolate cleanly. Full order flow lands in CP3; live Vercel deploy in CP8. |
| Code quality | 15 | Verified (CP1) | Strict TS (`noUncheckedIndexedAccess`), 0 lint errors, 64/64 source files <= 300 lines, Zod v4 validation, Vitest replica-set suite (11/11 passing). |
| AI workflow | 10 | In Progress | Capturing real prompts, peer-conflict fix (`sass@2` → `sass@1.109.0`), TS React 19 `ref` fix, and workflow notes for `AI_WORKFLOW.md`. |
| AI assistant | 5 | Pending | OpenRouter free-tier SSE streaming, usage logs, and deterministic fallback scheduled for CP6. |
| Git and GitHub | 5 | In Progress | Working on `feat/foundation-auth-tenancy` with incremental commits and `.github/workflows/ci.yml`. `gh` CLI not yet installed. |
| Video and README | 5 | Pending | Full README & 10–15 min timed demo script finalized in CP8. |
| **Total** | **100** | — | — |

## Architectural Decisions Log
1. **Modular monolith on Next.js 16.5.3 App Router:** Uses `proxy.ts` convention for optimistic routing while re-verifying auth/membership in MongoDB inside `requireAuthContext()` / `requirePageAuth()`.
2. **MongoDB native driver `7.10.1` (`node >= 20.19.0`) over `8.0.0`:** Ensures compatibility with Vercel Node 20/22/24/25 runtimes without forcing Node >= 22.24.
3. **`sass@^1.109.0` over `sass@2.3.0`:** Avoided upstream peerOptional conflict with `next@16.5.3` (`peerOptional sass@"^1.3.0"`).
4. **Dedicated local MongoDB replica set (`rs0` on `127.0.0.1:27018`):** Leaves existing standalone `mongod` on `27017` untouched while enabling real ACID multi-document transactions locally.
5. **Dynamic uncached private routes:** Build confirms `/dashboard`, `/inventory`, `/orders`, `/assistant`, `/login`, `/api/*` are `ƒ (Dynamic)` and `/brand` is `○ (Static)`.
6. **Hard 300-line source file cap:** Enforced via `npm run check:lines` (64/64 files pass).

## Known Issues & Environment Notes
- Automated Chrome browser visual inspection could not attach (`DevToolsActivePort` ENOENT — Chrome remote debugging is not enabled at `chrome://inspect/#remote-debugging`). Verified SSR HTML output of all routes instead; manual visual check requested at Checkpoint 1.
- `gh` CLI is not installed in PATH; check remote push/PR creation options before merging PR 1.
- `vercel` CLI is not installed yet (needed at CP8).
- `@types/bcryptjs` stub warning during `npm install` (can be removed in next PR cleanup).

## Checkpoint 1 Test Results
- `npm run check:lines`: PASS (64 files <= 300 lines)
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck`: PASS (0 errors)
- `npm run seed`: PASS (2 companies, 4 warehouses, 6 users, 22 indexes)
- `MONGOMS_SYSTEM_BINARY=/opt/homebrew/bin/mongod npm run test`: PASS (2 test files, 11/11 tests, 5.80s on `MongoMemoryReplSet`)
- `npm run build`: PASS (Next.js 16.5.3 Turbopack, compiled in 11.9s)
- Live API checks (`http://localhost:3000`): PASS (health `replicaSet:rs0`, 307/401 unauth, bad login rejected, all 6 logins succeeded, cross-tenant `404`, RBAC `200`/`403`)
- Live SSR HTML checks: PASS (`/`, `/login`, `/brand`, `/dashboard`, `/inventory`, `/orders`, `/assistant` — zero `__next_error__`, zero cross-tenant leakage)
