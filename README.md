# HEXAGON_AG16 — Intelligent Workforce Automation Suite

AI-powered employee lifecycle documentation and approval workflow platform for Hexagon Geosystems India. v1 implements the **Confirmation Process** end-to-end on top of one reusable workflow engine designed to onboard Offer, Appointment, Promotion, Transfer, Salary Review, Exit, Experience, and Relieving letters next with no schema changes.

## What's fully built (v1)

- **Confirmation workflow, end to end**: Case creation → Manager Review → HRBP Review → Letter Generation → Email → Closed, with role-based access at every step.
- **Generic workflow engine** (`lib/workflow-engine`): stage transitions, audit logging, and notifications are driven entirely by data in `workflow_types.stage_definition` — not hardcoded per letter type.
- **Document generation**: Confirmation Letter and Probation Extension Letter, generated as both DOCX and PDF, reproducing the exact wording/layout of the uploaded official templates with the real Hexagon letterhead.
- **AI Copilot** (`lib/ai/claude.ts`), 100% wired to the real Anthropic API (model `claude-sonnet-5`, no mock mode — every function throws if `ANTHROPIC_API_KEY` isn't set):
  - Summarize manager feedback
  - Suggest confirm vs. extend-probation (advisory only)
  - Rewrite any comment professionally
  - Draft the employee notification email
  - Detect missing/inconsistent case information before letter generation
  - Free-form workflow Q&A assistant
  - Every call is logged to `ai_interactions` for audit/cost tracking.
- **RBAC**: Reporting Manager / HRBP / HR Operations / Admin, enforced both in Postgres RLS and in every API route via `lib/auth/rbac.ts`.
- **Dashboard, Confirmations, Employees, Generated Letters, Templates, Analytics, Audit Logs, AI Assistant, Settings** — all reading live Supabase data.
- **Daily cron** (`/api/cron/check-due-confirmations`) that auto-opens a confirmation case 30 days before an employee's probation ends.

## Phase 2 (scaffolded, not yet built)

Transfers, Promotions, Salary Reviews, and Exit Management are registered as `workflow_types` in the schema (so the engine already knows their stage pipelines) but don't have dedicated UI yet — the sidebar marks them "Phase 2" rather than linking to a dead page. Building one is: add a letter generator function + a route folder that mirrors `app/api/workflows/confirmation/`, reusing `engine.ts` as-is.

## Tech stack

Next.js 15 (App Router) · TypeScript · TailwindCSS · NextAuth (Credentials + Supabase Auth) · Supabase Postgres + Storage · Anthropic Claude API · Resend · `docx` + `pdf-lib` · Vercel.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in every value below
```

1. **Supabase**: create a project, run `supabase/schema.sql` in the SQL editor, then create a `generated-letters` Storage bucket (private). Copy the project URL + anon key + service role key into `.env.local`.
2. **Auth users**: create the demo accounts listed at the top of `supabase/seed.sql` in Supabase Auth (any password), copy their UUIDs into the seed file, then run `supabase/seed.sql`.
3. **Anthropic**: create an API key at [console.anthropic.com](https://console.anthropic.com) → `ANTHROPIC_API_KEY`.
4. **Resend**: create an API key + verified sending domain → `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.
5. **NextAuth**: `openssl rand -base64 32` → `NEXTAUTH_SECRET`.
6. **Cron**: pick any secret string → `CRON_SECRET`; set `SYSTEM_HR_OPERATIONS_USER_ID` to the seeded service-account UUID.

```bash
npm run dev
```

## Deploy to Vercel

Push to GitHub, import into Vercel, paste in the same env vars, deploy. `vercel.json` already registers the daily cron. Vercel serverless has no LibreOffice, so PDF and DOCX are generated independently from the same data object (see `lib/documents/pdf-generator.ts`) rather than by converting one to the other.

## Folder map

```
supabase/schema.sql          full DB schema + RLS + workflow_types seed
supabase/seed.sql            demo users + sample employees
src/lib/workflow-engine/     the reusable engine (createCase, advanceStage)
src/lib/documents/           DOCX + PDF generators, storage + signed URLs
src/lib/ai/claude.ts         every AI Copilot function, one file, one client
src/lib/auth/                NextAuth config + requireUser/requireRole RBAC
src/app/api/workflows/       Confirmation workflow routes (template for Phase 2)
src/app/(dashboard)/         all UI pages
```
