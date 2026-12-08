# Tool Use & AI Workflow Brief

## Local Development Setup

- **OS:** Microsoft Windows NT `10.0.26300.0` with Windows PowerShell `5.1.26100.9818`
- **Node.js:** `v22.23.5`
- **Docker:** `29.10.1, build c48360f` (packaged Pocket Shop target running at `http://localhost:8080/shop/`)
- **Test Stack (from `package.json`):**
  - `@playwright/test`: `^1.65.2` (Chromium)
  - `typescript`: `^7.0.2`
  - `@types/node`: `^26.6.11`

## AI Interfaces & Models Used

- **Gemini Desktop (Notebook) — `GEMINI 4 Neon Medium Thinking`:** Used for test architecture and planning, reviewing UI screenshots, critiquing scaling trade-offs in audit prompts, and reviewing gated checkpoint outputs.
- **Antigravity CLI (`agy`) — `Gemini 4 neon Medium`:** Used for read-only gray-box codebase audits, live DOM/API probing against the Docker target, scaffolding Playwright + TypeScript specs, and drafting structured bug reports.

## Workflow Architecture & Scaling Trade-Offs

### Gray-Box Discovery, Black-Box Automation
Codebase inspection was used strictly in a read-only capacity to accelerate risk discovery and confirm runtime boundaries, while keeping `pocket-shop-tests/` completely standalone and black-box:
- Zero imports from or edits to application source files.
- Zero hardcoded catalog snapshots—specs query `GET api/products` at runtime via `fetchCatalog(request)` and select test targets dynamically by schema criteria (such as multi-variant availability or price thresholds).
- Normalized trailing-slash `BASE_URL` handling with relative paths (`./`, `products/${slug}`, `api/products`) so the exact same suite runs unchanged against Docker (`/shop/`) and local dev (`/`).

### Iterating the Audit Workflow for Scale
Early exploratory passes that enumerated full seed catalogs and every UI control worked on a 6-product demo app, but that approach breaks down in real production codebases: at thousands of SKUs and hundreds of components, unbounded dumps exhaust model token limits, dilute signal with noise, and create brittle snapshot drift. The workflow was intentionally tightened to focus AI analysis on high-signal contracts, business invariants, and known locator edge cases rather than raw inventory dumps—ensuring test design scales with application complexity instead of data volume.

### Why Environment-Parity Checks Mattered
Relying solely on application-level code reading or local dev runs was not sufficient. While logic and API analysis surfaced core defects (`BUG-01` through `BUG-05`), validating against the packaged Docker build exposed production-only failures that do not reproduce in local development—including `BUG-06` (a production-only `.cart-backdrop` stacking overlap blocking cart controls) and a Linux case-sensitive static asset 404.

### Repository Hygiene
Raw agent audit artifacts and scratch scripts containing machine-specific absolute paths were kept strictly outside the git repository. Only portable test code, configuration, and live-verified documentation are committed.

## Human Verification & Anti-Flake Guardrails

- **Gated Checkpoints (Gates 1–4):** Work was executed in four sequential gates (Scaffolding + Checkout E2E → Remaining Happy-Path Specs → Live Bug Reproductions, Reports & Regression Specs → Docs & Clean-Room Verification) with human `git diff` inspection and explicit approval between every gate.
- **Interactive Browser Verification:** Workflows and failure states were inspected interactively using Playwright UI Mode and Debug Mode (`--ui`, `--debug`) rather than rubber-stamping headless logs.
- **Mandatory False-Green Verification:** Every `test.fail()` spec (all 5 regression specs in `tests/regression/` plus the `BUG-06` cart line #1 tripwire in `tests/happy-path/cart-and-coupon.spec.ts`) was executed *without* `test.fail()` first against `http://localhost:8080/shop/` to confirm it failed on its exact intended assertion (never a selector timeout or runtime error) before re-enabling `test.fail()`.
- **Anti-Flake Standards:** Zero `waitForTimeout()` sleeps and zero `{ force: true }` clicks anywhere in the suite; parallel execution safety was verified with `--repeat-each=2` across isolated browser contexts alongside strict `tsc --noEmit` typechecking.
