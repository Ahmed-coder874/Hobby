# HobbyTracker

An AI-based hobby planner and skill tracker with user authentication, hobby management, daily progress logging, analytics dashboards, and rule-based recommendations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/hobby-planner run dev` — run the frontend (port varies, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, shadcn/ui, Recharts, TanStack Query, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: express-session + bcryptjs (session cookies, `credentials: "include"`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/index.ts` — Drizzle schema: `usersTable`, `hobbiesTable`, `progressEntriesTable`
- `lib/api-client-react/src/` — generated React Query hooks + custom fetch with session cookie support
- `artifacts/api-server/src/routes/` — Express route handlers (auth, hobbies, progress, analytics, recommendations)
- `artifacts/hobby-planner/src/pages/` — React pages (auth, dashboard, hobbies, progress)

## Architecture decisions

- **PostgreSQL over SQLite**: `better-sqlite3` native bindings fail to compile on Replit; PostgreSQL is provided natively.
- **Session-cookie auth**: express-session with `SESSION_SECRET`; frontend sets `credentials: "include"` via `setDefaultFetchOptions` in `main.tsx`.
- **No retry on 4xx**: QueryClient configured to skip retries for client errors (401/403/404) so auth checks resolve immediately.
- **Contract-first API**: OpenAPI spec drives code generation; never hand-write fetch calls or Zod schemas for API types.
- **Rule-based recommendations**: Hobby categories are matched against a rule table; no external AI API needed.

## Product

- Sign up / log in with email + password
- Add hobbies with name, category, and description
- Log daily practice sessions (hours, tasks completed, notes)
- Dashboard: weekly activity bar chart, hobby distribution pie chart, summary stats (total hours, streak, most active hobby)
- AI-style recommendations based on your existing hobby categories

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `better-sqlite3` does NOT work on Replit (no native build support) — always use PostgreSQL.
- `setDefaultFetchOptions({ credentials: "include" })` must be called before any API requests; it lives in `artifacts/hobby-planner/src/main.tsx`.
- After any change to `lib/api-client-react/src/custom-fetch.ts`, run `pnpm run typecheck:libs` to rebuild before testing.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
