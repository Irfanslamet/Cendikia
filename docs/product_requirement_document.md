# Product Requirement Document (PRD)

## Web Application: Ruang Cendekia (Bimbingan Belajar SD–SMA & UTBK)

## 1. Document Overview

* **Project Name:** Ruang Cendekia Web Portal, Student Learning Portal & Admin Dashboard
* **Client:** Ruang Cendekia (Cimahi / Bandung)
* **Budget Tier:** Business Package (Rp 1.000.000)
* **Target Release:** Q1 2027
* **Tech Stack:** React (Vite) + TypeScript + CSS + Supabase (Auth, PostgreSQL Database & Storage)
* **Document Version:** 1.3.0 (Standalone Tryout Registration & Tutor-Package Relations)

---

## 2. Executive Summary & Goals

Ruang Cendekia adalah lembaga bimbingan belajar independen di wilayah Cimahi dan Bandung. Proyek ini bertujuan membangun platform web responsif yang menggantikan proses administrasi manual via DM/Chat. Platform mencakup halaman publik, portal belajar siswa, dan dashboard admin untuk mengelola pendaftaran, paket, fasilitas, tutor, tryout, serta materi.

### Key Business Objectives:

1. **Meningkatkan Conversion Rate Pendaftaran:** Memudahkan calon siswa/orang tua melakukan pendaftaran 24/7 melalui *Multi-step Registration Form*.
2. **Transparansi Informasi:** Menyediakan katalog program, rincian biaya, profil pengajar (tutor), dan jadwal *tryout* yang jelas dan transparan.
3. **Efisiensi Operasional & Admin Workflows:** Mengelola pendaftaran dan katalog belajar melalui Supabase Storage & Database tanpa akses langsung ke backend code.
4. **Akses Belajar yang Jelas:** Siswa yang pendaftarannya diverifikasi dapat masuk ke portal untuk mengakses materi yang diterbitkan bagi paketnya.

---

## 3. Target Audience & User Personas

### Persona 1: Orang Tua Siswa (Decision Maker)
* **Profil:** Ibu/Bapak usia 35–50 tahun, mencari tempat bimbel terpercaya untuk anak (SD–SMP).
* **Kebutuhan:** Kepastian harga, fasilitas belajar, metode pembayaran yang aman, serta kemudahan pendaftaran.
* **Point of Friction:** Bingung jika informasi harga tersembunyi atau form pendaftaran terlalu rumit.

### Persona 2: Siswa SMA / Pejuang UTBK-SNBT (Primary End-User)
* **Profil:** Siswa usia 15–18 tahun, aktif menggunakan smartphone.
* **Kebutuhan:** Informasi jadwal tryout terdekat, modul intensif, dan profil tutor dari PTN ternama (ITB, Unpad, UPI).
* **Point of Friction:** Website yang lambat dan tampilan mobile yang kurang menarik.

### Persona 3: Admin / Pengelola Bimbel (Internal User)
* **Profil:** Staf administrasi Ruang Cendekia (Cimahi/Bandung).
* **Kebutuhan:** Portal internal untuk memverifikasi pendaftaran, melihat unggahan bukti transfer, serta mengedit/menambah profil tutor dan jadwal tryout tanpa perlu memahami sintaks database/code.

---

## 4. System Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + TS)                           │
│                                                                        │
│   ┌───────────────────────────┐     ┌──────────────────────────────┐   │
│   │ Public Site & Student     │     │ Admin Dashboard              │   │
│   │ Learning Portal           │     │                              │   │
│   └─────────────┬─────────────┘     └──────────────┬───────────────┘   │
└─────────────────┼──────────────────────────────────┼───────────────────┘
                  │                                  │
                  ▼                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                           SUPABASE BACKEND                             │
│                                                                        │
│  ┌───────────────────────┐ ┌───────────────────┐ ┌──────────────────┐  │
│  │ PostgreSQL Database   │ │ Supabase Storage  │ │ Supabase Auth    │  │
│  │ (Tables & RLS)        │ │ (Payment Proofs)  │ │ (Admin Session)  │  │
│  └───────────────────────┘ └───────────────────┘ └──────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

* **Frontend Framework:** React 18+ (Vite Bundler)
* **Language:** TypeScript
* **Styling:** CSS responsif
* **Database, Auth & Storage:** Supabase (PostgreSQL Database + Storage Bucket + Auth password-based untuk admin dan siswa)
* **Deployment:** Vercel / Netlify (Free Tier Hosting)

---

## 5. Scope of Work (In-Scope vs Out-of-Scope)

### 5.1 In-Scope (Termasuk dalam Paket Rp 1.000.000)
* Public Landing Page (Hero, Program & Pricing, Tutor Grid, Schedule Agenda).
* Interactive Multi-Step Registration Form (Upload Bukti Transfer dan pembuatan akun siswa).
* Portal siswa (login, status pendaftaran, paket aktif, dan materi yang diterbitkan untuk paket tersebut).
* Admin Dashboard dengan akses terbatas melalui allowlist admin, manajemen pendaftaran, dan CRUD data master.
* Katalog fasilitas belajar reusable yang dapat dikaitkan ke satu atau beberapa paket.
* CRUD materi belajar (video, modul, tautan, dan hasil belajar) untuk paket siswa.
* Integrasi Supabase Client SDK (PostgreSQL Database, Storage Bucket & Auth).
* Deployment & Domain Configuration.

### 5.2 Out-of-Scope / Phase 2 Add-ons (Di Luar Paket Utama)
* **Sistem Penilaian & Rapor Akademik Lanjutan:** Input nilai harian, rekap skor per mata pelajaran, dan analitik akademik. Hasil belajar sederhana dapat dibagikan sebagai materi/tautan oleh admin.
* **Payment Gateway Automatic Settlement:** (Midtrans/Xendit auto-approval) – Menggunakan konfirmasi manual via upload bukti transfer.
* **LMS Lanjutan:** Kuis interaktif, penugasan online, progress tracking otomatis, dan video hosting internal. Materi saat ini disimpan sebagai tautan yang dikelola admin.

---

## 6. Key Features & Functional Requirements

### 6.1 Landing Page & Public Navigation
* **Hero Section:** Banner ajakan bertindak (*CTA*) dengan headline promo semester baru dan tombol cepat menuju *Form Pendaftaran* serta *Jadwal Tryout*.
* **Navigation Bar:** Fixed navbar berisi logo, link anchor smooth scroll (`#program`, `#tutor`, `#tryout`, `#biaya`), tombol CTA *Daftar Sekarang*, dan link tersembunyi/footer ke *Login Admin*.

### 6.2 Program, Paket & Fasilitas
* Paket ditampilkan berdasarkan data di tabel `packages`, bukan daftar harga hard-coded. Kategori paket yang didukung saat ini adalah Reguler, UTBK/SNBT, dan Private.
* Harga bulanan/semesteran, nama, kategori, dan status populer dikelola admin.
* Setiap paket dapat memiliki beberapa fasilitas dari katalog bersama, misalnya tryout berkala, konsultasi tutor, modul pembelajaran, atau evaluasi hasil belajar. Admin dapat memilih fasilitas yang sudah tersedia atau menambahkan fasilitas baru ke katalog.
* Fasilitas disimpan secara relasional dan dapat dipakai ulang lintas paket. Kartu publik menampilkan fasilitas yang terhubung ke paket; kolom JSONB lama hanya dipertahankan untuk kompatibilitas data.
* Toggle harga dan tombol *Pilih Paket* meneruskan ID paket yang dipilih ke formulir pendaftaran.

### 6.3 Filterable Tutor Profile Grid
* Grid responsif berisi profil pengajar:
  * Foto profil tutor
  * Nama lengkap & almamater (cth: *S1 Teknik Kimia ITB*)
  * Bidang studi yang diampu (cth: *Matematika & Fisika*)
* **Filter Bar:** Filter tutor berdasarkan jenjang (SD, SMP, SMA) atau Mata Pelajaran.
* **Relasi Tutor ↔ Paket:** Tutor dapat dikaitkan ke satu atau beberapa paket belajar melalui tabel relasi `package_tutors`. Admin memilih tutor yang mengajar di paket tertentu saat mengedit paket; relasi ini disimpan atomik bersama paket dan fasilitas melalui RPC `save_package_with_features`.

### 6.4 Tryout & Agenda Schedule
* Tabel/Kartu daftar agenda tryout terdekat.
* **Indikator Status:** `Terbuka`, `Kuota Hampir Habis`, `Tutup`.
* **Action Button:** Tombol *Daftar Tryout* yang menyambung langsung ke modal form cepat atau bagian pendaftaran.
* **Pendaftaran Tryout Standalone:** Tryout bersifat independen dari paket kelas. Siapa pun (termasuk siswa yang tidak mengikuti paket kelas) dapat mendaftar tryout melalui modal pendaftaran cepat. Data disimpan ke tabel `tryout_registrations` dengan status `pending` dan diverifikasi admin seperti pendaftaran kelas.

### 6.5 Multi-Step Registration Form (Core Feature)
Form 3-Langkah untuk meminimalisir *bounce rate*:
* **Step 1: Informasi Siswa & Orang Tua**
  * Nama Lengkap Siswa (Text Input)
  * Asal Sekolah & Kelas (Text / Dropdown)
  * Nomor WhatsApp Siswa & Orang Tua (Phone Input)
* **Step 2: Pemilihan Program & Lokasi**
  * Kategori Program (Radio Option: Reguler / UTBK / Private)
  * Cabang Belajar (Radio Option: Cimahi / Bandung / Online)
  * Sesi Belajar Preferred (Pagi / Sore / Malam)
* **Step 3: Pembayaran & Konfirmasi**
  * Rincian tagihan berdasarkan pilihan paket.
  * Informasi No. Rekening Bank & QRIS Ruang Cendekia.
  * Drag-and-drop / File input: *Upload Bukti Transfer* (`.jpg`, `.png`, max 5MB).
  * Opsi alternatif: *Bayar Tunai di Sekretariat Bimbel*.
* **Submit Action:**
  1. Upload file ke Supabase Storage bucket `payment-proofs`.
  2. Simpan akun siswa melalui Supabase Auth dan record pendaftaran ke Supabase Table `registrations`.
  3. Redirection ke halaman *Success State* dengan tombol kirim konfirmasi otomatis ke WhatsApp Admin.
* Akun siswa tidak otomatis memberikan akses belajar: status pendaftaran perlu diverifikasi admin. Akses portal menampilkan materi terbit yang terkait dengan paket pendaftaran terverifikasi.

### 6.6 Admin Dashboard (Internal User Feature)
* **Admin Login & Auth Guard:** Form Sign-In email & password via Supabase Auth; izin admin ditentukan oleh tabel `admin_users` (allowlist), bukan semua akun yang berhasil login.
* **Dashboard Overview (Metrics):** KPI cards menampilkan total pendaftar, pendaftaran *pending*, terverifikasi, dan total agenda aktif.
* **Management Pendaftaran Siswa:**
  * Datatable list pendaftar siswa (Searching & Filtering status `Pending`, `Verified`, `Rejected`).
  * Modal Preview Bukti Transfer dengan opsi Zoom/Download file.
  * Action button ubah status pendaftaran (`Set Verified` / `Set Rejected`).
  * Quick button *Chat WhatsApp* langsung terformat ke WhatsApp Orang Tua/Siswa.
* **Master Data Management (CRUD):**
  * **Tutors CRUD:** Form tambah/edit/hapus tutor (Upload Foto, Nama, Kampus, Matpel).
  * **Tryouts CRUD:** Form tambah/edit/hapus jadwal tryout & link pengumuman hasil.
  * **Tryout Registrations Management:** Datatable pendaftar tryout standalone (nama, sekolah, jenjang, WhatsApp, metode bayar, status) dengan aksi verifikasi/tolak/hapus.
  * **Packages Pricing CRUD:** Kelola nama, kategori, harga, status populer, fasilitas yang dipilih dari katalog, dan tutor yang mengajar di paket tersebut.
  * **Learning Features CRUD:** Tambah fasilitas ke katalog bersama; satu fasilitas dapat dipakai oleh beberapa paket.
  * **Learning Resources CRUD:** Kelola materi per paket, tautan video/modul/hasil belajar, dan status publikasi untuk siswa.

### 6.7 Portal Siswa
* Siswa masuk menggunakan akun Supabase Auth yang dibuat pada alur pendaftaran.
* Portal menampilkan status pendaftaran dan paket yang terkait dengan akun siswa.
* Materi hanya ditampilkan untuk pendaftaran berstatus terverifikasi dan materi yang telah diterbitkan admin untuk paket tersebut.
* Portal mendukung pemulihan kata sandi melalui email.

---

## 7. Database Schema (Supabase PostgreSQL) & Security Policies

Skema database dikelola melalui SQL migration berversi di `supabase/migrations`. Bagian ini menjelaskan model logis; migration adalah sumber kebenaran dan harus diterapkan pada setiap environment Supabase.

### 7.1 Main Tables
* `packages`: identitas paket, kategori, harga, dan status populer. Kolom JSONB `features` lama dipertahankan untuk kompatibilitas, tetapi relasi ternormalisasi menjadi sumber utama fasilitas.
* `learning_features`: katalog fasilitas reusable (`id`, `name` unik, `description` opsional).
* `package_features`: relasi many-to-many antara `packages` dan `learning_features`; satu paket dapat memilih banyak fasilitas dan satu fasilitas dapat dipakai beberapa paket.
* `registrations`: data pendaftaran dan status verifikasi pembayaran, terhubung ke paket dan akun siswa jika tersedia.
* `tryout_registrations`: pendaftaran tryout standalone (tidak terikat paket kelas), dengan status verifikasi dan catatan admin.
* `package_tutors`: relasi many-to-many antara `packages` dan `tutors`; satu paket dapat memiliki banyak tutor dan satu tutor dapat mengajar di banyak paket.
* `admin_users`: allowlist admin berdasarkan ID pengguna Supabase Auth.
* `learning_resources`: materi yang dikelola admin dan terkait ke paket, termasuk jenis, URL, dan status publikasi.
* `tutors` dan `tryouts`: katalog publik yang dikelola admin.

### 7.2 Access Control
* RLS aktif pada tabel aplikasi. Akses publik/anonim dibatasi pada pembacaan katalog publik dan pengiriman pendaftaran berstatus `pending` melalui alur yang tersedia.
* Operasi tulis admin mensyaratkan pengguna terautentikasi yang tercatat di `admin_users`; status authenticated saja tidak memberikan hak admin.
* `learning_features` dan `package_features` dapat dibaca publik untuk kartu paket. Policy admin membatasi perubahan katalog dan relasi fasilitas.
* `save_package_with_features` memvalidasi peran admin dan menyimpan paket beserta fasilitas terpilih dan tutor terpilih dalam satu transaksi. Setiap paket wajib memiliki minimal satu fasilitas yang valid; daftar tutor opsional.
* `tryout_registrations` dapat diisi publik dengan status `pending`; siswa dapat membaca pendaftaran tryout miliknya (berdasarkan nomor WhatsApp), dan admin mengelola seluruh data.
* Akses siswa dibatasi ke pendaftaran milik akun tersebut dan materi terbit untuk pendaftaran terverifikasi. Akses bukti pembayaran diatur terpisah melalui policy Storage.
* Jangan gunakan policy authenticated menyeluruh seperti `USING (true)` untuk data admin. Terapkan policy dari migration yang berlaku, bukan contoh policy permisif.

### 7.3 Penerapan Migration Fasilitas & Tryout
* Terapkan `supabase/migrations/20261206000500_package_feature_catalog.sql` setelah migration tabel `admin_users` pada project Supabase.
* Migration membuat katalog fasilitas dan tabel relasi, memindahkan nilai fasilitas lama dari JSONB, membuat policy RLS, serta menyediakan RPC penyimpanan paket atomik.
* Terapkan `supabase/migrations/20261206001000_tryout_registrations_and_package_tutors.sql` setelahnya. Migration membuat tabel `tryout_registrations` (pendaftaran tryout standalone) dan `package_tutors` (relasi tutor↔paket), lengkap dengan policy RLS.
* Jika query masih melaporkan relasi atau RPC tidak ditemukan setelah migration sukses, refresh schema cache Supabase/PostgREST lalu muat ulang aplikasi.

---

## 8. Non-Functional Requirements

### 8.1 Performance & Speed
* **Lighthouse Score:** Minimum > 90 untuk Performance, Accessibility, dan SEO pada perangkat Mobile & Desktop.
* **Page Load Time:** First Contentful Paint (FCP) < 1.5 detik.

### 8.2 Security & Data Privacy
* **Supabase Storage RLS:** Bucket `payment-proofs` memiliki akses upload terbatas pada alur pendaftaran serta akses baca khusus admin yang berwenang.
* **Session Persistence:** Sesi Auth Admin dijaga via Supabase LocalStorage persistence dengan fitur *auto sign-out* jika *token expired*.

### 8.3 Responsiveness & UI/UX
* **Mobile First Design:** Tampilan dioptimalkan dari smartphone (360px) hingga desktop dashboard (1920px).
* **Feedback System:** Loading spinner pada submit form, dialog konfirmasi modal hapus data master, dan toast notifications.

---

## 9. Milestone & Development Timeline (1-2 Minggu)

| Tahap | Task Detail | Durasi |
| --- | --- | --- |
| **Phase 1** | Supabase Setup (Tables, RLS Policies, Storage Bucket, Auth Users) | 1 Hari |
| **Phase 2** | Public UI Components (Hero, Pricing, Tutors Grid, Tryout List) | 3 Hari |
| **Phase 3** | Integration Multi-Step Registration Form & File Upload | 2 Hari |
| **Phase 4** | Admin Dashboard (allowlist, verifikasi, katalog fasilitas, paket, tutor, tryout, dan materi) | 3 Hari |
| **Phase 5** | Portal siswa, End-to-End Testing, Security Check & Vercel Deployment | 1 Hari |

---

## 10. Success Metrics (KPI)

* **Form Completion Rate:** > 75% calon pendaftar yang membuka Step 1 berhasil menyelesaikan pendaftaran sampai Step 3.
* **Verifikasi Pembayaran Cepat:** Pengelola bimbel dapat memverifikasi status pembayaran pendaftar kurang dari 3 menit melalui Admin Dashboard.