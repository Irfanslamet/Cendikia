-- Tryout registrations (standalone, not tied to class packages)
-- Package-tutor many-to-many relationship

-- 1. TRYOUT REGISTRATIONS
CREATE TABLE IF NOT EXISTS public.tryout_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tryout_id UUID NOT NULL REFERENCES public.tryouts(id) ON DELETE CASCADE,
  student_name VARCHAR(150) NOT NULL,
  school_name VARCHAR(150) NOT NULL,
  grade_level VARCHAR(50) NOT NULL,
  student_whatsapp VARCHAR(20) NOT NULL,
  parent_whatsapp VARCHAR(20) NOT NULL,
  payment_method VARCHAR(50) NOT NULL, -- 'transfer', 'qris', 'cash'
  payment_proof_url TEXT,
  status VARCHAR(30) DEFAULT 'pending', -- 'pending', 'verified', 'rejected'
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS tryout_registrations_tryout_id_idx
  ON public.tryout_registrations(tryout_id);

ALTER TABLE public.tryout_registrations ENABLE ROW LEVEL SECURITY;

-- Public can insert pending tryout registrations
DROP POLICY IF EXISTS "Public Insert Tryout Registrations" ON public.tryout_registrations;
CREATE POLICY "Public Insert Tryout Registrations"
  ON public.tryout_registrations FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending' AND admin_notes IS NULL);

-- Students can read their own tryout registrations (by whatsapp match from JWT metadata, avoiding auth.users table access)
DROP POLICY IF EXISTS "Students read own tryout registrations" ON public.tryout_registrations;
CREATE POLICY "Students read own tryout registrations"
  ON public.tryout_registrations FOR SELECT TO authenticated
  USING (
    student_whatsapp = (SELECT NULLIF(auth.jwt() -> 'user_metadata' ->> 'phone', ''))
    OR parent_whatsapp = (SELECT NULLIF(auth.jwt() -> 'user_metadata' ->> 'phone', ''))
  );

-- Admins manage all tryout registrations
DROP POLICY IF EXISTS "Admins Manage Tryout Registrations" ON public.tryout_registrations;
CREATE POLICY "Admins Manage Tryout Registrations"
  ON public.tryout_registrations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

REVOKE SELECT ON public.tryout_registrations FROM anon;
GRANT INSERT ON public.tryout_registrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tryout_registrations TO authenticated;

-- 2. PACKAGE TUTORS (many-to-many)
CREATE TABLE IF NOT EXISTS public.package_tutors (
  package_id UUID NOT NULL REFERENCES public.packages(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (package_id, tutor_id)
);

CREATE INDEX IF NOT EXISTS package_tutors_tutor_id_idx
  ON public.package_tutors(tutor_id);

ALTER TABLE public.package_tutors ENABLE ROW LEVEL SECURITY;

-- Public read for package cards
DROP POLICY IF EXISTS "Public Read Package Tutors" ON public.package_tutors;
CREATE POLICY "Public Read Package Tutors"
  ON public.package_tutors FOR SELECT TO anon, authenticated USING (true);

-- Admins manage package-tutor relations
DROP POLICY IF EXISTS "Admins Manage Package Tutors" ON public.package_tutors;
CREATE POLICY "Admins Manage Package Tutors"
  ON public.package_tutors FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

GRANT SELECT ON public.package_tutors TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.package_tutors TO authenticated;