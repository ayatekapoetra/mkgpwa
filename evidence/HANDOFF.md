# REG-PR-FILTER-001 implementation handoff

Base: 87fbe794c50d331073014ba8c4b3ddb03193979a; historical merge lineage: fb07fff47d39c357d7b5173308d207341f3e96af.
Contract: approved PRD-MKG-001 v1 AC-01..08 plus authentic owner amendment 29 Oct 2026 12:51:59 WITA (task comments). SessionStorage replaces localStorage. Breakdown retains BD-001 pagination; all other filters omit page/offset and restore default page1.
Legacy local filter values are ignored, not read or migrated. No new local filter keys. Auth/token/preference/selection/draft storage is unchanged.

## Coverage and limits
AC-01: hook SSR/corrupt storage/failure/factory tests; build SSR compile.
AC-02: 48 official components + 3 existing standardizations (timesheet, order-payment, crew-work-activity) = 51 components; 52 distinct keys because daily activity plan/realized share one component. Full inventory: filter-inventory.json.
AC-03..07: shared hook unit tests and actual PR page source executed with deterministic React adapter and synthetic request/list boundary. Remounts simulate navigation, not browser routing. 22 tests pass. Browser actual DOM/navigation/network and live API results NOT RUN by FE; independent QA required, including multi-module representative samples, BU debounce, BD pagination/race and PR business list regressions.
AC-08: yarn build exit0, isolated API loopback 127.0.0.1:9, 178 static pages. NOT final staging configuration/build/deployment. Build includes type validity check; standalone typecheck NOT RUN (no new script). Existing nonfatal lint warnings in build retained; yarn lint --quiet exit0.
Logs contain cwd/command/start/end/exit. tests.log, inventory.log, lint.log, build.log. pr-red.log records prior regression reproduction; not browser E2E.

## Preservation and cross-application impact
No backend/HRIS/API schema, identifier, permissions, timezone conversion, synchronization or DB changes. Existing API parameter shapes and source of truth retained; only tab-scoped UI persistence changes. No production service, DB, notification, push or deploy.
Asset form unchanged from base; read-only release comparison previously showed only currency_code fallback IDR (already retained in base). Known AYA-211 duplicate offers PUT identifier defect remains outside this task, not fixed or QA-approved.
PR grouping/delete/narration/grand-total and mutate preserved; BU debounce preserved; Breakdown only one-line pagination option change.

## Per-file delta rationale (relative to pinned base)
- src/views/accounting/invoice-eksternal/detail.js: Adopt shared session filter hook, isolated module key and explicit reset; retain candidate API/list/business behavior.
- src/views/accounting/invoice-eksternal/form.js: Adopt shared session filter hook, isolated module key and explicit reset; retain candidate API/list/business behavior.
- src/views/scm/order-payment/PaymentProofManager.js: Adopt shared session filter hook, isolated module key and explicit reset; retain candidate API/list/business behavior.

## Reproduce
yarn install --frozen-lockfile --ignore-scripts (already performed, no lock changes)
node test/run-filter-verification.cjs tests
node test/run-filter-verification.cjs inventory
node test/run-filter-verification.cjs lint
node test/run-filter-verification.cjs build (serialize heavy builds; isolated loopback only)

Independent QA child t_21950441 must pin final commit/tree from board handoff, use its own workspace and verify actual UI/request flows. Release/deploy remains DevOps-gated. FE handoff is NOT QA PASS or Awaiting User Review.
