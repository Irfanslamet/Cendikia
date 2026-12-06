-- Student accounts, private registration links, and admin-managed learning resources.
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read own admin record" ON public.admin_users;
CREATE POLICY "Admins read own admin record" ON public.admin_users
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
GRANT SELECT ON public.admin_users TO authenticated;
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS student_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES public.packages(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  description TEXT,
  resource_type VARCHAR(20) NOT NULL CHECK (resource_type IN ('video', 'module', 'result', 'link')),
  resource_url TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS registrations_student_user_id_idx
  ON public.registrations(student_user_id);
CREATE INDEX IF NOT EXISTS learning_resources_package_id_idx
  ON public.learning_resources(package_id);

ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own registrations" ON public.registrations;
CREATE POLICY "Students read own registrations"
  ON public.registrations FOR SELECT TO authenticated
  USING (student_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Students read resources for verified registrations" ON public.learning_resources;
CREATE POLICY "Students read resources for verified registrations"
  ON public.learning_resources FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid()))
    OR (
      is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.registrations r
        WHERE r.student_user_id = (SELECT auth.uid())
          AND r.package_id = learning_resources.package_id
          AND r.status = 'verified'
      )
    )
  );

DROP POLICY IF EXISTS "Admins manage learning resources" ON public.learning_resources;
CREATE POLICY "Admins manage learning resources"
  ON public.learning_resources FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

-- Restrict authenticated write access to accounts explicitly listed as admins.
DROP POLICY IF EXISTS "Admin Full Access Packages" ON public.packages;
CREATE POLICY "Admin Full Access Packages" ON public.packages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admin Full Access Tutors" ON public.tutors;
CREATE POLICY "Admin Full Access Tutors" ON public.tutors FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admin Full Access Tryouts" ON public.tryouts;
CREATE POLICY "Admin Full Access Tryouts" ON public.tryouts FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admin Full Access Registrations" ON public.registrations;
CREATE POLICY "Admin Full Access Registrations" ON public.registrations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

GRANT SELECT ON public.registrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_resources TO authenticated;

