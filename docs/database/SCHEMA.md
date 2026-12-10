# NISQ Vanguard — Database Schema (`cbyoozhtubavksiolgxz`)

## 1. Dual-Division Curriculum Tables

### AI & Emerging Technologies (`academy_*`)
- **`public.academy_divisions`**: `id (uuid PK)`, `name`, `slug`, `description`, `display_order`, `is_active`.
- **`public.academy_categories`**: `id (uuid PK)`, `division_id (FK -> academy_divisions.id)`, `name`, `slug`, `display_order`.
- **`public.academy_courses`**: `id (uuid PK)`, `category_id (FK)`, `title`, `slug (UNIQUE)`, `description`, `level`, `duration`, `is_published`, `is_available`, `display_order`. (18 published & available courses).
- **`public.academy_modules`**: `id (uuid PK)`, `course_id (FK -> academy_courses.id)`, `slug`, `title`, `description`, `display_order`.
- **`public.academy_lessons`**: `id (uuid PK)`, `module_id (FK -> academy_modules.id)`, `slug`, `title`, `content`, `lesson_type`, `estimated_minutes`, `is_published`, `display_order`.
- **`public.academy_exercises`**: `id (uuid PK)`, `lesson_id (FK -> academy_lessons.id)`, `title`, `instructions`, `exercise_type`, `dataset_id`, `expected_output`, `evaluation_criteria`.
- **`public.academy_quizzes`**: `id (uuid PK)`, `course_id (FK)`, `module_id (FK)`, `title`, `passing_score (int, default 70)`, `is_published`.
- **`public.academy_quiz_questions`**: `id (uuid PK)`, `quiz_id (FK -> academy_quizzes.id)`, `question`, `options (jsonb)`, `correct_answer (int)`, `explanation`, `display_order`.

### Cybersecurity & Defence Technologies
- **`public.learning_phases`**: `id (uuid PK)`, `slug`, `name`, `description`, `sort_order`.
- **`public.courses`**: `id (uuid PK)`, `phase_id (uuid nullable)`, `slug (UNIQUE)`, `title`, `description`, `level`, `tier`, `status`, `is_test (bool)`, `sort_order`.
- **`public.modules`**: `id (uuid PK)`, `course_id (FK -> courses.id)`, `slug`, `title`, `notes_md`, `duration_minutes`, `difficulty`, `tags`, `practice_labs`, `locked`, `sort_order`.
- **`public.lessons`**: `id (uuid PK)`, `module_id (FK -> modules.id)`, `slug`, `title`, `content_md`, `duration_minutes`, `sort_order`.
- **`public.quizzes`**: `id (uuid PK)`, `module_id (FK -> modules.id)`, `question`, `options (jsonb)`, `correct_option (int)`, `explanation`, `sort_order`.
- **`public.assignments`**: `id (uuid PK)`, `module_id (FK -> modules.id)`, `title`, `instructions`, `expected_answer` (revoked from client roles; exposed safely via `public.assignments_safe`).

## 2. Student Attempts & Progress Tables

- **`public.quiz_attempts`**: `id (uuid PK)`, `user_id (uuid)`, `quiz_id (FK -> quizzes.id)`, `selected_option (int)`, `is_correct (bool)`, `score (int)`, `attempt_number (int)`, `created_at`. Preserves full attempt history.
- **`public.academy_quiz_attempts`**: `id (uuid PK)`, `user_id (uuid)`, `quiz_id (FK -> academy_quizzes.id)`, `score (int)`, `passed (bool)`, `answers (jsonb)`, `attempted_at`.
- **`public.module_progress`**: `id (uuid PK)`, `user_id (uuid)`, `module_id (FK -> modules.id)`, `completed (bool)`, `quiz_score (int)`, `completed_at`, `updated_at`. Unique on `(user_id, module_id)`.
- **`public.academy_learning_progress`**: `id (uuid PK)`, `user_id (uuid)`, `course_id (FK -> academy_courses.id)`, `lesson_id (FK -> academy_lessons.id)`, `completion_status`, `completed_at`, `updated_at`. Unique on `(user_id, lesson_id)`.
- **`public.user_course_progress`**: Unified activity log keyed on `(user_id, module_id, quiz_id, assignment_id, progress_type)`.
- **`public.course_completions`**: `id (uuid PK)`, `user_id`, `course_id (FK -> courses.id)`, `certificate_id`, `total_modules`, `completed_modules`, `final_score`, `requirements_snapshot (jsonb)`, `completed_at`. Unique on `(user_id, course_id)`.

## 3. Certificates, Audit & Delivery Tables

- **`public.certificates`**: `id (uuid PK)`, `user_id (uuid)`, `course_id (uuid nullable FK -> courses.id; null for AI academy_courses)`, `certificate_number (UNIQUE)`, `recipient_name`, `course_title`, `final_score`, `pdf_path`, `pdf_sha256`, `verification_token`, `blockchain_status`, `blockchain_tx_hash`, `blockchain_network`, `email_status`, `revoked`, `revoked_at`, `revoked_reason`, `issued_at`.
- **`public.certificate_email_jobs`**: Queued/retried Resend email deliveries with `FOR UPDATE SKIP LOCKED` concurrency protection.
- **`public.blockchain_anchors`**: On-chain SHA-256 anchor tracking (`certificate_id`, `cert_id_hash`, `pdf_sha256`, `network`, `status`, `tx_hash`).
- **`public.certificate_audit_logs`**: Append-only audit events (`CERTIFICATE_ISSUED`, `CERTIFICATE_DOWNLOADED`, `COMPLETION_REJECTED_*`, `CERTIFICATE_REVOKED_BY_ADMIN`).

## 4. Security Policies, Column Grants & Database Functions

- **Row-Level Security (RLS)**: Enabled across student progress, quiz attempts, profiles, certificates, email jobs, and audit logs. Students can only read their own `certificates`, `module_progress`, `quiz_attempts`, `academy_learning_progress`, and `academy_quiz_attempts`.
- **Column-Level Privilege Hardening**:
  - `public.quizzes`: `anon` and `authenticated` are granted `SELECT` only on `(id, module_id, question, options, sort_order, created_at)` — `correct_option` and `explanation` are revoked.
  - `public.assignments`: `expected_answer` is revoked from `anon` and `authenticated`.
- **Private Storage Buckets**:
  - `certificates` (`public: false`): PDFs stored under `${user_id}/${certificate_number}.pdf`, accessed only via 15-minute signed URLs after ownership & non-revocation verification.
  - `academy-course-materials` (`public: false`).
- **Database Functions (`SECURITY DEFINER`, `SET search_path = public`)**:
  - `public.has_role(_user_id uuid, _role app_role)`
  - `public.lookup_certificate_public(lookup_number text)`: Exact certificate number lookup returning privacy-masked recipient name and SHA-256 digest without PII.
  - `public.claim_next_email_jobs(batch_size int, timeout_seconds int)`: Atomic worker lock claim.
  - `public.verify_quiz_answer_secure(p_quiz_id uuid, p_module_id uuid, p_course_id uuid, p_selected_option int)`: Server-side grading & attempt persistence RPC (`20261209120000_secure_assessment_and_certificate_rpcs.sql`).
