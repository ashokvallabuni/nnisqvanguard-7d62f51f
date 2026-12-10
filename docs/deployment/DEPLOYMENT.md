# NISQ Vanguard — Deployment & Operations Guide

## 1. Required Environment Variables

Configure the following environment variables in **Vercel Dashboard → Project Settings → Environment Variables** for both **Production** and **Preview**:

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Build & Runtime | Yes | Supabase project URL (`https://cbyoozhtubavksiolgxz.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Build & Runtime | Yes | Supabase publishable anon key |
| `SUPABASE_URL` | Server Runtime | Yes | Server-side Supabase URL (`https://cbyoozhtubavksiolgxz.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Runtime Only | **Yes (Critical)** | Required by Nitro server functions to read column-revoked quiz answer keys (`quizzes.correct_option`) and upload generated PDFs to the private `certificates` Storage bucket. **Never prefix with `VITE_`.** |
| `SITE_URL` | Server Runtime | Recommended | Canonical base URL (`https://nisqvanguard.in`) for certificate QR codes |
| `RESEND_API_KEY` | Server Runtime Only | Recommended | Automated certificate email dispatch |
| `MAIL_FROM` | Server Runtime | Optional | Verified sender address |
| `CRON_SECRET` | Server Runtime Only | Yes (for cron) | Authenticates `/api/cron/certificates-email` |

## 2. Database Migrations (`cbyoozhtubavksiolgxz`)

All migrations reside in `supabase/migrations/` and are strictly additive and idempotent.

If `npx supabase db push --linked` returns `HTTP 403 (LegacyDbConfigLoginRoleStatusError)` from local CLI, apply pending migrations directly in the **Supabase Dashboard → SQL Editor** in timestamp order:
1. `supabase/migrations/20261206000000_fix_has_role_anon_execute.sql`
2. `supabase/migrations/20261208000000_harden_assignments_rls_and_grants.sql`
3. `supabase/migrations/20261209000000_seed_cybersecurity_fundamentals_quizzes.sql` *(data already seeded on live DB)*
4. `supabase/migrations/20261209120000_secure_assessment_and_certificate_rpcs.sql`

## 3. Supabase Edge Functions Deployment

```bash
npx supabase functions deploy verify-assessment --project-ref cbyoozhtubavksiolgxz
npx supabase functions deploy calculate-course-progress --project-ref cbyoozhtubavksiolgxz
npx supabase functions deploy issue-certificate --project-ref cbyoozhtubavksiolgxz
npx supabase functions deploy verify-certificate --project-ref cbyoozhtubavksiolgxz
```

## 4. Build, Verification & Git Workflow

> **Important (Lovable Integration)**: Never rewrite published Git history (`git push --force`, `git rebase`, `git commit --amend`).

1. Run TypeScript & ESLint:
   ```bash
   npx tsc --noEmit
   npm run lint -- --quiet
   ```
2. Run unit, security/integration, course audit, and lab checks:
   ```bash
   npm run test:unit
   npm run test:security
   npm run audit:courses
   npm run test:labs:static
   ```
3. Run clean production build:
   ```powershell
   if (Test-Path .vercel/output) { Remove-Item -Recurse -Force .vercel/output }
   npm run build
   ```
4. Commit and push cleanly to `feature/polygon-certificate-anchor` and fast-forward `main`.
5. Confirm the latest commit shows **Ready** in the Vercel Dashboard for `https://nisqvanguard.in/`.
