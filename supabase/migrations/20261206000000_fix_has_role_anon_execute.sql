-- Fix 42501 "permission denied for function has_role" for anon/public RLS policies
-- (e.g., labs, datasets, learning_paths, ctfs, ctf_challenges).
-- When auth.uid() is NULL, has_role() safely evaluates to false.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'has_role'
      AND pg_get_function_identity_arguments(p.oid) = '_user_id uuid, _role app_role'
  ) THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'has_role'
      AND pg_get_function_identity_arguments(p.oid) = 'user_id uuid, role text'
  ) THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO authenticated, anon';
  END IF;
END $$;
