# NISQ Vanguard — API, Server Functions & Edge Functions

## 1. TanStack Start Server Functions

All primary interactive mutations and status queries run through typed TanStack Start Server Functions with `attachSupabaseAuth` (client Bearer JWT attachment) and `requireSupabaseAuth` (server JWT validation).

### `submitQuizAnswer` (`POST` — `src/lib/quiz.functions.ts` → `verifyQuizAnswerService`)
- **Auth**: Required (`Bearer <access_token>`).
- **Request**:
  ```json
  {
    "quizId": "uuid",
    "moduleId": "uuid",
    "courseId": "uuid",
    "selectedOption": 0
  }
  ```
- **Response**:
  ```json
  {
    "is_correct": true,
    "score": 100,
    "status": "PASSED",
    "attempt_number": 1,
    "explanation": "Correct! ...",
    "certificateNumber": "NISQ-CERT-AIFUND-2026-ABCD1234"
  }
  ```
- **Error Codes**: `SESSION_EXPIRED`, `QUIZ_INVALID`, `QUIZ_NOT_FOUND`, `ASSESSMENT_LOOKUP_FAILED`, `SERVER_CONFIG_ERROR`. Never exposes `correct_option`.

### `completeModule` (`POST` — `src/lib/academy.functions.ts` → `completeCourseModuleService`)
- **Auth**: Required.
- **Request**: `{ "courseSlug": "string", "moduleSlug": "string" }`
- **Behavior**: Verifies all mandatory module quizzes are passed (`>= 70%` or configured `passing_score`), persists lesson/module completion, evaluates badges, and triggers certificate issuance if all course requirements are met.
- **Error Codes**: `SESSION_EXPIRED`, `COURSE_NOT_FOUND`, `MODULE_NOT_FOUND`, `QUIZ_REQUIRED`.

### `getCourseCertificateStatus` (`POST` — `src/lib/certificate.functions.ts` → `evaluateCourseCertificateStatusService`)
- **Auth**: Required.
- **Request**: `{ "courseSlug": "string" }`
- **Response**: `{ "status": "ISSUED" | "READY_TO_CLAIM" | "NOT_COMPLETE" | "REVOKED" | "NOT_FOUND", ... }`

### `issueCertificate` (`POST` — `src/lib/certificate.functions.ts` → `evaluateAndIssueCertificateService`)
- **Auth**: Required.
- **Request**: `{ "courseSlug": "string" }`
- **Behavior**: Idempotent, single-flight deduplicated server validation across AI (`academy_courses`) and Cybersecurity (`courses`), A4 landscape PDF generation, SHA-256 hashing, private Storage upload, email job queuing, and audit logging.

### `getCertificateDownloadUrl` (`POST` — `src/lib/certificate.functions.ts` → `generateCertificateDownloadUrlService`)
- **Auth**: Required (must own the certificate and certificate must not be revoked).
- **Request**: `{ "certificateNumber": "NISQ-CERT-..." }`
- **Response**: `{ "downloadUrl": "https://...", "expiresInSeconds": 900 }`

### `getCertificate` (`GET` — `src/lib/certificate.functions.ts` → `lookupPublicCertificateService`)
- **Auth**: Public (calls `lookup_certificate_public` exact-match RPC).
- **Request**: `{ "certificateNumber": "NISQ-CERT-..." }`
- **Response**: `{ "found": boolean, "certificate": PublicCertificateRecord | null }`

---

## 2. HTTP API Routes (`src/routes/api/*`)

- `POST /api/chat`: Grounded IVVAB AI assistant streaming/chat endpoint.
- `POST /api/cron/certificates-email`: Secured (`Authorization: Bearer <CRON_SECRET>`) batch worker processing pending `certificate_email_jobs`.
- `POST /api/webhooks/resend`: Resend delivery/bounce webhook receiver verified with `RESEND_WEBHOOK_SECRET`.
- `GET|POST /api/progress`: Authenticated module progress endpoint (enforces `QUIZ_REQUIRED` check before marking modules complete).
- `POST /api/quiz/$moduleId`: Legacy batch module quiz grading endpoint (redacts answer keys from responses).
- `POST /api/check-url`, `POST /api/score`, `GET /api/live-threats`, `POST /api/agents/analyze`, `POST /api/agents/report`: Security tools & telemetry endpoints.

---

## 3. Supabase Edge Functions (`supabase/functions/*`)

- `supabase/functions/verify-assessment/index.ts`: Server-side quiz grading Edge Function using Supabase's built-in `SUPABASE_SERVICE_ROLE_KEY`.
- `supabase/functions/calculate-course-progress/index.ts`: Authoritative course completion percentage calculator across both divisions.
- `supabase/functions/issue-certificate/index.ts`: Authenticated certificate status/issuance helper.
- `supabase/functions/verify-certificate/index.ts`: Public certificate lookup via `lookup_certificate_public`.
