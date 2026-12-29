# FinTrack Project Plan

Last updated: 2026-12-16

## Product goal

Build a web application that helps a company record financial activity, retain supporting receipts, understand cash movement, and export records for an accountant. Add country-specific tax reporting after the finance tracker is reliable.

## Agreed technology

| Component | Choice |
| --- | --- |
| Frontend | Next.js + TypeScript |
| Backend API | Node.js + Express + TypeScript |
| Database | PostgreSQL through Supabase |
| Authentication | Supabase Auth |
| Receipt files | Private Supabase Storage |
| Request validation | Zod |
| Background workflows | Inngest |
| Receipt extraction | Azure Document Intelligence |
| Backend tests | Vitest + Supertest |
| Complete workflow tests | Playwright |

Express handles authorization, financial operations, reports, and receipt confirmation. Inngest coordinates background work; the deployed application executes processing code, and Azure extracts receipt fields.

See [AGENTS.md](AGENTS.md) for implementation instructions and financial invariants.

## MVP scope

Support one company, one currency, and payments already received or made. Allow multiple cash or bank accounts within the company.

The complete MVP includes manual transactions, categories, transfers, separate funding transaction types, receipts, change history, cash reports, CSV exports, receipt extraction, bank CSV import, and reconciliation.

Later features include unpaid invoices and bills, payroll, inventory, multiple currencies, automatic bank connections, budgets, forecasting, and tax reporting or filing.

## Development phases

All phases are currently unstarted. Phases 1-4 produce an internal prototype; complete phases 5-7 for the agreed MVP.

### Phase 1: Foundation

- Scaffold the Next.js frontend and Express API with TypeScript.
- Establish configuration, database migrations, and a documented local development workflow.
- Implement sign-in, company setup and membership checks, accounts, opening balances, and company currency/financial-year settings.
- Establish the money representation and initial database constraints.

**Complete when:** a user can sign in, create their company and account, and enter an opening balance; unauthorized access is rejected.

### Phase 2: Transactions

- Record income, expenses, transfers, loans, owner contributions, and withdrawals.
- Add default/custom categories and an uncategorized state.
- Implement transaction lists, search, filters, edits, voiding, and audit history.
- Calculate account balances consistently.

**Complete when:** users can manage manual transactions and balances remain correct after transfers, edits, and voids. Funding remains separate from sales.

### Phase 3: Receipts and review

- Upload and retrieve receipt images/PDFs privately.
- Attach documents to transactions and retain supplier/customer details, document dates, references, and notes.
- Add review filters for missing documents and uncategorized transactions.
- Keep document storage separate from financial records, with room for later extraction results and status.

**Complete when:** users can find the supporting document for a transaction and access is restricted to authorized company members.

### Phase 4: Reports and exports

- Show account balances, monthly cash received and spent, and category summaries.
- Support date ranges and drill-down from totals to underlying transactions.
- Export transactions and summaries as CSV for accountant review.

**Complete when:** reports reconcile with the transaction list and transfers/funding are presented appropriately. Cash reports make no claim to be statutory accounts or tax returns.

### Phase 5: Receipt scanning

- Trigger an Inngest workflow after upload and call Azure Document Intelligence.
- Extract merchant, date, total, currency, and tax amount when available; optionally suggest a category.
- Save extraction results as drafts, retain original files, and show processing status and failures.
- Show editable fields beside the receipt, flag missing or uncertain values, and require confirmation.
- Support matching an existing transaction and protect against duplicates during retries.
- Evaluate extraction against representative receipts from the intended users before treating the integration as ready.

**Complete when:** users can upload, review, correct, and confirm a receipt or attach it to an existing transaction without duplicate expenses. Start with receipt totals; defer individual item extraction.

### Phase 6: Bank CSV import and reconciliation

- Add column mapping, import preview, input validation, and duplicate handling.
- Allow comparison of recorded activity and closing balances against bank statements.
- Make repeated imports safe and surface discrepancies for review.

**Complete when:** users can import a month of bank activity, resolve discrepancies, and repeat an import without adding duplicates.

### Phase 7: Release readiness

- Verify access controls, private uploads, error handling, and failure recovery.
- Establish and test restoration of both database records and receipt files.
- Verify the complete monthly workflow and document deployment and operation.

**Complete when:** a user can record or import a month of activity, categorize it, retain receipts, reconcile balances, and export records without developer assistance.

## Future tax reporting

Select a country, business type, and tax type before defining calculations or forms. The jurisdiction is not yet chosen.

Start with accountant-facing tax summaries and exports. Treat direct government submission as a separate integration. Have applicable calculations validated against authoritative rules and domain expertise, with rules versioned by jurisdiction and effective period.

Preserve source documents, relevant dates/references, known tax amounts, and audit history throughout the MVP so this extension has reliable inputs.

## Current status

- Fixed authentication form submission to include the clicked button, so Create account calls sign-up and Sign in calls password login. Previously both buttons attempted login. Browser verification intercepted external requests and confirmed both endpoint selections without creating an account; the frontend production build passed. Actual user sign-up/sign-in still needs verification against Supabase.
- Phase 1 implementation is underway. The workspace now has Next.js and Express TypeScript applications, Supabase email/password sign-in, company setup, member-scoped account endpoints, opening-balance capture, and a PostgreSQL foundation migration. A free Supabase organization and Singapore project have been created, and the foundation SQL was applied successfully in the Supabase SQL editor.
- Company creation and owner membership are written atomically. Account creation and its audit record are written atomically. Account amounts use `NUMERIC(18,2)` and cross the API as decimal strings; company currency is explicit and constrained against account currency.
- Supabase setup: free FinTrack organization and Singapore project created; foundation migration applied successfully; email provider and sign-up are enabled, email confirmation is enabled, and Site URL is `http://localhost:3000`. The publishable key and connection details are in ignored `.env.local`; the database password is left blank for the user to enter locally.
- `npm run build` passes for API and web. `npm run test --workspace @fintrack/api` passes (2 tests: protected route rejects missing auth; health route is public). npm reports zero vulnerabilities after moving to patched Next.js and Vitest versions.
- Local setup choices: npm workspaces; `pg` for PostgreSQL connections; versioned SQL files under `supabase/migrations` for schema changes; a small custom CSS interface; no hosting choice yet.
- Actual repository inspection found no prior application code or Git repository. The project URL and publishable key are configured locally. The live database connection and end-to-end workflow are not yet verified because `.env.local` still needs the database password; Phase 1 completion has not been confirmed.

## Next task

Finish local Supabase environment setup by entering the database password in ignored `.env.local`, then verify the Phase 1 completion flow:

**Sign in -> create company -> create account -> enter opening balance -> confirm unauthorized access is rejected.**

Then continue the first complete transaction flow by adding income and expenses and confirming the resulting account balance. Keep this work in the backend service/API and database together, with decimal-safe arithmetic and audit history. Product, stack, and financial rules above remain in force. Tax jurisdiction and unpaid invoice/bill support remain future product decisions.
