-- Grant the public site read access to published catalogue data and keep
-- writes restricted by the existing admin RLS policies.
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.packages, public.tutors, public.tryouts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.packages, public.tutors, public.tryouts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.registrations TO authenticated;
GRANT INSERT ON public.registrations TO anon;

DROP POLICY IF EXISTS "Public Read Packages" ON public.packages;
CREATE POLICY "Public Read Packages" ON public.packages
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public Read Tutors" ON public.tutors;
CREATE POLICY "Public Read Tutors" ON public.tutors
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public Read Tryouts" ON public.tryouts;
CREATE POLICY "Public Read Tryouts" ON public.tryouts
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public Insert Registrations" ON public.registrations;
CREATE POLICY "Public Insert Registrations" ON public.registrations
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending' AND admin_notes IS NULL);
