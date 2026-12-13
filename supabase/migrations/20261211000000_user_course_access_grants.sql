-- ============================================================================
-- Migration: User Course Access Grants & Password Setup Tracking
-- Migration ID: 20261211000000_user_course_access_grants.sql
-- Project Ref: cbyoozhtubavksiolgxz
-- Idempotent, Additive — preserves all existing users, courses, and RLS
-- ============================================================================

-- 1. Create dedicated tamper-evident table for email/user-level course access grants
CREATE TABLE IF NOT EXISTS public.user_course_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  grant_all_courses boolean NOT NULL DEFAULT false,
  allowed_course_slugs text[] NOT NULL DEFAULT '{}'::text[],
  password_status text NOT NULL DEFAULT 'PENDING_SETUP'
    CHECK (password_status IN ('PENDING_SETUP', 'ACTIVE')),
  password_set_at timestamptz NULL,
  granted_by text NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_course_access_email_lower
  ON public.user_course_access (lower(email));

CREATE INDEX IF NOT EXISTS idx_user_course_access_user_id
  ON public.user_course_access (user_id);

ALTER TABLE public.user_course_access ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.user_course_access TO authenticated;
GRANT ALL ON TABLE public.user_course_access TO service_role;

DO $$ BEGIN
  CREATE POLICY "Users can read their own course access grant"
    ON public.user_course_access
    FOR SELECT TO authenticated
    USING (
      user_id = auth.uid()
      OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Admins manage all course access grants"
    ON public.user_course_access
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Automatically link user_id when a matching user profile is inserted or updated
CREATE OR REPLACE FUNCTION public.sync_user_course_access_from_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN
    UPDATE public.user_course_access
    SET user_id = NEW.id,
        updated_at = now()
    WHERE lower(email) = lower(NEW.email)
      AND (user_id IS NULL OR user_id <> NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_user_course_access_profile ON public.profiles;
CREATE TRIGGER trg_sync_user_course_access_profile
  AFTER INSERT OR UPDATE OF email ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_course_access_from_profile();

-- 3. SECURITY DEFINER RPC called after authenticated password creation/update
CREATE OR REPLACE FUNCTION public.mark_my_password_created()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  IF v_email <> '' THEN
    UPDATE public.user_course_access
    SET user_id = v_uid,
        password_status = 'ACTIVE',
        password_set_at = now(),
        updated_at = now()
    WHERE lower(email) = v_email OR user_id = v_uid;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_my_password_created() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_my_password_created() TO authenticated;

-- 4. Grant all-course access to saimadisetty777@gmail.com
INSERT INTO public.user_course_access (
  email,
  user_id,
  grant_all_courses,
  password_status,
  granted_by
)
SELECT
  'saimadisetty777@gmail.com',
  p.id,
  true,
  'PENDING_SETUP',
  'admin_grant'
FROM (SELECT 1) AS dummy
LEFT JOIN public.profiles p ON lower(p.email) = 'saimadisetty777@gmail.com'
ON CONFLICT ((lower(email))) DO UPDATE SET
  grant_all_courses = true,
  user_id = COALESCE(EXCLUDED.user_id, public.user_course_access.user_id),
  updated_at = now();
