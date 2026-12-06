-- Fix "permission denied for table users" when querying tryout_registrations.
-- RLS policies evaluated for role `authenticated` cannot SELECT from `auth.users`.
-- Read user_metadata.phone from auth.jwt() instead, and ensure anon has no SELECT privilege.

DROP POLICY IF EXISTS "Students read own tryout registrations" ON public.tryout_registrations;
CREATE POLICY "Students read own tryout registrations"
  ON public.tryout_registrations FOR SELECT TO authenticated
  USING (
    student_whatsapp = (SELECT NULLIF(auth.jwt() -> 'user_metadata' ->> 'phone', ''))
    OR parent_whatsapp = (SELECT NULLIF(auth.jwt() -> 'user_metadata' ->> 'phone', ''))
  );

REVOKE SELECT ON public.tryout_registrations FROM anon;
GRANT INSERT ON public.tryout_registrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tryout_registrations TO authenticated;
