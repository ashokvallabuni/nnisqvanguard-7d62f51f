-- Idempotent hardening for public.assignments and public.assignments_safe
-- Preserves RLS and keeps expected_answer restricted to server-side / admin roles.

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

REVOKE SELECT ON public.assignments FROM anon, authenticated;

GRANT SELECT (id, module_id, title, instructions, task_type, sort_order, created_at)
  ON public.assignments TO authenticated, anon;

GRANT ALL ON public.assignments TO service_role;

CREATE OR REPLACE VIEW public.assignments_safe AS
  SELECT id, module_id, title, instructions, task_type, sort_order, created_at
  FROM public.assignments;

GRANT SELECT ON public.assignments_safe TO authenticated, anon;

DROP POLICY IF EXISTS "Assignments are viewable by everyone" ON public.assignments;
DROP POLICY IF EXISTS "Published module assignments are readable" ON public.assignments;
CREATE POLICY "Published module assignments are readable"
  ON public.assignments
  FOR SELECT
  TO authenticated, anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.modules m
      JOIN public.courses c ON c.id = m.course_id
      WHERE m.id = assignments.module_id
        AND lower(coalesce(c.status, '')) IN ('published', 'public', 'live')
    )
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Admins manage assignments" ON public.assignments;
CREATE POLICY "Admins manage assignments"
  ON public.assignments
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
