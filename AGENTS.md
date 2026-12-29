# FinTrack Agent Instructions

## Project context

FinTrack is a company finance tracker with receipt scanning. Country-specific tax reporting is planned after the finance MVP.

Read [PROJECT_PLAN.md](PROJECT_PLAN.md) before starting a milestone. Inspect the actual files before reporting implementation progress; the plan records intent, while the code establishes what exists.

## Agreed stack

- Frontend: Next.js and TypeScript.
- Backend: Node.js, Express, and TypeScript.
- Database: PostgreSQL hosted through Supabase.
- Authentication: Supabase Auth.
- Receipt storage: private Supabase Storage.
- Request validation: Zod.
- Background workflows: Inngest.
- Receipt extraction: Azure Document Intelligence.
- Verification: Vitest and Supertest for backend behavior; Playwright for complete user workflows.

Express owns the business API and financial rules. Next.js handles the interface. Keep shared financial behavior in backend service modules used by routes and background workflows.

Preserve these technology choices unless the user revises them. The package manager, database access library, migration tool, UI library, and deployment configuration are not yet selected; inspect existing choices before introducing them.

## MVP boundaries

- Start with one company and one currency.
- Track payments already received or made.
- Support accounts, transactions, categories, receipts, cash summaries, exports, receipt scanning, and bank CSV reconciliation in the order defined in the plan.
- Defer unpaid invoice and bill workflows, payroll, inventory, multiple currencies, automatic bank connections, tax calculations, and government filing.
- Keep cash summaries clearly labeled. Cash remaining is not the same as profit or taxable income.

## Financial correctness

- Use PostgreSQL `NUMERIC` with decimal-safe application arithmetic, or currency-aware integer minor units. Do not use floating-point arithmetic for money calculations.
- Define rounding and amount serialization consistently. Preserve currency explicitly.
- Keep transfers separate from income and expenses. A transfer changes individual account balances without changing combined cash.
- Keep loans, owner contributions, and withdrawals separate from sales and operating expenses.
- Include opening balances consistently when calculating account balances.
- Save related financial changes and their audit entries atomically in a database transaction.
- Preserve who changed a financial record, when it changed, and the relevant previous and new values. Use traceable corrections or voiding for confirmed records.
- Keep missing or unknown tax amounts distinguishable from an explicit zero. Do not infer tax treatment from an expense category alone.

## Access and documents

- Verify authentication and company membership for every protected operation, including background workflows and file access.
- Do not trust a client-supplied company ID as authorization. Enforce company isolation in database queries and applicable database/storage policies.
- Direct database connections and privileged Supabase credentials may bypass row-level policies; enforce authorization explicitly for those paths.
- Keep receipt buckets private and provide authorized access to files. Validate upload types and sizes.
- Keep credentials server-side and out of source control, client bundles, logs, and error responses.

## Receipt and import workflows

- Preserve the original receipt separately from extraction results and confirmed transactions.
- Process extraction asynchronously through Inngest. Track pending, processing, review-ready, and failed outcomes with useful user-facing errors.
- Extraction produces an editable draft. Require user confirmation before it changes financial records.
- Allow a receipt to attach to an existing transaction instead of creating a duplicate expense.
- Make database writes and event handling safe to retry. Workflow retries do not guarantee exactly-once external side effects.
- Preview and validate bank CSV imports before saving them. Detect duplicates and provide a reconciliation workflow.

## Development and verification

- Implement the smallest complete workflow for the next milestone before expanding scope.
- Use schema migrations for database changes and retain database constraints alongside request validation.
- Prioritize verification of money precision, balances, transfers, edits/voids, company isolation, duplicate handling, and receipt confirmation.
- Run the checks appropriate to the change and report their actual results. Do not claim a test passed without running it.
- No application scaffold or executable project commands exist at initial handoff. Once tooling exists, document the real install, development, migration, and test commands in the repository.
- Update the status and next task in PROJECT_PLAN.md after a milestone or a material scope change. Preserve remaining work and distinguish decisions from implementation.
