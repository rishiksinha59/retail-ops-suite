# Build Status & Rubric Tracker

## Current Status
- **Current Stage:** Checkpoint 6 — Awaiting user approval (`APPROVED CHECKPOINT 6`)
- **Completed Stages:**
  - Checkpoint 0 — Project inspection & architecture plan
  - Checkpoint 1 — Foundation, NextAuth v5, RBAC, multi-tenancy (`APPROVED CHECKPOINT 1`, merged `b8e517b`)
  - Checkpoint 2 — Inventory app, 500 products, ledger, reusable table (`APPROVED CHECKPOINT 2`, merged `dd790b0`)
  - Checkpoint 3 — Orders app, customers, ACID stock engine, concurrency tests (screenshot verified & merged `177e627`)
  - Checkpoint 4 — Live operational dashboard with Recharts (`APPROVED CHECKPOINT 4`)
  - Checkpoint 5 — Static public **Soraia** D2C brand page (`APPROVED CHECKPOINT 5`, merged `41a1078`)
  - Checkpoint 6 — OpenRouter free-tier streaming AI assistant, allowlisted DB intents, role limits, token usage logger, and deterministic fallback
- **Pending Stages:**
  - Checkpoint 7: QA/security/perf hardening, `README.md`, `AI_WORKFLOW.md`, timed video script
  - Checkpoint 8: Production deployment (Vercel Hobby + Atlas M0 + OpenRouter free) & final rubric audit
- **Latest Checkpoint Approval:** `APPROVED CHECKPOINT 5`

## Pull Requests
1. `feat/foundation-auth-tenancy` → merged to `main` (`b8e517b`) — CP0 & CP1
2. `feat/inventory-module` → merged to `main` (`dd790b0`) — CP2
3. `feat/orders-inventory-engine` → merged to `main` (`177e627`) — CP3
4. `feat/dashboard-brand-site` → merged to `main` (`41a1078`) — CP4 & CP5
5. `feat/ai-assistant-hardening` → pushed, awaiting CP6 approval — CP6 & CP7

## 100-Point Rubric Coverage Matrix
| Category | Max | Status | Evidence / Remaining Gaps |
|---|---:|---|---|
| Backend and data | 25 | CP1–CP3 Verified | Replica-set ACID transactions, sequential session ops, deterministic lock ordering, dual idempotency protection, partial rollback verified, **2-way & 5-way race tests pass**, **1,694===1,694 seed reservation coherence**, **0 negative stock rows**, cross-tenant `404`, RBAC `403`. |
| UI/UX and motion | 20 | CP1–CP3 Built | Clean Cadence shell, Inventory & Orders apps, 6-step `OrderTimeline`, multi-item order composer, customer directory. Soraia `/brand` motion lands in CP5. |
| Working product | 15 | CP1–CP3 Running | Full `Draft → Submitted → Approved → Packed → Dispatched → Delivered` (+ `Rejected`/`Cancelled`) live on `http://localhost:3000`. Vercel deploy in CP8. |
| Code quality | 15 | Verified (CP3) | Strict TS, 0 ESLint errors, **118/118 source files <= 300 lines**, Zod v4 validation, **25/25 Vitest replica-set tests pass across 3 runs**. |
| AI workflow | 10 | In Progress | Full log in `docs/CHECKPOINTS.md` capturing real bugs caught across CP1–CP3. |
| AI assistant | 5 | Pending | OpenRouter free-tier SSE streaming & deterministic fallback in CP6. |
| Git and GitHub | 5 | In Progress | PR #1 & #2 merged to `main`; PR #3 on `feat/orders-inventory-engine` with incremental commits & CI. |
| Video and README | 5 | Pending | Full README & timed demo script finalized in CP8. |
| **Total** | **100** | — | — |

## Checkpoint 3 Test Summary
- `npm run check:lines`: PASS (118/118 <= 300 lines)
- `npm run lint` & `npm run typecheck`: PASS (0 errors)
- `npm run build`: PASS (compiled in 1.47s)
- `npm run test` (3 consecutive runs on `MongoMemoryReplSet`): PASS (6 files, 25/25 tests each run)
- DB invariant audit: `badInv: 0`, `totalResInv: 1694`, `totalResOrders: 1694`, `coherent: true`
- Live API & SSR checks: PASS (`401`, `1100` orders, `97` pending > ₹50k, Warehouse `draftsVisible: 0`, cross-tenant `404`, Sales approve `403`, all 4 SSR pages `200 ok=true`)
