# FinTrack

Company cash tracker built with Next.js, TypeScript, Express, Supabase Auth, and PostgreSQL on Supabase.

## Local setup

Requirements: Node.js 20.9+ and an npm version with workspace support. Copy `.env.example` to `.env.local` and fill in the Supabase project URL, publishable key, and PostgreSQL pooler connection string. Put the database password in `DATABASE_PASSWORD`; the API encodes it safely into the connection URI. Keep the password in this ignored local file and out of source control. The API and Next.js config load this root file during local development.

Apply `supabase/migrations/202612160001_foundation.sql` to the Supabase project using the Supabase SQL editor or the project's migration workflow. The API uses an explicit company membership check for every company-scoped query because its PostgreSQL connection does not rely on the caller's RLS context.

```powershell
npm install
npm run dev
```

The web app runs at `http://localhost:3000`; the API runs at `http://localhost:4000`. The first screen supports Supabase email/password sign-up and sign-in, one-company setup, and creation of cash or bank accounts with opening balances.

Run the backend checks with:

```powershell
npm run test --workspace @fintrack/api
```

Environment variables are listed in `.env.example`. For separate deployment origins, set `NEXT_PUBLIC_API_URL` at web build time and `WEB_ORIGIN` for the API. Configure Supabase Auth email confirmation and redirect URLs in the Supabase dashboard.

## Money and access decisions

- Opening balances use PostgreSQL `NUMERIC(18,2)` and are accepted and returned as decimal strings. Application code never converts money to JavaScript `number`.
- The company currency is explicit and is copied to each account; database checks keep them consistent.
- Company creation and owner membership are atomic. Account creation and its audit entry are atomic.
- Supabase Auth validates bearer tokens. The API derives company scope from the authenticated user's membership and never accepts a client-supplied company ID as authorization.
- PostgreSQL connects through the IPv4 session pooler and verifies TLS with Supabase's project CA certificate at `supabase/prod-ca-2021.crt`.
- RLS is enabled for the foundation tables. Direct API database access still uses explicit membership-scoped queries.

## Current implementation

Phase 1 foundation is underway. Sign-in, one-company setup, account creation, opening balances, membership checks, initial constraints, and account creation audit records are implemented. The Supabase project and schema are configured, and the project Auth site URL is set to localhost. `npm run build` passed for both apps and `npm run test --workspace @fintrack/api` passed (2 tests). The local `DATABASE_PASSWORD` is intentionally blank in `.env.local`; enter the password you set for the project there before starting the API. Then verify sign-in, company/account setup, and unauthorized access against the live project before calling Phase 1 complete.
