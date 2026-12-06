-- Normalize package facilities so admins select reusable database records.
CREATE TABLE IF NOT EXISTS public.learning_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.package_features (
  package_id UUID NOT NULL REFERENCES public.packages(id) ON DELETE CASCADE,
  feature_id UUID NOT NULL REFERENCES public.learning_features(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (package_id, feature_id)
);

CREATE INDEX IF NOT EXISTS package_features_feature_id_idx
  ON public.package_features(feature_id);

INSERT INTO public.learning_features (name)
SELECT DISTINCT trim(feature_value)
FROM public.packages p
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE WHEN jsonb_typeof(p.features) = 'array' THEN p.features ELSE '[]'::jsonb END
) AS legacy(feature_value)
WHERE trim(feature_value) <> ''
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.package_features (package_id, feature_id)
SELECT p.id, f.id
FROM public.packages p
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE WHEN jsonb_typeof(p.features) = 'array' THEN p.features ELSE '[]'::jsonb END
) AS legacy(feature_value)
JOIN public.learning_features f ON f.name = trim(legacy.feature_value)
ON CONFLICT (package_id, feature_id) DO NOTHING;

INSERT INTO public.learning_features (name, description)
VALUES
  ('Tryout berkala', 'Akses mengikuti tryout sesuai jadwal program.'),
  ('Konsultasi dengan tutor', 'Sesi konsultasi belajar dengan tutor.'),
  ('Modul pembelajaran', 'Materi pendamping untuk belajar mandiri.'),
  ('Evaluasi hasil belajar', 'Evaluasi progres dan hasil belajar siswa.')
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.learning_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.package_features ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Learning Features" ON public.learning_features;
CREATE POLICY "Public Read Learning Features" ON public.learning_features
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins Manage Learning Features" ON public.learning_features;
CREATE POLICY "Admins Manage Learning Features" ON public.learning_features
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Public Read Package Features" ON public.package_features;
CREATE POLICY "Public Read Package Features" ON public.package_features
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins Manage Package Features" ON public.package_features;
CREATE POLICY "Admins Manage Package Features" ON public.package_features
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())));

GRANT SELECT ON public.learning_features, public.package_features TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.learning_features, public.package_features TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.packages TO authenticated;

CREATE OR REPLACE FUNCTION public.save_package_with_features(
  p_package_id UUID,
  p_name VARCHAR,
  p_category VARCHAR,
  p_price_monthly NUMERIC,
  p_price_semester NUMERIC,
  p_is_popular BOOLEAN,
  p_feature_ids UUID[],
  p_tutor_ids UUID[] DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  saved_package_id UUID;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_users a WHERE a.user_id = (SELECT auth.uid())
  ) THEN
    RAISE EXCEPTION 'Akses admin diperlukan untuk menyimpan paket.';
  END IF;

  IF NULLIF(trim(p_name), '') IS NULL THEN
    RAISE EXCEPTION 'Nama paket wajib diisi.';
  END IF;

  IF COALESCE(array_length(p_feature_ids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'Pilih minimal satu fasilitas untuk paket ini.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(p_feature_ids) AS selected(feature_id)
    LEFT JOIN public.learning_features f ON f.id = selected.feature_id
    WHERE f.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Satu atau beberapa fasilitas tidak ditemukan.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(COALESCE(p_tutor_ids, ARRAY[]::UUID[])) AS selected(tutor_id)
    LEFT JOIN public.tutors t ON t.id = selected.tutor_id
    WHERE t.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Satu atau beberapa tutor tidak ditemukan.';
  END IF;

  IF p_package_id IS NULL THEN
    INSERT INTO public.packages (name, category, price_monthly, price_semester, features, is_popular)
    VALUES (trim(p_name), p_category, p_price_monthly, p_price_semester, '[]'::jsonb, p_is_popular)
    RETURNING id INTO saved_package_id;
  ELSE
    UPDATE public.packages
    SET name = trim(p_name),
        category = p_category,
        price_monthly = p_price_monthly,
        price_semester = p_price_semester,
        is_popular = p_is_popular
    WHERE id = p_package_id
    RETURNING id INTO saved_package_id;

    IF saved_package_id IS NULL THEN
      RAISE EXCEPTION 'Paket yang akan diperbarui tidak ditemukan.';
    END IF;

    DELETE FROM public.package_features WHERE package_id = saved_package_id;
    DELETE FROM public.package_tutors WHERE package_id = saved_package_id;
  END IF;

  INSERT INTO public.package_features (package_id, feature_id)
  SELECT saved_package_id, selected.feature_id
  FROM (
    SELECT DISTINCT unnest(COALESCE(p_feature_ids, ARRAY[]::UUID[])) AS feature_id
  ) AS selected;

  INSERT INTO public.package_tutors (package_id, tutor_id)
  SELECT saved_package_id, selected.tutor_id
  FROM (
    SELECT DISTINCT unnest(COALESCE(p_tutor_ids, ARRAY[]::UUID[])) AS tutor_id
  ) AS selected;

  UPDATE public.packages p
  SET features = COALESCE((
    SELECT jsonb_agg(f.name ORDER BY lower(f.name))
    FROM public.package_features pf
    JOIN public.learning_features f ON f.id = pf.feature_id
    WHERE pf.package_id = saved_package_id
  ), '[]'::jsonb)
  WHERE p.id = saved_package_id;

  RETURN saved_package_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_package_with_features(UUID, VARCHAR, VARCHAR, NUMERIC, NUMERIC, BOOLEAN, UUID[], UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_package_with_features(UUID, VARCHAR, VARCHAR, NUMERIC, NUMERIC, BOOLEAN, UUID[], UUID[]) TO authenticated;
