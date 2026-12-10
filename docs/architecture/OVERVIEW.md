# NISQ Vanguard — Architecture Overview

## 1. Layered Codebase Structure

The NISQ Vanguard web platform (`https://nisqvanguard.in/`) is built on **React 19**, **Vite 8**, **TypeScript**, **TanStack Start / TanStack Router**, and **Supabase** (`cbyoozhtubavksiolgxz`), organized into three explicit application layers plus file-based routing, migrations, Edge Functions, and automated verification suites:

```text
src/
├── frontend/                     # Presentation, feature hooks, UI components, and client adapters
│   ├── app/providers/            # Root React context provider exports (Auth, Theme, IVVAB Chat)
│   ├── components/branding/      # Reusable official NISQ wolf-and-shield watermark (WolfWatermark)
│   └── features/
│       ├── academy/              # Division & course access utilities
│       ├── assessments/          # Client quiz submission service adapter
│       ├── certificates/         # CertificateStatusCard & resilient status/claim/download client
│       └── progress/             # Client module completion service adapter
│
├── backend/                      # Server-only repositories, business services, policies, and integrations
│   ├── clients/supabase.server.ts# Safe service-role & authenticated-JWT DB client resolver
│   ├── policies/                 # Course access policies (including mslalith95@gmail.com Agentic AI rule)
│   ├── validators/               # Server-side Zod payload validation
│   ├── repositories/             # Unified DB access for courses, assessments, progress, and certificates
│   ├── integrations/             # A4 landscape PDF generator integration (pdf-lib + QRCode)
│   └── services/                 # Authoritative business logic:
│       ├── assessment-verification.service.ts
│       ├── course-progress.service.ts
│       └── certificate-lifecycle.service.ts
│
├── shared/                       # Cross-layer TypeScript contracts, Zod schemas, and constants
│   ├── constants/                # Passing thresholds, division keys, restricted emails, brand asset paths
│   ├── schemas/                  # Zod input schemas shared between client adapters and server validators
│   ├── contracts/                # Response & domain interfaces
│   └── types/
│
├── routes/                       # TanStack File-Based Router entrypoints (preserves all public & auth URLs)
└── integrations/supabase/        # Single authoritative client & server Supabase SDK singletons
```

## 2. Authentication & Authorization Flow

1. **Client Session**: Managed via `src/integrations/supabase/client.ts` (`persistSession: true`, `autoRefreshToken: true`) and exposed through `AuthProvider` (`src/lib/auth-context.tsx`).
2. **Server Function Middleware**: `attachSupabaseAuth` (`src/integrations/supabase/auth-attacher.ts`) attaches `Authorization: Bearer <jwt>` to TanStack Start server function requests, and `requireSupabaseAuth` (`src/integrations/supabase/auth-middleware.ts`) validates the JWT with Supabase Auth before invoking any protected handler.
3. **Course Access Policies**: Enforced consistently via `src/backend/policies/access-control.policy.ts`, preserving the explicit `agentic-ai` restriction for `mslalith95@gmail.com` and exempting internal `zz-*` test courses from student-facing quizzes.

## 3. Assessment Verification Data Flow

1. Student selects an option and clicks **Check Answer** on `/learn/$slug/$moduleSlug`.
2. Frontend submits `{ quizId, moduleId, courseId, selectedOption }` to `submitQuizAnswer` (`src/lib/quiz.functions.ts` → `verifyQuizAnswerService`).
3. `assessment.repository.ts` looks up the authoritative answer key strictly on the server:
   - **Cybersecurity & Defence division**: `public.quizzes` (`correct_option`, `explanation` — revoked from client JWTs via column-level `GRANT`s and read server-side via service-role or `verify_quiz_answer_secure` `SECURITY DEFINER` RPC).
   - **AI & Emerging Technologies division**: `public.academy_quiz_questions` + `public.academy_quizzes` (`correct_answer`, `passing_score`).
4. Score and pass/fail status are computed on the server, full attempt history is recorded (`quiz_attempts` or `academy_quiz_attempts`), progress is updated (`module_progress` / `user_course_progress`), and `{ is_correct, score, status, attempt_number, explanation }` is returned—never exposing `correct_option`.

## 4. Certificate Lifecycle

1. **Status & Eligibility (`evaluateCourseCertificateStatusService`)**: Evaluates required modules/lessons and passed quizzes across both `academy_courses` and `courses`. Uses `getServerDbClient(userSupabase)` plus a read-only RLS fallback in `certificate.api.ts` so certificate status loads reliably even if `SUPABASE_SERVICE_ROLE_KEY` is omitted.
2. **Issuance (`evaluateAndIssueCertificateService`)**: Single-flight deduplicated, verifies 100% module/lesson completion and passing quiz attempts, prevents duplicates per `(user_id, course)`, generates an A4 landscape warm-white/Navy PDF with the official NISQ wolf-and-shield emblem and QR code (`src/lib/certificates/pdf-generator.ts`), computes SHA-256, uploads to the private `certificates` Storage bucket (`${userId}/${certNumber}.pdf`), records audit & email jobs, and exposes time-limited signed download URLs (`getCertificateDownloadUrl`).
3. **Public Verification (`lookupPublicCertificateService`)**: Calls `public.lookup_certificate_public(lookup_number)` (`SECURITY DEFINER` RPC) to return privacy-masked recipient name, course title, issuance date, score, revocation status, and PDF SHA-256 hash without exposing `user_id` or student email.
