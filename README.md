# Pocket Shop — Automated QA Test Suite

Standalone Playwright + TypeScript black-box E2E and regression test suite for **Pocket Shop**. All catalog data is fetched dynamically at runtime via `GET api/products` (zero hardcoded SKUs), and tests run in parallel against cookie-isolated sessions (`fullyParallel: true`).

## Repository Structure

```text
pocket-shop-tests/
├── playwright.config.ts       # Trailing-slash BASE_URL normalization, Chromium project, parallel config
├── package.json               # Scripts: typecheck, test, test:happy, test:regression, report
├── tsconfig.json              # Strict TypeScript compiler config
├── src/
│   └── test-data.ts           # Live catalog fetcher (GET api/products), currency formatter, US address factory
├── tests/
│   ├── happy-path/            # Core E2E user workflows
│   │   ├── catalog-discovery.spec.ts
│   │   ├── cart-and-coupon.spec.ts
│   │   └── checkout-e2e.spec.ts
│   └── regression/            # Deterministic active-bug reproductions annotated with test.fail()
│       ├── bug-01-duplicate-checkout-idempotency.spec.ts
│       ├── bug-02-cross-session-order-idor.spec.ts
│       ├── bug-03-cart-public-cache-control.spec.ts
│       ├── bug-04-confirmation-final-total.spec.ts
│       └── bug-05-variant-merge-corruption.spec.ts
├── bug-reports/               # Reusable template + 6 live-verified Critical/High bug reports
│   ├── TEMPLATE.md
│   └── BUG-01..BUG-06*.md
└── TOOL_USE.md                # Environment, AI tooling, scaling workflow, and verification notes
```

## Prerequisites

- **Node.js** v22+
- A running **Pocket Shop** target:
  - Docker production build at `http://localhost:8080/shop/` (default), **or**
  - Local Vite dev server at `http://localhost:5173/`

## Setup

```bash
npm install
npx playwright install chromium
```

## Running the Suite

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run the full Playwright suite (`happy-path` + `regression`) |
| `npm run test:happy` | Run happy-path E2E workflows (`tests/happy-path/`) |
| `npm run test:regression` | Run active-bug regression specs (`tests/regression/`) |
| `npm run report` | Open the generated Playwright HTML report |

### Overriding `BASE_URL`

`playwright.config.ts` defaults to `http://localhost:8080/shop/` and normalizes any `BASE_URL` with a trailing `/` so relative test paths (`./`, `products/${slug}`, `api/products`) preserve subpath deployments like `/shop/`.

**Bash / macOS / Linux:**
```bash
# Docker production build (default)
BASE_URL=http://localhost:8080/shop/ npm test

# Local Vite dev server
BASE_URL=http://localhost:5173/ npm test
```

**Windows PowerShell:**
```powershell
# Docker production build (default)
$env:BASE_URL="http://localhost:8080/shop/"; npm.cmd test

# Local Vite dev server
$env:BASE_URL="http://localhost:5173/"; npm.cmd test
```

## Expected-Failure (`test.fail()`) Convention

- Active-bug regression specs (`BUG-01`, `BUG-02`, `BUG-03`, `BUG-04`, `BUG-05`) and the `BUG-06` cart line #1 tripwire in `tests/happy-path/cart-and-coupon.spec.ts` are annotated with Playwright's `test.fail(true, 'BUG-0X: ...')`.
- While each defect remains open in production, these tests fail on their exact intended assertion and Playwright reports the run as passing (exit code `0`). The moment a fix lands in the application, the corresponding test passes unexpectedly and Playwright fails red—prompting removal of `test.fail()` so the test becomes a permanent green regression guard.
- In `tests/happy-path/cart-and-coupon.spec.ts`, shipping-threshold (`$4.99` vs. `Free`) and `SAVE10` coupon calculations are exercised on **cart line #2** so pricing coverage stays unblocked without `{ force: true }` hacks, while a separate tightly scoped `test.fail()` tripwire guards **cart line #1** against `BUG-06`.

## Bug Reports Index

| ID | Title | Severity | Linked Automated Test |
| --- | --- | --- | --- |
| [BUG-01](bug-reports/BUG-01-duplicate-checkout-idempotency.md) | Duplicate Orders Created on Concurrent Checkout Requests with Same Idempotency Key | Critical | `tests/regression/bug-01-duplicate-checkout-idempotency.spec.ts` |
| [BUG-02](bug-reports/BUG-02-cross-session-order-idor.md) | Cross-Session Order PII Leak via Missing Ownership Check (IDOR) | Critical | `tests/regression/bug-02-cross-session-order-idor.spec.ts` |
| [BUG-03](bug-reports/BUG-03-cart-public-cache-control.md) | Session-Scoped Cart Endpoint Returns Public Cache-Control Header | Critical | `tests/regression/bug-03-cart-public-cache-control.spec.ts` |
| [BUG-04](bug-reports/BUG-04-confirmation-final-total-mismatch.md) | Order Confirmation Final Total Displays Subtotal Instead of Order Total | High | `tests/regression/bug-04-confirmation-final-total.spec.ts` |
| [BUG-05](bug-reports/BUG-05-variant-merge-corruption.md) | Adding a Second Variant of the Same Product Silently Merges into First Variant's Cart Line | High | `tests/regression/bug-05-variant-merge-corruption.spec.ts` |
| [BUG-06](bug-reports/BUG-06-prod-cart-backdrop-overlay.md) | Production `.cart-backdrop` Overlay Blocks Top Cart Drawer Controls | High | `tests/happy-path/cart-and-coupon.spec.ts` (line #1 tripwire) |
