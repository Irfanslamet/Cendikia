# Progress Ruang Cendekia

> Snapshot cepat untuk chat baru. Baca file ini dulu sebelum membuka PRD atau kode.
> PRD aktif: [docs/product_requirement_document.md](./product_requirement_document.md) (v1.3.0).

## Status singkat

* **Build:** `npm run build` lulus (TypeScript + Vite). Bundle utama 582 kB (peringatan chunk > 500 kB, belum di-split).
* **Database:** 7 migration SQL siap di `supabase/migrations/`. Jalankan berurutan di Supabase SQL Editor dan refresh schema cache PostgREST.
* **Frontend:** Halaman publik, portal siswa, dan dashboard admin sudah tersambung ke Supabase. Editor paket memakai katalog fasilitas relasional + relasi tutor. Modal pendaftaran tryout standalone sudah dibuat.
* **Belum selesai:** Migration belum diterapkan, payment-proof storage policy masih longgar (semua authenticated boleh baca/hapus), belum ada E2E test, belum deploy.

## Yang sudah selesai

### 1. Halaman publik (`src/App.tsx`, `src/App.css`)
* Hero, paket, tutor, tryout, kontak, footer.
* Paket, tutor, dan tryout dibaca dari Supabase (bukan hard-coded).
* Kartu paket menampilkan fasilitas dari relasi `package_features → learning_features`.
* Formulir pendaftaran multi-step dengan upload bukti transfer ke bucket `payment-proofs` dan pembuatan akun siswa via Supabase Auth.
* **Modal pendaftaran tryout standalone:** tombol "Daftar" pada kartu agenda tryout membuka modal form cepat (nama, sekolah, jenjang, WhatsApp, metode bayar, bukti bayar) yang menyimpan ke tabel `tryout_registrations` dengan status `pending`. Tidak perlu ikut paket kelas.

### 2. Portal siswa (`src/App.tsx`, `src/App.css`)
* Login, lupa kata sandi, dan ganti kata sandi dari email pemulihan.
* Dashboard siswa: status pendaftaran, paket aktif, dan materi terbit untuk paket terverifikasi.
* Materi hanya tampil untuk `status = 'verified'` dan `is_published = true`.

### 3. Dashboard admin (`src/admin/AdminDashboard.tsx`, `src/admin/AdminDashboard.css`)
* Login admin dengan allowlist `admin_users` (bukan `USING (true)`).
* Ringkasan metrik, tabel pendaftaran dengan filter status dan pencarian, preview bukti transfer (zoom/unduh).
* CRUD tutor (upload foto ke bucket `tutor-photos`), CRUD tryout, CRUD paket, CRUD materi belajar.
* **Editor paket baru:** checkbox fasilitas dari katalog `learning_features`, tambah fasilitas baru ke katalog, simpan via RPC `save_package_with_features`.
* **Relasi tutor ↔ paket:** checkbox tutor di editor paket; disimpan atomik via RPC `save_package_with_features` (parameter `p_tutor_ids`).
* **Manajemen pendaftaran tryout:** view `tryoutRegistrations` di navigasi admin, datatable pendaftar tryout standalone dengan aksi verifikasi/tolak/hapus.
* Pesan error admin diperjelas jika relasi/RPC belum ada (meminta penerapan migration).

### 4. Skema database (`supabase/migrations/`)
| File | Isi |
| --- | --- |
| `20261204110700_registration_session_and_storage.sql` | Tambah kolom `preferred_session`, bucket `payment-proofs` (private, 5 MB, JPG/PNG), policy upload publik + baca/hapus authenticated. |
| `20261204221500_tutor_photos_bucket.sql` | Bucket `tutor-photos` (publik, 5 MB, JPG/PNG/WebP), policy baca publik, upload/hapus authenticated. |
| `20261204233000_student_portal_resources.sql` | Tabel `admin_users` (allowlist), kolom `registrations.student_user_id`, tabel `learning_resources`, RLS siswa (baca pendaftaran sendiri + materi terbit untuk paket terverifikasi), RLS admin ketat untuk `packages`/`tutors`/`tryouts`/`registrations`/`learning_resources`. |
| `20261205235900_public_site_data_access.sql` | Grant baca publik untuk `packages`/`tutors`/`tryouts`, insert publik ke `registrations` hanya `status='pending'` dan `admin_notes IS NULL`. |
| `20261206000500_package_feature_catalog.sql` | Tabel `learning_features` + `package_features`, backfill dari JSONB lama, seed 4 fasilitas awal, RLS publik-baca + admin-tulis, RPC `save_package_with_features` (validasi admin, nama wajib, minimal 1 fasilitas, ID fasilitas valid, transaksi atomik, sinkron JSONB lama). RPC kini menerima `p_tutor_ids` dan menyimpan relasi `package_tutors`. |
| `20261206001000_tryout_registrations_and_package_tutors.sql` | Tabel `tryout_registrations` (pendaftaran tryout standalone, FK ke `tryouts`) + `package_tutors` (many-to-many packages↔tutors), RLS publik-baca/insert-pending, siswa baca milik sendiri (via WhatsApp di `auth.jwt()`), admin kelola semua. |
| `20261206001100_fix_tryout_registrations_rls.sql` | Fix `permission denied for table users`: ganti subquery `auth.users` pada policy `tryout_registrations` dengan `auth.jwt()`, serta `REVOKE SELECT` dari `anon`. |

### 5. PRD (`docs/product_requirement_document.md`)
Versi 1.3.0. Sudah mencerminkan: portal siswa in-scope, fasilitas relasional, admin allowlist, RLS ketat, pendaftaran tryout standalone, relasi tutor↔paket, dan catatan penerapan migration.

## Yang belum beres (berdasarkan PRD)

### Wajib sebelum production
1. **Terapkan migration ke Supabase.** Jalankan 7 file SQL di atas secara berurutan pada project Supabase (terutama `20261206001100_fix_tryout_registrations_rls.sql` jika `20261206001000` sudah terlanjur dijalankan). Setelah itu refresh schema cache PostgREST.
2. **Perketat policy bucket `payment-proofs`.** Saat ini `Authenticated read/delete` mengizinkan semua user login membaca/menghapus bukti pembayaran. PRD 8.2 mensyaratkan hanya admin yang boleh. Tambahkan policy `EXISTS (SELECT 1 FROM admin_users ...)` atau batasi ke role admin.
3. **Daftarkan admin pertama.** Insert UUID admin ke `admin_users` lewat SQL/Studio agar login admin tidak ditolak allowlist.
4. **Konfigurasi Supabase Auth URL.** Site URL + Redirect URLs harus memakai origin aplikasi (bukan `localhost:3000`) agar email konfirmasi dan reset password tidak redirect ke port kosong.
5. **Uji end-to-end alur siswa:** daftar → verifikasi admin → login siswa → materi tampil. Belum ada test otomatis; verifikasi manual saja.
6. **Uji alur admin:** tambah paket dengan fasilitas + tutor, tambah materi, verifikasi siswa menerima materi.
7. **Uji alur tryout standalone:** daftar tryout tanpa paket kelas → admin verifikasi → status tampil.

### Peningkatan PRD yang belum diimplementasi
* **6.6 Notifikasi admin** (toast/in-app) untuk pendaftaran baru. Saat ini hanya banner `notice` di dashboard.
* **6.6 Quick button WhatsApp** sudah ada untuk pendaftar, tetapi belum ada template pesan yang dapat dikonfigurasi admin.
* **6.7 Portal siswa** belum punya halaman detail materi (sekarang tautan eksternal). Belum ada progress tracking.
* **8.1 Lighthouse & performa:** bundle 582 kB belum di-split; belum ada pengukuran Lighthouse.
* **8.3 Toast notifications** belum konsisten (hanya `notice`/`dataError` di admin).
* **9 Milestone:** Phase 5 (portal siswa + E2E + deploy) belum ditandai selesai.

### Out-of-scope (tetap di luar paket)
* Payment gateway otomatis (Midtrans/Xendit).
* LMS lanjutan (kuis, penugasan, video hosting internal).
* Sistem rapor akademik lanjutan.

## Catatan teknis untuk chat baru

* **Stack:** React 18 + Vite + TypeScript + CSS (bukan Tailwind di komponen aplikasi; Tailwind masih ada di deps warisan). Supabase JS v2.
* **Entry publik:** `src/App.tsx` (landing + portal siswa di `/siswa`). **Entry admin:** `src/admin/AdminDashboard.tsx` (route `/admin`).
* **Supabase client:** `src/lib/supabase.ts` (env `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
* **Konvensi:** komponen admin punya CSS sendiri (`AdminDashboard.css`); landing + portal siswa berbagi `App.css`. Tidak ada folder `pages/`/`hooks/`/`services/` — semua inline.
* **Naming:** `LearningPackage`, `LearningFeature`, `LearningResource`, `Registration`, `Tutor`, `Tryout`. Tipe relasi fasilitas: `PackageFeatureLink` (admin) dan `PublicPackageFeatureLink` (publik).
* **RPC admin:** `save_package_with_features(p_package_id, p_name, p_category, p_price_monthly, p_price_semester, p_is_popular, p_feature_ids, p_tutor_ids)`.
* **Tidak ada test otomatis.** Validasi hanya lewat `npm run build` dan inspeksi browser manual.
* **Tidak ada git repo** di direktori ini (per environment context).

## File penting untuk dirujuk

* PRD: [docs/product_requirement_document.md](./product_requirement_document.md)
* Migration terbaru: [supabase/migrations/20261206001100_fix_tryout_registrations_rls.sql](../supabase/migrations/20261206001100_fix_tryout_registrations_rls.sql)
* Editor paket: [src/admin/AdminDashboard.tsx](../src/admin/AdminDashboard.tsx) (fungsi `PackageEditor`, `savePackage`, `createLearningFeature`)
* Query publik paket: [src/App.tsx](../src/App.tsx) (`loadPublicContent`)
* Modal pendaftaran tryout: [src/App.tsx](../src/App.tsx) (`TryoutRegistrationForm`, `openTryoutRegistration`)
* Portal siswa: [src/App.tsx](../src/App.tsx) (`loadStudentMaterials`, `handleStudentSignIn`, `sendStudentPasswordRecovery`)
