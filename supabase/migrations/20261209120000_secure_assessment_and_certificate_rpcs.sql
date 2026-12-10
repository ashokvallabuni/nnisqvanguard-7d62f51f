-- ============================================================================
-- Migration: Secure Server-Side Assessment RPC, Certificate Storage Policies & Indexes
-- Migration ID: 20261209120000_secure_assessment_and_certificate_rpcs.sql
-- Project Ref: cbyoozhtubavksiolgxz
-- Idempotent, Additive — preserves all existing student attempts, courses, and RLS
-- ============================================================================

-- 1. High-performance indexes for assessment & certificate lookups
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_quiz
  ON public.quiz_attempts (user_id, quiz_id);

CREATE INDEX IF NOT EXISTS idx_academy_quiz_attempts_user_quiz
  ON public.academy_quiz_attempts (user_id, quiz_id);

CREATE INDEX IF NOT EXISTS idx_certificates_user_title
  ON public.certificates (user_id, course_title);

-- 2. Private storage RLS policy allowing authenticated students to read ONLY their own certificate PDFs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Students can read own certificate PDFs'
  ) THEN
    CREATE POLICY "Students can read own certificate PDFs"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'certificates'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

-- 3. SECURITY DEFINER Quiz Verification RPC (grades server-side without exposing answer keys)
CREATE OR REPLACE FUNCTION public.verify_quiz_answer_secure(
  p_quiz_id uuid,
  p_module_id uuid,
  p_course_id uuid,
  p_selected_option integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_correct integer := NULL;
  v_explanation text := NULL;
  v_academy_quiz_id uuid := NULL;
  v_passing_score integer := 70;
  v_prev_attempts integer := 0;
  v_attempt_num integer := 1;
  v_is_correct boolean := false;
  v_score integer := 0;
  v_passed boolean := false;
  v_prev_best integer := 0;
  v_prev_completed boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'error', 'SESSION_EXPIRED',
      'is_correct', false,
      'score', 0,
      'status', 'FAILED',
      'attempt_number', 0,
      'explanation', 'Authentication required to verify quiz answers.'
    );
  END IF;

  -- 3a. Check legacy quizzes table
  SELECT q.correct_option, q.explanation
  INTO v_correct, v_explanation
  FROM public.quizzes q
  WHERE q.id = p_quiz_id AND q.module_id = p_module_id;

  -- 3b. Check AI & Emerging Technologies academy_quiz_questions
  IF v_correct IS NULL THEN
    SELECT qq.correct_answer, qq.explanation, aq.id, COALESCE(aq.passing_score, 70)
    INTO v_correct, v_explanation, v_academy_quiz_id, v_passing_score
    FROM public.academy_quiz_questions qq
    JOIN public.academy_quizzes aq ON aq.id = qq.quiz_id
    WHERE qq.id = p_quiz_id
      AND aq.module_id = p_module_id
      AND aq.course_id = p_course_id;
  END IF;

  IF v_correct IS NULL THEN
    RETURN jsonb_build_object(
      'error', 'QUIZ_NOT_FOUND',
      'is_correct', false,
      'score', 0,
      'status', 'FAILED',
      'attempt_number', 0,
      'explanation', 'Quiz assessment not found for the specified course module.'
    );
  END IF;

  v_is_correct := (p_selected_option = v_correct);
  v_score := CASE WHEN v_is_correct THEN 100 ELSE 0 END;
  v_passed := (v_is_correct AND v_score >= v_passing_score);

  IF v_academy_quiz_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_prev_attempts
    FROM public.academy_quiz_attempts
    WHERE user_id = v_user_id AND quiz_id = v_academy_quiz_id;

    v_attempt_num := COALESCE(v_prev_attempts, 0) + 1;

    INSERT INTO public.academy_quiz_attempts (user_id, quiz_id, score, passed, answers, attempted_at)
    VALUES (
      v_user_id,
      v_academy_quiz_id,
      v_score,
      v_passed,
      jsonb_build_object(
        'question_id', p_quiz_id,
        'selected_option', p_selected_option,
        'attempt_number', v_attempt_num
      ),
      now()
    );
  ELSE
    SELECT COUNT(*) INTO v_prev_attempts
    FROM public.quiz_attempts
    WHERE user_id = v_user_id AND quiz_id = p_quiz_id;

    v_attempt_num := COALESCE(v_prev_attempts, 0) + 1;

    INSERT INTO public.quiz_attempts (user_id, quiz_id, selected_option, is_correct, score, attempt_number)
    VALUES (v_user_id, p_quiz_id, p_selected_option, v_is_correct, v_score, v_attempt_num);

    SELECT COALESCE(quiz_score, 0), COALESCE(completed, false)
    INTO v_prev_best, v_prev_completed
    FROM public.module_progress
    WHERE user_id = v_user_id AND module_id = p_module_id;

    INSERT INTO public.module_progress (user_id, module_id, quiz_score, completed, updated_at)
    VALUES (v_user_id, p_module_id, GREATEST(COALESCE(v_prev_best, 0), v_score), COALESCE(v_prev_completed, false), now())
    ON CONFLICT (user_id, module_id)
    DO UPDATE SET
      quiz_score = GREATEST(COALESCE(public.module_progress.quiz_score, 0), EXCLUDED.quiz_score),
      updated_at = now();
  END IF;

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'score', v_score,
    'status', CASE WHEN v_passed THEN 'PASSED' ELSE 'FAILED' END,
    'attempt_number', v_attempt_num,
    'explanation', CASE
      WHEN v_is_correct THEN COALESCE(v_explanation, 'Correct! Excellent work.')
      WHEN v_explanation IS NOT NULL THEN 'Incorrect. ' || v_explanation
      ELSE 'Incorrect. Review the lesson and try again.'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_quiz_answer_secure(uuid, uuid, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_quiz_answer_secure(uuid, uuid, uuid, integer) TO authenticated;
