export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type AcademyDivisionRow = { id: string; name: string; slug: string; description: string; display_order: number; is_active: boolean; created_at: string; updated_at: string };
type AcademyCategoryRow = { id: string; division_id: string; name: string; slug: string; description: string; display_order: number; created_at: string };
type AcademyCourseRow = { id: string; category_id: string; title: string; slug: string; description: string; level: string; duration: number; thumbnail_url: string | null; learning_objectives: string[]; prerequisites: string[]; is_published: boolean; is_available: boolean; display_order: number; created_at: string; updated_at: string };
type AcademyModuleRow = { id: string; course_id: string; slug: string; title: string; description: string; display_order: number; created_at: string };
type AcademyLessonRow = { id: string; module_id: string; slug: string; title: string; content: string; lesson_type: string; estimated_minutes: number; video_url: string | null; document_url: string | null; display_order: number; is_published: boolean; created_at: string; updated_at: string };
type AcademyDatasetRow = { id: string; name: string; description: string; original_source: string; source_url: string; license: string; format: string; schema_description: string; safety_classification: string; last_validated_on: string; created_at: string };
type AcademyExerciseRow = { id: string; lesson_id: string; title: string; instructions: string; exercise_type: string; dataset_id: string | null; expected_output: string; evaluation_criteria: string; display_order: number };
type AcademyQuizRow = { id: string; course_id: string; module_id: string; title: string; passing_score: number; is_published: boolean };
type AcademyQuizQuestionRow = { id: string; quiz_id: string; question: string; options: Json; correct_answer: number; explanation: string; display_order: number };
type AcademySourceRow = { id: string; name: string; official_url: string; source_type: string; created_at: string };
type AcademyLessonSourceRow = { lesson_id: string; source_id: string; topic: string; accessed_on: string };
type AcademyEnrollmentRow = { id: string; user_id: string; course_id: string; enrolled_at: string; status: string };
type AcademyProgressRow = { id: string; user_id: string; course_id: string; lesson_id: string; completion_status: string; completed_at: string | null; updated_at: string };
type AcademyQuizAttemptRow = { id: string; user_id: string; quiz_id: string; score: number; passed: boolean; answers: Json; attempted_at: string };

export type Database = {
 // Allows to automatically instantiate createClient with right options
 // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
 __InternalSupabase: {
 PostgrestVersion: "14.5";
 };
 graphql_public: {
 Tables: {
 [_ in never]: never;
 };
 Views: {
 [_ in never]: never;
 };
 Functions: {
 graphql: {
 Args: {
 extensions?: Json;
 operationName?: string;
 query?: string;
 variables?: Json;
 };
 Returns: Json;
 };
 };
 Enums: {
 [_ in never]: never;
 };
 CompositeTypes: {
 [_ in never]: never;
 };
 };
 public: {
 Tables: {
 academy_divisions: { Row: AcademyDivisionRow; Insert: Partial<AcademyDivisionRow>; Update: Partial<AcademyDivisionRow>; Relationships: []; };
 academy_categories: { Row: AcademyCategoryRow; Insert: Partial<AcademyCategoryRow>; Update: Partial<AcademyCategoryRow>; Relationships: []; };
 academy_courses: { Row: AcademyCourseRow; Insert: Partial<AcademyCourseRow>; Update: Partial<AcademyCourseRow>; Relationships: []; };
 academy_modules: { Row: AcademyModuleRow; Insert: Partial<AcademyModuleRow>; Update: Partial<AcademyModuleRow>; Relationships: []; };
 academy_lessons: { Row: AcademyLessonRow; Insert: Partial<AcademyLessonRow>; Update: Partial<AcademyLessonRow>; Relationships: []; };
 academy_datasets: { Row: AcademyDatasetRow; Insert: Partial<AcademyDatasetRow>; Update: Partial<AcademyDatasetRow>; Relationships: []; };
 academy_exercises: { Row: AcademyExerciseRow; Insert: Partial<AcademyExerciseRow>; Update: Partial<AcademyExerciseRow>; Relationships: []; };
 academy_quizzes: { Row: AcademyQuizRow; Insert: Partial<AcademyQuizRow>; Update: Partial<AcademyQuizRow>; Relationships: []; };
 academy_quiz_questions: { Row: AcademyQuizQuestionRow; Insert: Partial<AcademyQuizQuestionRow>; Update: Partial<AcademyQuizQuestionRow>; Relationships: []; };
 academy_sources: { Row: AcademySourceRow; Insert: Partial<AcademySourceRow>; Update: Partial<AcademySourceRow>; Relationships: []; };
 academy_lesson_sources: { Row: AcademyLessonSourceRow; Insert: Partial<AcademyLessonSourceRow>; Update: Partial<AcademyLessonSourceRow>; Relationships: []; };
 academy_enrollments: { Row: AcademyEnrollmentRow; Insert: Partial<AcademyEnrollmentRow>; Update: Partial<AcademyEnrollmentRow>; Relationships: []; };
 academy_learning_progress: { Row: AcademyProgressRow; Insert: Partial<AcademyProgressRow>; Update: Partial<AcademyProgressRow>; Relationships: []; };
 academy_quiz_attempts: { Row: AcademyQuizAttemptRow; Insert: Partial<AcademyQuizAttemptRow>; Update: Partial<AcademyQuizAttemptRow>; Relationships: []; };
 ai_analyses: {
 Row: {
 analysis_result: Json | null;
 completed_at: string | null;
 created_at: string;
 detection_result: Json | null;
 error_message: string | null;
 findings_count: number | null;
 id: string;
 input_data: string;
 input_metadata: Json | null;
 input_type: string;
 processing_time_ms: number | null;
 report_result: Json | null;
 request_id: string;
 response_result: Json | null;
 risk_result: Json | null;
 risk_score: number | null;
 severity: string | null;
 status: string;
 user_id: string | null;
 };
 Insert: {
 analysis_result?: Json | null;
 completed_at?: string | null;
 created_at?: string;
 detection_result?: Json | null;
 error_message?: string | null;
 findings_count?: number | null;
 id?: string;
 input_data: string;
 input_metadata?: Json | null;
 input_type: string;
 processing_time_ms?: number | null;
 report_result?: Json | null;
 request_id: string;
 response_result?: Json | null;
 risk_result?: Json | null;
 risk_score?: number | null;
 severity?: string | null;
 status?: string;
 user_id?: string | null;
 };
 Update: {
 analysis_result?: Json | null;
 completed_at?: string | null;
 created_at?: string;
 detection_result?: Json | null;
 error_message?: string | null;
 findings_count?: number | null;
 id?: string;
 input_data?: string;
 input_metadata?: Json | null;
 input_type?: string;
 processing_time_ms?: number | null;
 report_result?: Json | null;
 request_id?: string;
 response_result?: Json | null;
 risk_result?: Json | null;
 risk_score?: number | null;
 severity?: string | null;
 status?: string;
 user_id?: string | null;
 };
 Relationships: [];
 };
 assignments: {
 Row: {
 created_at: string;
 expected_answer: string | null;
 id: string;
 instructions: string;
 module_id: string;
 sort_order: number;
 task_type: string;
 title: string;
 };
 Insert: {
 created_at?: string;
 expected_answer?: string | null;
 id?: string;
 instructions: string;
 module_id: string;
 sort_order?: number;
 task_type?: string;
 title: string;
 };
 Update: {
 created_at?: string;
 expected_answer?: string | null;
 id?: string;
 instructions?: string;
 module_id?: string;
 sort_order?: number;
 task_type?: string;
 title?: string;
 };
 Relationships: [
 {
 foreignKeyName: "assignments_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 ];
 };
 badge_rules: {
 Row: {
 badge_id: string;
 category_id: string | null;
 id: string;
 rule_type: string;
 skill_id: string | null;
 threshold: number;
 };
 Insert: {
 badge_id: string;
 category_id?: string | null;
 id?: string;
 rule_type: string;
 skill_id?: string | null;
 threshold: number;
 };
 Update: {
 badge_id?: string;
 category_id?: string | null;
 id?: string;
 rule_type?: string;
 skill_id?: string | null;
 threshold?: number;
 };
 Relationships: [
 {
 foreignKeyName: "badge_rules_badge_id_fkey";
 columns: ["badge_id"];
 isOneToOne: false;
 referencedRelation: "badges";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "badge_rules_category_id_fkey";
 columns: ["category_id"];
 isOneToOne: false;
 referencedRelation: "lab_categories";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "badge_rules_skill_id_fkey";
 columns: ["skill_id"];
 isOneToOne: false;
 referencedRelation: "lab_skill_definitions";
 referencedColumns: ["id"];
 },
 ];
 };
 badges: {
 Row: {
 created_at: string;
 description: string;
 id: string;
 name: string;
 };
 Insert: {
 created_at?: string;
 description: string;
 id?: string;
 name: string;
 };
 Update: {
 created_at?: string;
 description?: string;
 id?: string;
 name?: string;
 };
 Relationships: [];
 };
 bookings: {
 Row: {
 college_id: string | null;
 contact_person: string;
 created_at: string;
 email: string;
 id: string;
 notes: string | null;
 phone: string;
 preferred_date: string | null;
 program_type: string;
 scheduled_at: string | null;
 status: string;
 topic: string;
 user_id: string | null;
 };
 Insert: {
 college_id?: string | null;
 contact_person: string;
 created_at?: string;
 email: string;
 id?: string;
 notes?: string | null;
 phone: string;
 preferred_date?: string | null;
 program_type: string;
 scheduled_at?: string | null;
 status?: string;
 topic: string;
 user_id?: string | null;
 };
 Update: {
 college_id?: string | null;
 contact_person?: string;
 created_at?: string;
 email?: string;
 id?: string;
 notes?: string | null;
 phone?: string;
 preferred_date?: string | null;
 program_type?: string;
 scheduled_at?: string | null;
 status?: string;
 topic?: string;
 user_id?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "bookings_college_id_fkey";
 columns: ["college_id"];
 isOneToOne: false;
 referencedRelation: "colleges";
 referencedColumns: ["id"];
 },
 ];
 };
 campus_consultations: {
 Row: {
 college_id: string;
 contact_name: string;
 created_at: string;
 email: string;
 id: string;
 message: string | null;
 organization_role: string | null;
 phone: string | null;
 requested_program_type: string;
 status: string;
 student_count: number | null;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 college_id: string;
 contact_name: string;
 created_at?: string;
 email: string;
 id?: string;
 message?: string | null;
 organization_role?: string | null;
 phone?: string | null;
 requested_program_type: string;
 status?: string;
 student_count?: number | null;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 college_id?: string;
 contact_name?: string;
 created_at?: string;
 email?: string;
 id?: string;
 message?: string | null;
 organization_role?: string | null;
 phone?: string | null;
 requested_program_type?: string;
 status?: string;
 student_count?: number | null;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "campus_consultations_college_id_fkey";
 columns: ["college_id"];
 isOneToOne: false;
 referencedRelation: "campus_programs";
 referencedColumns: ["id"];
 },
 ];
 };
 campus_programs: {
 Row: {
 application_deadline: string;
 city: string;
 college_name: string;
 country: string;
 created_at: string;
 description: string | null;
 dynamic_tier: string;
 enrolled_students: number;
 id: string;
 is_active: boolean;
 program_type: string;
 seats: number;
 security_level: string;
 state: string;
 updated_at: string;
 };
 Insert: {
 application_deadline: string;
 city: string;
 college_name: string;
 country?: string;
 created_at?: string;
 description?: string | null;
 dynamic_tier: string;
 enrolled_students?: number;
 id?: string;
 is_active?: boolean;
 program_type: string;
 seats?: number;
 security_level: string;
 state: string;
 updated_at?: string;
 };
 Update: {
 application_deadline?: string;
 city?: string;
 college_name?: string;
 country?: string;
 created_at?: string;
 description?: string | null;
 dynamic_tier?: string;
 enrolled_students?: number;
 id?: string;
 is_active?: boolean;
 program_type?: string;
 seats?: number;
 security_level?: string;
 state?: string;
 updated_at?: string;
 };
 Relationships: [];
 };
 blockchain_anchors: {
 Row: {
 id: string;
 certificate_id: string;
 certificate_hash: string | null;
 cert_id_hash: string | null;
 pdf_sha256: string | null;
 network: string;
 contract_address: string | null;
 tx_hash: string | null;
 block_number: number | null;
 status: string;
 attempts: number;
 last_error: string | null;
 anchored_at: string | null;
 created_at: string;
 updated_at: string;
 };
 Insert: {
 id?: string;
 certificate_id: string;
 certificate_hash?: string | null;
 cert_id_hash?: string | null;
 pdf_sha256?: string | null;
 network?: string;
 contract_address?: string | null;
 tx_hash?: string | null;
 block_number?: number | null;
 status?: string;
 attempts?: number;
 last_error?: string | null;
 anchored_at?: string | null;
 created_at?: string;
 updated_at?: string;
 };
 Update: {
 id?: string;
 certificate_id?: string;
 certificate_hash?: string | null;
 cert_id_hash?: string | null;
 pdf_sha256?: string | null;
 network?: string;
 contract_address?: string | null;
 tx_hash?: string | null;
 block_number?: number | null;
 status?: string;
 attempts?: number;
 last_error?: string | null;
 anchored_at?: string | null;
 created_at?: string;
 updated_at?: string;
 };
 Relationships: [];
 };
 certificate_audit_logs: {
 Row: {
 id: string;
 certificate_id: string | null;
 user_id: string | null;
 actor_id: string | null;
 event_type: string;
 details: Json | null;
 created_at: string;
 };
 Insert: {
 id?: string;
 certificate_id?: string | null;
 user_id?: string | null;
 actor_id?: string | null;
 event_type: string;
 details?: Json | null;
 created_at?: string;
 };
 Update: {
 id?: string;
 certificate_id?: string | null;
 user_id?: string | null;
 actor_id?: string | null;
 event_type?: string;
 details?: Json | null;
 created_at?: string;
 };
 Relationships: [];
 };
 certificate_email_jobs: {
 Row: {
 id: string;
 certificate_id: string;
 user_id: string;
 recipient_email: string;
 recipient_name: string | null;
 course_title: string | null;
 delivery_status: string;
 attempts: number;
 max_attempts: number;
 last_error: string | null;
 provider_message_id: string | null;
 next_retry_at: string | null;
 locked_at: string | null;
 sent_at: string | null;
 delivered_at: string | null;
 created_at: string;
 updated_at: string;
 };
 Insert: {
 id?: string;
 certificate_id: string;
 user_id?: string;
 recipient_email: string;
 recipient_name?: string | null;
 course_title?: string | null;
 delivery_status?: string;
 attempts?: number;
 max_attempts?: number;
 last_error?: string | null;
 provider_message_id?: string | null;
 next_retry_at?: string | null;
 locked_at?: string | null;
 sent_at?: string | null;
 delivered_at?: string | null;
 created_at?: string;
 updated_at?: string;
 };
 Update: {
 id?: string;
 certificate_id?: string;
 user_id?: string;
 recipient_email?: string;
 recipient_name?: string | null;
 course_title?: string | null;
 delivery_status?: string;
 attempts?: number;
 max_attempts?: number;
 last_error?: string | null;
 provider_message_id?: string | null;
 next_retry_at?: string | null;
 locked_at?: string | null;
 sent_at?: string | null;
 delivered_at?: string | null;
 created_at?: string;
 updated_at?: string;
 };
 Relationships: [
 {
 foreignKeyName: "certificate_email_jobs_certificate_id_fkey";
 columns: ["certificate_id"];
 isOneToOne: false;
 referencedRelation: "certificates";
 referencedColumns: ["id"];
 },
 ];
 };
 certificates: {
 Row: {
 blockchain_network: string | null;
 blockchain_status: string | null;
 blockchain_tx_hash: string | null;
 certificate_number: string;
 completed_at: string | null;
 course_id: string | null;
 course_title: string;
 email_status: string | null;
 final_score: number | null;
 id: string;
 issued_at: string;
 metadata: Json | null;
 pdf_path: string | null;
 pdf_sha256: string | null;
 recipient_name: string;
 revoked: boolean | null;
 revoked_at: string | null;
 revoked_reason: string | null;
 status: string | null;
 user_id: string;
 verification_hash: string | null;
 verification_token: string | null;
 verification_url: string | null;
 };
 Insert: {
 blockchain_network?: string | null;
 blockchain_status?: string | null;
 blockchain_tx_hash?: string | null;
 certificate_number: string;
 completed_at?: string | null;
 course_id?: string | null;
 course_title: string;
 email_status?: string | null;
 final_score?: number | null;
 id?: string;
 issued_at?: string;
 metadata?: Json | null;
 pdf_path?: string | null;
 pdf_sha256?: string | null;
 recipient_name: string;
 revoked?: boolean | null;
 revoked_at?: string | null;
 revoked_reason?: string | null;
 status?: string | null;
 user_id: string;
 verification_hash?: string | null;
 verification_token?: string | null;
 verification_url?: string | null;
 };
 Update: {
 blockchain_network?: string | null;
 blockchain_status?: string | null;
 blockchain_tx_hash?: string | null;
 certificate_number?: string;
 completed_at?: string | null;
 course_id?: string | null;
 course_title?: string;
 email_status?: string | null;
 final_score?: number | null;
 id?: string;
 issued_at?: string;
 metadata?: Json | null;
 pdf_path?: string | null;
 pdf_sha256?: string | null;
 recipient_name?: string;
 revoked?: boolean | null;
 revoked_at?: string | null;
 revoked_reason?: string | null;
 status?: string | null;
 user_id?: string;
 verification_hash?: string | null;
 verification_token?: string | null;
 verification_url?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "certificates_course_id_fkey";
 columns: ["course_id"];
 isOneToOne: false;
 referencedRelation: "courses";
 referencedColumns: ["id"];
 },
 ];
 };
 chat_history: {
 Row: {
 created_at: string;
 id: string;
 message: string;
 reply: string;
 user_id: string | null;
 };
 Insert: {
 created_at?: string;
 id?: string;
 message: string;
 reply: string;
 user_id?: string | null;
 };
 Update: {
 created_at?: string;
 id?: string;
 message?: string;
 reply?: string;
 user_id?: string | null;
 };
 Relationships: [];
 };
 colleges: {
 Row: {
 city: string | null;
 created_at: string;
 id: string;
 name: string;
 state: string | null;
 type: string | null;
 website: string | null;
 };
 Insert: {
 city?: string | null;
 created_at?: string;
 id?: string;
 name: string;
 state?: string | null;
 type?: string | null;
 website?: string | null;
 };
 Update: {
 city?: string | null;
 created_at?: string;
 id?: string;
 name?: string;
 state?: string | null;
 type?: string | null;
 website?: string | null;
 };
 Relationships: [];
 };
 complaints: {
 Row: {
 ai_result: Json | null;
 complaint_text: string;
 created_at: string;
 email: string;
 evidence_url: string | null;
 fraud_score: number | null;
 id: string;
 name: string;
 phone: string | null;
 status: string;
 user_id: string | null;
 verdict: string | null;
 };
 Insert: {
 ai_result?: Json | null;
 complaint_text: string;
 created_at?: string;
 email: string;
 evidence_url?: string | null;
 fraud_score?: number | null;
 id?: string;
 name: string;
 phone?: string | null;
 status?: string;
 user_id?: string | null;
 verdict?: string | null;
 };
 Update: {
 ai_result?: Json | null;
 complaint_text?: string;
 created_at?: string;
 email?: string;
 evidence_url?: string | null;
 fraud_score?: number | null;
 id?: string;
 name?: string;
 phone?: string | null;
 status?: string;
 user_id?: string | null;
 verdict?: string | null;
 };
 Relationships: [];
 };
 course_completions: {
 Row: {
 certificate_id: string | null;
 completed_at: string;
 completed_modules: number | null;
 course_id: string;
 created_at: string | null;
 final_score: number | null;
 id: string;
 requirements_snapshot: Json | null;
 score: number | null;
 total_modules: number | null;
 user_id: string;
 };
 Insert: {
 certificate_id?: string | null;
 completed_at?: string;
 completed_modules?: number | null;
 course_id: string;
 created_at?: string | null;
 final_score?: number | null;
 id?: string;
 requirements_snapshot?: Json | null;
 score?: number | null;
 total_modules?: number | null;
 user_id: string;
 };
 Update: {
 certificate_id?: string | null;
 completed_at?: string;
 completed_modules?: number | null;
 course_id?: string;
 created_at?: string | null;
 final_score?: number | null;
 id?: string;
 requirements_snapshot?: Json | null;
 score?: number | null;
 total_modules?: number | null;
 user_id?: string;
 };
 Relationships: [];
 };
 courses: {
 Row: {
 cover_url: string | null;
 created_at: string;
 description: string | null;
 id: string;
 is_test: boolean | null;
 level: string;
 phase_id: string | null;
 slug: string;
 sort_order: number;
 status: string;
 tier: string;
 title: string;
 updated_at: string;
 };
 Insert: {
 cover_url?: string | null;
 created_at?: string;
 description?: string | null;
 id?: string;
 is_test?: boolean | null;
 level?: string;
 phase_id?: string | null;
 slug: string;
 sort_order?: number;
 status?: string;
 tier?: string;
 title: string;
 updated_at?: string;
 };
 Update: {
 cover_url?: string | null;
 created_at?: string;
 description?: string | null;
 id?: string;
 is_test?: boolean | null;
 level?: string;
 phase_id?: string | null;
 slug?: string;
 sort_order?: number;
 status?: string;
 tier?: string;
 title?: string;
 updated_at?: string;
 };
 Relationships: [];
 };
 ctf_challenges: {
 Row: {
 created_at: string;
 ctf_id: string;
 description: string;
 id: string;
 lab_id: string | null;
 points: number;
 published: boolean;
 title: string;
 };
 Insert: {
 created_at?: string;
 ctf_id: string;
 description: string;
 id?: string;
 lab_id?: string | null;
 points?: number;
 published?: boolean;
 title: string;
 };
 Update: {
 created_at?: string;
 ctf_id?: string;
 description?: string;
 id?: string;
 lab_id?: string | null;
 points?: number;
 published?: boolean;
 title?: string;
 };
 Relationships: [
 {
 foreignKeyName: "ctf_challenges_ctf_id_fkey";
 columns: ["ctf_id"];
 isOneToOne: false;
 referencedRelation: "ctfs";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "ctf_challenges_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 ];
 };
 ctf_participants: {
 Row: {
 ctf_id: string;
 joined_at: string;
 score: number;
 user_id: string;
 };
 Insert: {
 ctf_id: string;
 joined_at?: string;
 score?: number;
 user_id: string;
 };
 Update: {
 ctf_id?: string;
 joined_at?: string;
 score?: number;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "ctf_participants_ctf_id_fkey";
 columns: ["ctf_id"];
 isOneToOne: false;
 referencedRelation: "ctfs";
 referencedColumns: ["id"];
 },
 ];
 };
 ctfs: {
 Row: {
 competition_type: string;
 created_at: string;
 description: string;
 ends_at: string;
 id: string;
 name: string;
 slug: string;
 starts_at: string;
 status: string;
 };
 Insert: {
 competition_type: string;
 created_at?: string;
 description: string;
 ends_at: string;
 id?: string;
 name: string;
 slug: string;
 starts_at: string;
 status?: string;
 };
 Update: {
 competition_type?: string;
 created_at?: string;
 description?: string;
 ends_at?: string;
 id?: string;
 name?: string;
 slug?: string;
 starts_at?: string;
 status?: string;
 };
 Relationships: [];
 };
 dataset_versions: {
 Row: {
 checksum: string | null;
 created_at: string;
 dataset_id: string;
 id: string;
 imported_at: string | null;
 record_count: number;
 status: string;
 storage_path: string | null;
 version: string;
 };
 Insert: {
 checksum?: string | null;
 created_at?: string;
 dataset_id: string;
 id?: string;
 imported_at?: string | null;
 record_count?: number;
 status?: string;
 storage_path?: string | null;
 version: string;
 };
 Update: {
 checksum?: string | null;
 created_at?: string;
 dataset_id?: string;
 id?: string;
 imported_at?: string | null;
 record_count?: number;
 status?: string;
 storage_path?: string | null;
 version?: string;
 };
 Relationships: [
 {
 foreignKeyName: "dataset_versions_dataset_id_fkey";
 columns: ["dataset_id"];
 isOneToOne: false;
 referencedRelation: "datasets";
 referencedColumns: ["id"];
 },
 ];
 };
 datasets: {
 Row: {
 checksum: string | null;
 created_at: string;
 dataset_type: string;
 description: string;
 file_format: string;
 id: string;
 license: string;
 name: string;
 record_count: number;
 schema_version: string;
 slug: string;
 source: string;
 source_url: string | null;
 status: string;
 storage_path: string | null;
 updated_at: string;
 version: string;
 };
 Insert: {
 checksum?: string | null;
 created_at?: string;
 dataset_type: string;
 description: string;
 file_format: string;
 id?: string;
 license: string;
 name: string;
 record_count?: number;
 schema_version?: string;
 slug: string;
 source: string;
 source_url?: string | null;
 status?: string;
 storage_path?: string | null;
 updated_at?: string;
 version: string;
 };
 Update: {
 checksum?: string | null;
 created_at?: string;
 dataset_type?: string;
 description?: string;
 file_format?: string;
 id?: string;
 license?: string;
 name?: string;
 record_count?: number;
 schema_version?: string;
 slug?: string;
 source?: string;
 source_url?: string | null;
 status?: string;
 storage_path?: string | null;
 updated_at?: string;
 version?: string;
 };
 Relationships: [];
 };
 incidents: {
 Row: {
 affected_assets: string[] | null;
 analysis_id: string | null;
 assigned_to: string | null;
 attack_pattern: string | null;
 created_at: string;
 description: string;
 id: string;
 indicators: string[] | null;
 kill_chain_phase: string | null;
 mitre_techniques: string[] | null;
 organization_id: string | null;
 resolution_notes: string | null;
 resolved_at: string | null;
 risk_score: number | null;
 severity: Database["public"]["Enums"]["incident_severity"];
 source: Database["public"]["Enums"]["incident_source"];
 status: Database["public"]["Enums"]["incident_status"];
 title: string;
 updated_at: string;
 user_id: string | null;
 };
 Insert: {
 affected_assets?: string[] | null;
 analysis_id?: string | null;
 assigned_to?: string | null;
 attack_pattern?: string | null;
 created_at?: string;
 description: string;
 id?: string;
 indicators?: string[] | null;
 kill_chain_phase?: string | null;
 mitre_techniques?: string[] | null;
 organization_id?: string | null;
 resolution_notes?: string | null;
 resolved_at?: string | null;
 risk_score?: number | null;
 severity?: Database["public"]["Enums"]["incident_severity"];
 source?: Database["public"]["Enums"]["incident_source"];
 status?: Database["public"]["Enums"]["incident_status"];
 title: string;
 updated_at?: string;
 user_id?: string | null;
 };
 Update: {
 affected_assets?: string[] | null;
 analysis_id?: string | null;
 assigned_to?: string | null;
 attack_pattern?: string | null;
 created_at?: string;
 description?: string;
 id?: string;
 indicators?: string[] | null;
 kill_chain_phase?: string | null;
 mitre_techniques?: string[] | null;
 organization_id?: string | null;
 resolution_notes?: string | null;
 resolved_at?: string | null;
 risk_score?: number | null;
 severity?: Database["public"]["Enums"]["incident_severity"];
 source?: Database["public"]["Enums"]["incident_source"];
 status?: Database["public"]["Enums"]["incident_status"];
 title?: string;
 updated_at?: string;
 user_id?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "incidents_analysis_id_fkey";
 columns: ["analysis_id"];
 isOneToOne: false;
 referencedRelation: "ai_analyses";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_categories: {
 Row: {
 created_at: string;
 description: string | null;
 id: string;
 name: string;
 slug: string;
 };
 Insert: {
 created_at?: string;
 description?: string | null;
 id?: string;
 name: string;
 slug: string;
 };
 Update: {
 created_at?: string;
 description?: string | null;
 id?: string;
 name?: string;
 slug?: string;
 };
 Relationships: [];
 };
 lab_environment_templates: {
 Row: {
 cpu_limit: number;
 created_at: string;
 disk_limit_mb: number;
 enabled: boolean;
 id: string;
 image_ref: string;
 memory_limit_mb: number;
 name: string;
 network_mode: string;
 time_limit_minutes: number;
 updated_at: string;
 };
 Insert: {
 cpu_limit?: number;
 created_at?: string;
 disk_limit_mb?: number;
 enabled?: boolean;
 id?: string;
 image_ref: string;
 memory_limit_mb?: number;
 name: string;
 network_mode?: string;
 time_limit_minutes?: number;
 updated_at?: string;
 };
 Update: {
 cpu_limit?: number;
 created_at?: string;
 disk_limit_mb?: number;
 enabled?: boolean;
 id?: string;
 image_ref?: string;
 memory_limit_mb?: number;
 name?: string;
 network_mode?: string;
 time_limit_minutes?: number;
 updated_at?: string;
 };
 Relationships: [];
 };
 lab_execution_jobs: {
 Row: {
 completed_at: string | null;
 created_at: string;
 error_code: string | null;
 id: string;
 operation: string;
 session_id: string;
 status: string;
 user_id: string;
 };
 Insert: {
 completed_at?: string | null;
 created_at?: string;
 error_code?: string | null;
 id?: string;
 operation: string;
 session_id: string;
 status?: string;
 user_id: string;
 };
 Update: {
 completed_at?: string | null;
 created_at?: string;
 error_code?: string | null;
 id?: string;
 operation?: string;
 session_id?: string;
 status?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_execution_jobs_session_id_fkey";
 columns: ["session_id"];
 isOneToOne: false;
 referencedRelation: "lab_sessions";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_flag_attempts: {
 Row: {
 attempt_number: number;
 created_at: string;
 id: string;
 is_correct: boolean;
 session_id: string;
 task_id: string;
 user_id: string;
 };
 Insert: {
 attempt_number?: number;
 created_at?: string;
 id?: string;
 is_correct?: boolean;
 session_id: string;
 task_id: string;
 user_id: string;
 };
 Update: {
 attempt_number?: number;
 created_at?: string;
 id?: string;
 is_correct?: boolean;
 session_id?: string;
 task_id?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_flag_attempts_session_id_fkey";
 columns: ["session_id"];
 isOneToOne: false;
 referencedRelation: "lab_sessions";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_flag_attempts_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_flag_attempts_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks_public";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_flags: {
 Row: {
 created_at: string;
 id: string;
 points: number;
 task_id: string;
 validation_digest: string;
 };
 Insert: {
 created_at?: string;
 id?: string;
 points?: number;
 task_id: string;
 validation_digest: string;
 };
 Update: {
 created_at?: string;
 id?: string;
 points?: number;
 task_id?: string;
 validation_digest?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_flags_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_flags_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks_public";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_hints: {
 Row: {
 created_at: string;
 hint: string;
 id: string;
 sort_order: number;
 task_id: string;
 };
 Insert: {
 created_at?: string;
 hint: string;
 id?: string;
 sort_order?: number;
 task_id: string;
 };
 Update: {
 created_at?: string;
 hint?: string;
 id?: string;
 sort_order?: number;
 task_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_hints_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_hints_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks_public";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_progress: {
 Row: {
 completed: boolean;
 completed_at: string | null;
 id: string;
 lab_id: string;
 points: number;
 tasks_completed: number;
 total_tasks: number;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 completed?: boolean;
 completed_at?: string | null;
 id?: string;
 lab_id: string;
 points?: number;
 tasks_completed?: number;
 total_tasks?: number;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 completed?: boolean;
 completed_at?: string | null;
 id?: string;
 lab_id?: string;
 points?: number;
 tasks_completed?: number;
 total_tasks?: number;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_progress_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_questions: {
 Row: {
 created_at: string;
 explanation: string | null;
 id: string;
 options: Json;
 prompt: string;
 sort_order: number;
 task_id: string;
 };
 Insert: {
 created_at?: string;
 explanation?: string | null;
 id?: string;
 options?: Json;
 prompt: string;
 sort_order?: number;
 task_id: string;
 };
 Update: {
 created_at?: string;
 explanation?: string | null;
 id?: string;
 options?: Json;
 prompt?: string;
 sort_order?: number;
 task_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_questions_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_questions_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks_public";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_runner_instances: {
 Row: {
 cleanup_completed_at: string | null;
 created_at: string;
 id: string;
 provider_instance_id: string | null;
 session_id: string;
 status: string;
 template_id: string;
 updated_at: string;
 };
 Insert: {
 cleanup_completed_at?: string | null;
 created_at?: string;
 id?: string;
 provider_instance_id?: string | null;
 session_id: string;
 status?: string;
 template_id: string;
 updated_at?: string;
 };
 Update: {
 cleanup_completed_at?: string | null;
 created_at?: string;
 id?: string;
 provider_instance_id?: string | null;
 session_id?: string;
 status?: string;
 template_id?: string;
 updated_at?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_runner_instances_session_id_fkey";
 columns: ["session_id"];
 isOneToOne: true;
 referencedRelation: "lab_sessions";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_runner_instances_template_id_fkey";
 columns: ["template_id"];
 isOneToOne: false;
 referencedRelation: "lab_environment_templates";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_session_events: {
 Row: {
 created_at: string;
 event_type: string;
 id: string;
 metadata: Json;
 session_id: string;
 user_id: string;
 };
 Insert: {
 created_at?: string;
 event_type: string;
 id?: string;
 metadata?: Json;
 session_id: string;
 user_id: string;
 };
 Update: {
 created_at?: string;
 event_type?: string;
 id?: string;
 metadata?: Json;
 session_id?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_session_events_session_id_fkey";
 columns: ["session_id"];
 isOneToOne: false;
 referencedRelation: "lab_sessions";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_sessions: {
 Row: {
 completed_at: string | null;
 created_at: string;
 expires_at: string | null;
 id: string;
 instance_id: string | null;
 lab_id: string;
 score: number | null;
 started_at: string | null;
 status: string;
 user_id: string;
 };
 Insert: {
 completed_at?: string | null;
 created_at?: string;
 expires_at?: string | null;
 id?: string;
 instance_id?: string | null;
 lab_id: string;
 score?: number | null;
 started_at?: string | null;
 status?: string;
 user_id: string;
 };
 Update: {
 completed_at?: string | null;
 created_at?: string;
 expires_at?: string | null;
 id?: string;
 instance_id?: string | null;
 lab_id?: string;
 score?: number | null;
 started_at?: string | null;
 status?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_sessions_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_skill_definitions: {
 Row: {
 created_at: string;
 description: string;
 id: string;
 name: string;
 };
 Insert: {
 created_at?: string;
 description: string;
 id?: string;
 name: string;
 };
 Update: {
 created_at?: string;
 description?: string;
 id?: string;
 name?: string;
 };
 Relationships: [];
 };
 lab_task_attempts: {
 Row: {
 answer: string | null;
 attempt_number: number;
 created_at: string;
 hints_used: number;
 id: string;
 is_correct: boolean;
 score: number;
 session_id: string;
 task_id: string;
 user_id: string;
 };
 Insert: {
 answer?: string | null;
 attempt_number?: number;
 created_at?: string;
 hints_used?: number;
 id?: string;
 is_correct?: boolean;
 score?: number;
 session_id: string;
 task_id: string;
 user_id: string;
 };
 Update: {
 answer?: string | null;
 attempt_number?: number;
 created_at?: string;
 hints_used?: number;
 id?: string;
 is_correct?: boolean;
 score?: number;
 session_id?: string;
 task_id?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_task_attempts_session_id_fkey";
 columns: ["session_id"];
 isOneToOne: false;
 referencedRelation: "lab_sessions";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_task_attempts_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "lab_task_attempts_task_id_fkey";
 columns: ["task_id"];
 isOneToOne: false;
 referencedRelation: "lab_tasks_public";
 referencedColumns: ["id"];
 },
 ];
 };
 lab_tasks: {
 Row: {
 created_at: string;
 description: string;
 expected_answer: string | null;
 id: string;
 lab_id: string;
 sort_order: number;
 task_type: string;
 title: string;
 };
 Insert: {
 created_at?: string;
 description: string;
 expected_answer?: string | null;
 id?: string;
 lab_id: string;
 sort_order?: number;
 task_type: string;
 title: string;
 };
 Update: {
 created_at?: string;
 description?: string;
 expected_answer?: string | null;
 id?: string;
 lab_id?: string;
 sort_order?: number;
 task_type?: string;
 title?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lab_tasks_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 ];
 };
 labs: {
 Row: {
 category_id: string | null;
 completion_criteria: string | null;
 created_at: string;
 dataset_id: string | null;
 description: string;
 difficulty: string;
 estimated_time_minutes: number;
 id: string;
 lab_type: string;
 learning_objectives: string[];
 points: number;
 prerequisites: string[];
 skills_gained: string[];
 slug: string;
 status: string;
 title: string;
 tools: string[];
 updated_at: string;
 };
 Insert: {
 category_id?: string | null;
 completion_criteria?: string | null;
 created_at?: string;
 dataset_id?: string | null;
 description: string;
 difficulty?: string;
 estimated_time_minutes?: number;
 id?: string;
 lab_type?: string;
 learning_objectives?: string[];
 points?: number;
 prerequisites?: string[];
 skills_gained?: string[];
 slug: string;
 status?: string;
 title: string;
 tools?: string[];
 updated_at?: string;
 };
 Update: {
 category_id?: string | null;
 completion_criteria?: string | null;
 created_at?: string;
 dataset_id?: string | null;
 description?: string;
 difficulty?: string;
 estimated_time_minutes?: number;
 id?: string;
 lab_type?: string;
 learning_objectives?: string[];
 points?: number;
 prerequisites?: string[];
 skills_gained?: string[];
 slug?: string;
 status?: string;
 title?: string;
 tools?: string[];
 updated_at?: string;
 };
 Relationships: [
 {
 foreignKeyName: "labs_category_id_fkey";
 columns: ["category_id"];
 isOneToOne: false;
 referencedRelation: "lab_categories";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "labs_dataset_id_fkey";
 columns: ["dataset_id"];
 isOneToOne: false;
 referencedRelation: "datasets";
 referencedColumns: ["id"];
 },
 ];
 };
 learning_path_labs: {
 Row: {
 lab_id: string;
 learning_path_id: string;
 sort_order: number;
 };
 Insert: {
 lab_id: string;
 learning_path_id: string;
 sort_order?: number;
 };
 Update: {
 lab_id?: string;
 learning_path_id?: string;
 sort_order?: number;
 };
 Relationships: [
 {
 foreignKeyName: "learning_path_labs_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "learning_path_labs_learning_path_id_fkey";
 columns: ["learning_path_id"];
 isOneToOne: false;
 referencedRelation: "learning_paths";
 referencedColumns: ["id"];
 },
 ];
 };
 learning_paths: {
 Row: {
 created_at: string;
 description: string;
 id: string;
 name: string;
 slug: string;
 status: string;
 updated_at: string;
 };
 Insert: {
 created_at?: string;
 description: string;
 id?: string;
 name: string;
 slug: string;
 status?: string;
 updated_at?: string;
 };
 Update: {
 created_at?: string;
 description?: string;
 id?: string;
 name?: string;
 slug?: string;
 status?: string;
 updated_at?: string;
 };
 Relationships: [];
 };
 learning_phases: {
 Row: {
 created_at: string | null;
 description: string | null;
 id: string;
 name: string;
 slug: string;
 sort_order: number;
 updated_at: string | null;
 };
 Insert: {
 created_at?: string | null;
 description?: string | null;
 id?: string;
 name: string;
 slug: string;
 sort_order?: number;
 updated_at?: string | null;
 };
 Update: {
 created_at?: string | null;
 description?: string | null;
 id?: string;
 name?: string;
 slug?: string;
 sort_order?: number;
 updated_at?: string | null;
 };
 Relationships: [];
 };
 lessons: {
 Row: {
 content_md: string | null;
 created_at: string;
 duration_minutes: number;
 id: string;
 module_id: string;
 slug: string;
 sort_order: number;
 title: string;
 updated_at: string;
 };
 Insert: {
 content_md?: string | null;
 created_at?: string;
 duration_minutes?: number;
 id?: string;
 module_id: string;
 slug: string;
 sort_order?: number;
 title: string;
 updated_at?: string;
 };
 Update: {
 content_md?: string | null;
 created_at?: string;
 duration_minutes?: number;
 id?: string;
 module_id?: string;
 slug?: string;
 sort_order?: number;
 title?: string;
 updated_at?: string;
 };
 Relationships: [
 {
 foreignKeyName: "lessons_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 ];
 };
 logs: {
 Row: {
 created_at: string;
 id: string;
 input: string | null;
 result: Json | null;
 risk_level: string | null;
 type: string;
 user_id: string | null;
 };
 Insert: {
 created_at?: string;
 id?: string;
 input?: string | null;
 result?: Json | null;
 risk_level?: string | null;
 type: string;
 user_id?: string | null;
 };
 Update: {
 created_at?: string;
 id?: string;
 input?: string | null;
 result?: Json | null;
 risk_level?: string | null;
 type?: string;
 user_id?: string | null;
 };
 Relationships: [];
 };
 module_progress: {
 Row: {
 completed: boolean;
 completed_at: string | null;
 created_at: string;
 id: string;
 module_id: string;
 quiz_score: number | null;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 completed?: boolean;
 completed_at?: string | null;
 created_at?: string;
 id?: string;
 module_id: string;
 quiz_score?: number | null;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 completed?: boolean;
 completed_at?: string | null;
 created_at?: string;
 id?: string;
 module_id?: string;
 quiz_score?: number | null;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "module_progress_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 ];
 };
 modules: {
 Row: {
 course_id: string;
 created_at: string;
 difficulty: string;
 duration_minutes: number;
 id: string;
 locked: boolean;
 notes_md: string | null;
 practice_labs: string[];
 practice_md: string | null;
 quiz: Json | null;
 slug: string;
 sort_order: number;
 tags: string[];
 title: string;
 updated_at: string;
 video_url: string | null;
 };
 Insert: {
 course_id: string;
 created_at?: string;
 difficulty?: string;
 duration_minutes?: number;
 id?: string;
 locked?: boolean;
 notes_md?: string | null;
 practice_labs?: string[];
 practice_md?: string | null;
 quiz?: Json | null;
 slug: string;
 sort_order?: number;
 tags?: string[];
 title: string;
 updated_at?: string;
 video_url?: string | null;
 };
 Update: {
 course_id?: string;
 created_at?: string;
 difficulty?: string;
 duration_minutes?: number;
 id?: string;
 locked?: boolean;
 notes_md?: string | null;
 practice_labs?: string[];
 practice_md?: string | null;
 quiz?: Json | null;
 slug?: string;
 sort_order?: number;
 tags?: string[];
 title?: string;
 updated_at?: string;
 video_url?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "modules_course_id_fkey";
 columns: ["course_id"];
 isOneToOne: false;
 referencedRelation: "courses";
 referencedColumns: ["id"];
 },
 ];
 };
 notifications: {
 Row: {
 created_at: string;
 id: string;
 incident_id: string | null;
 message: string;
 read: boolean;
 title: string;
 type: string;
 user_id: string | null;
 };
 Insert: {
 created_at?: string;
 id?: string;
 incident_id?: string | null;
 message: string;
 read?: boolean;
 title: string;
 type: string;
 user_id?: string | null;
 };
 Update: {
 created_at?: string;
 id?: string;
 incident_id?: string | null;
 message?: string;
 read?: boolean;
 title?: string;
 type?: string;
 user_id?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "notifications_incident_id_fkey";
 columns: ["incident_id"];
 isOneToOne: false;
 referencedRelation: "incidents";
 referencedColumns: ["id"];
 },
 ];
 };
 profiles: {
 Row: {
 auth_user_id: string | null;
 avatar_url: string | null;
 bio: string | null;
 college: string | null;
 country: string | null;
 created_at: string;
 designation: string | null;
 email: string | null;
 full_name: string | null;
 id: string;
 organization: string | null;
 phone: string | null;
 role: Database["public"]["Enums"]["app_role"];
 updated_at: string;
 };
 Insert: {
 auth_user_id?: string | null;
 avatar_url?: string | null;
 bio?: string | null;
 college?: string | null;
 country?: string | null;
 created_at?: string;
 designation?: string | null;
 email?: string | null;
 full_name?: string | null;
 id: string;
 organization?: string | null;
 phone?: string | null;
 role?: Database["public"]["Enums"]["app_role"];
 updated_at?: string;
 };
 Update: {
 auth_user_id?: string | null;
 avatar_url?: string | null;
 bio?: string | null;
 college?: string | null;
 country?: string | null;
 created_at?: string;
 designation?: string | null;
 email?: string | null;
 full_name?: string | null;
 id?: string;
 organization?: string | null;
 phone?: string | null;
 role?: Database["public"]["Enums"]["app_role"];
 updated_at?: string;
 };
 Relationships: [];
 };
 quiz_attempts: {
 Row: {
 attempt_number: number;
 created_at: string;
 id: string;
 is_correct: boolean;
 quiz_id: string;
 score: number;
 selected_option: number;
 user_id: string;
 };
 Insert: {
 attempt_number?: number;
 created_at?: string;
 id?: string;
 is_correct?: boolean;
 quiz_id: string;
 score?: number;
 selected_option: number;
 user_id: string;
 };
 Update: {
 attempt_number?: number;
 created_at?: string;
 id?: string;
 is_correct?: boolean;
 quiz_id?: string;
 score?: number;
 selected_option?: number;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "quiz_attempts_quiz_id_fkey";
 columns: ["quiz_id"];
 isOneToOne: false;
 referencedRelation: "quizzes";
 referencedColumns: ["id"];
 },
 ];
 };
 quizzes: {
 Row: {
 correct_option: number;
 created_at: string;
 explanation: string | null;
 id: string;
 module_id: string;
 options: Json;
 question: string;
 sort_order: number;
 };
 Insert: {
 correct_option: number;
 created_at?: string;
 explanation?: string | null;
 id?: string;
 module_id: string;
 options?: Json;
 question: string;
 sort_order?: number;
 };
 Update: {
 correct_option?: number;
 created_at?: string;
 explanation?: string | null;
 id?: string;
 module_id?: string;
 options?: Json;
 question?: string;
 sort_order?: number;
 };
 Relationships: [
 {
 foreignKeyName: "quizzes_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 ];
 };
 reports: {
 Row: {
 analysis_id: string | null;
 created_at: string;
 executive_summary: string | null;
 format: Database["public"]["Enums"]["report_format"];
 id: string;
 incident_id: string | null;
 organization_id: string | null;
 recommendations: string[] | null;
 report_content: string | null;
 report_type: Database["public"]["Enums"]["report_type"];
 risk_analysis: string | null;
 risk_score: number | null;
 severity: string | null;
 technical_details: string | null;
 timeline: Json | null;
 title: string;
 user_id: string | null;
 };
 Insert: {
 analysis_id?: string | null;
 created_at?: string;
 executive_summary?: string | null;
 format?: Database["public"]["Enums"]["report_format"];
 id?: string;
 incident_id?: string | null;
 organization_id?: string | null;
 recommendations?: string[] | null;
 report_content?: string | null;
 report_type?: Database["public"]["Enums"]["report_type"];
 risk_analysis?: string | null;
 risk_score?: number | null;
 severity?: string | null;
 technical_details?: string | null;
 timeline?: Json | null;
 title: string;
 user_id?: string | null;
 };
 Update: {
 analysis_id?: string | null;
 created_at?: string;
 executive_summary?: string | null;
 format?: Database["public"]["Enums"]["report_format"];
 id?: string;
 incident_id?: string | null;
 organization_id?: string | null;
 recommendations?: string[] | null;
 report_content?: string | null;
 report_type?: Database["public"]["Enums"]["report_type"];
 risk_analysis?: string | null;
 risk_score?: number | null;
 severity?: string | null;
 technical_details?: string | null;
 timeline?: Json | null;
 title?: string;
 user_id?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "reports_analysis_id_fkey";
 columns: ["analysis_id"];
 isOneToOne: false;
 referencedRelation: "ai_analyses";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "reports_incident_id_fkey";
 columns: ["incident_id"];
 isOneToOne: false;
 referencedRelation: "incidents";
 referencedColumns: ["id"];
 },
 ];
 };
 site_content: {
 Row: {
 description: string | null;
 id: string;
 image_url: string | null;
 section_name: string;
 title: string | null;
 updated_at: string;
 };
 Insert: {
 description?: string | null;
 id?: string;
 image_url?: string | null;
 section_name: string;
 title?: string | null;
 updated_at?: string;
 };
 Update: {
 description?: string | null;
 id?: string;
 image_url?: string | null;
 section_name?: string;
 title?: string | null;
 updated_at?: string;
 };
 Relationships: [];
 };
 team_members: {
 Row: {
 bio: string | null;
 created_at: string;
 display_order: number;
 id: string;
 image_url: string | null;
 name: string;
 role: string;
 };
 Insert: {
 bio?: string | null;
 created_at?: string;
 display_order?: number;
 id?: string;
 image_url?: string | null;
 name: string;
 role: string;
 };
 Update: {
 bio?: string | null;
 created_at?: string;
 display_order?: number;
 id?: string;
 image_url?: string | null;
 name?: string;
 role?: string;
 };
 Relationships: [];
 };
 user_badges: {
 Row: {
 awarded_at: string;
 badge_id: string;
 user_id: string;
 };
 Insert: {
 awarded_at?: string;
 badge_id: string;
 user_id: string;
 };
 Update: {
 awarded_at?: string;
 badge_id?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "user_badges_badge_id_fkey";
 columns: ["badge_id"];
 isOneToOne: false;
 referencedRelation: "badges";
 referencedColumns: ["id"];
 },
 ];
 };
 user_course_progress: {
 Row: {
 assignment_id: string | null;
 completed: boolean;
 completed_at: string | null;
 course_id: string;
 created_at: string;
 id: string;
 module_id: string;
 progress_type: string;
 quiz_id: string | null;
 response: string | null;
 score: number | null;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 assignment_id?: string | null;
 completed?: boolean;
 completed_at?: string | null;
 course_id: string;
 created_at?: string;
 id?: string;
 module_id: string;
 progress_type: string;
 quiz_id?: string | null;
 response?: string | null;
 score?: number | null;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 assignment_id?: string | null;
 completed?: boolean;
 completed_at?: string | null;
 course_id?: string;
 created_at?: string;
 id?: string;
 module_id?: string;
 progress_type?: string;
 quiz_id?: string | null;
 response?: string | null;
 score?: number | null;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "user_course_progress_assignment_id_fkey";
 columns: ["assignment_id"];
 isOneToOne: false;
 referencedRelation: "assignments";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "user_course_progress_course_id_fkey";
 columns: ["course_id"];
 isOneToOne: false;
 referencedRelation: "courses";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "user_course_progress_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "user_course_progress_quiz_id_fkey";
 columns: ["quiz_id"];
 isOneToOne: false;
 referencedRelation: "quizzes";
 referencedColumns: ["id"];
 },
 ];
 };
 user_course_access: {
 Row: {
 id: string;
 email: string;
 user_id: string | null;
 grant_all_courses: boolean;
 allowed_course_slugs: string[];
 password_status: string;
 password_set_at: string | null;
 granted_by: string;
 created_at: string;
 updated_at: string;
 };
 Insert: {
 id?: string;
 email: string;
 user_id?: string | null;
 grant_all_courses?: boolean;
 allowed_course_slugs?: string[];
 password_status?: string;
 password_set_at?: string | null;
 granted_by?: string;
 created_at?: string;
 updated_at?: string;
 };
 Update: {
 id?: string;
 email?: string;
 user_id?: string | null;
 grant_all_courses?: boolean;
 allowed_course_slugs?: string[];
 password_status?: string;
 password_set_at?: string | null;
 granted_by?: string;
 created_at?: string;
 updated_at?: string;
 };
 Relationships: [];
 };
 user_learning_paths: {
 Row: {
 completion_percentage: number;
 enrolled_at: string;
 id: string;
 last_activity_at: string | null;
 learning_path_id: string | null;
 path_slug: string | null;
 user_id: string;
 };
 Insert: {
 completion_percentage?: number;
 enrolled_at?: string;
 id?: string;
 last_activity_at?: string | null;
 learning_path_id?: string | null;
 path_slug?: string | null;
 user_id: string;
 };
 Update: {
 completion_percentage?: number;
 enrolled_at?: string;
 id?: string;
 last_activity_at?: string | null;
 learning_path_id?: string | null;
 path_slug?: string | null;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "user_learning_paths_learning_path_id_fkey";
 columns: ["learning_path_id"];
 isOneToOne: false;
 referencedRelation: "learning_paths";
 referencedColumns: ["id"];
 },
 ];
 };
 user_progress: {
 Row: {
 completed: boolean;
 course_id: string | null;
 created_at: string;
 id: string;
 module_id: string | null;
 payload: Json;
 progress_type: string;
 ref_id: string | null;
 score: number | null;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 completed?: boolean;
 course_id?: string | null;
 created_at?: string;
 id?: string;
 module_id?: string | null;
 payload?: Json;
 progress_type: string;
 ref_id?: string | null;
 score?: number | null;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 completed?: boolean;
 course_id?: string | null;
 created_at?: string;
 id?: string;
 module_id?: string | null;
 payload?: Json;
 progress_type?: string;
 ref_id?: string | null;
 score?: number | null;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "user_progress_course_id_fkey";
 columns: ["course_id"];
 isOneToOne: false;
 referencedRelation: "courses";
 referencedColumns: ["id"];
 },
 {
 foreignKeyName: "user_progress_module_id_fkey";
 columns: ["module_id"];
 isOneToOne: false;
 referencedRelation: "modules";
 referencedColumns: ["id"];
 },
 ];
 };
 user_roles: {
 Row: {
 created_at: string;
 id: string;
 role: string;
 user_id: string;
 };
 Insert: {
 created_at?: string;
 id?: string;
 role: string;
 user_id: string;
 };
 Update: {
 created_at?: string;
 id?: string;
 role?: string;
 user_id?: string;
 };
 Relationships: [];
 };
 user_skills: {
 Row: {
 points: number;
 skill_id: string;
 updated_at: string;
 user_id: string;
 };
 Insert: {
 points?: number;
 skill_id: string;
 updated_at?: string;
 user_id: string;
 };
 Update: {
 points?: number;
 skill_id?: string;
 updated_at?: string;
 user_id?: string;
 };
 Relationships: [
 {
 foreignKeyName: "user_skills_skill_id_fkey";
 columns: ["skill_id"];
 isOneToOne: false;
 referencedRelation: "lab_skill_definitions";
 referencedColumns: ["id"];
 },
 ];
 };
 };
 Views: {
 lab_tasks_public: {
 Row: {
 created_at: string | null;
 description: string | null;
 id: string | null;
 lab_id: string | null;
 sort_order: number | null;
 task_type: string | null;
 title: string | null;
 };
 Insert: {
 created_at?: string | null;
 description?: string | null;
 id?: string | null;
 lab_id?: string | null;
 sort_order?: number | null;
 task_type?: string | null;
 title?: string | null;
 };
 Update: {
 created_at?: string | null;
 description?: string | null;
 id?: string | null;
 lab_id?: string | null;
 sort_order?: number | null;
 task_type?: string | null;
 title?: string | null;
 };
 Relationships: [
 {
 foreignKeyName: "lab_tasks_lab_id_fkey";
 columns: ["lab_id"];
 isOneToOne: false;
 referencedRelation: "labs";
 referencedColumns: ["id"];
 },
 ];
 };
 };
 Functions: {
 claim_next_email_jobs: {
 Args: { batch_size?: number; timeout_seconds?: number };
 Returns: Database["public"]["Tables"]["certificate_email_jobs"]["Row"][];
 };
 has_role:
 | {
 Args: {
 _role: Database["public"]["Enums"]["app_role"];
 _user_id: string;
 };
 Returns: boolean;
 }
 | { Args: { role: string; user_id: string }; Returns: boolean };
 lookup_certificate_public: {
 Args: { lookup_number: string };
 Returns: {
 certificate_number: string;
 masked_recipient_name: string;
 course_title: string;
 issuer: string;
 issued_at: string;
 final_score: number | null;
 pdf_sha256: string | null;
 blockchain_status: string | null;
 blockchain_tx_hash: string | null;
 blockchain_network: string | null;
 revoked: boolean | null;
 revoked_reason: string | null;
 revoked_at: string | null;
 verification_status: string;
 }[];
 };
 mark_my_password_created: {
 Args: Record<string, never>;
 Returns: undefined;
 };
 };
 Enums: {
 app_role: "user" | "admin";
 incident_severity: "Low" | "Medium" | "High" | "Critical";
 incident_source: "ai_detection" | "user_report" | "threat_intel" | "system_alert" | "manual";
 incident_status: "new" | "analyzing" | "investigating" | "contained" | "resolved" | "closed";
 report_format: "markdown" | "json";
 report_type: "incident" | "threat_summary" | "weekly" | "monthly" | "custom";
 };
 CompositeTypes: {
 [_ in never]: never;
 };
 };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
 DefaultSchemaTableNameOrOptions extends
 | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
 | { schema: keyof DatabaseWithoutInternals },
 TableName extends (DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
 }
 ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
 DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
 : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
}
 ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
 DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
 Row: infer R;
 }
 ? R
 : never
 : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
 ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
 Row: infer R;
 }
 ? R
 : never
 : never;

export type TablesInsert<
 DefaultSchemaTableNameOrOptions extends
 keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
 TableName extends (DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
 }
 ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
 : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
}
 ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
 Insert: infer I;
 }
 ? I
 : never
 : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
 ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
 Insert: infer I;
 }
 ? I
 : never
 : never;

export type TablesUpdate<
 DefaultSchemaTableNameOrOptions extends
 keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
 TableName extends (DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
 }
 ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
 : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
}
 ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
 Update: infer U;
 }
 ? U
 : never
 : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
 ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
 Update: infer U;
 }
 ? U
 : never
 : never;

export type Enums<
 DefaultSchemaEnumNameOrOptions extends
 keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
 EnumName extends (DefaultSchemaEnumNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
 }
 ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
 : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
}
 ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
 : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
 ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
 : never;

export type CompositeTypes<
 PublicCompositeTypeNameOrOptions extends
 keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
 CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
 }
 ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
 : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
 schema: keyof DatabaseWithoutInternals;
}
 ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
 : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
 ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
 : never;

export const Constants = {
 graphql_public: {
 Enums: {},
 },
 public: {
 Enums: {
 app_role: ["user", "admin"],
 incident_severity: ["Low", "Medium", "High", "Critical"],
 incident_source: ["ai_detection", "user_report", "threat_intel", "system_alert", "manual"],
 incident_status: ["new", "analyzing", "investigating", "contained", "resolved", "closed"],
 report_format: ["markdown", "json"],
 report_type: ["incident", "threat_summary", "weekly", "monthly", "custom"],
 },
 },
} as const;
