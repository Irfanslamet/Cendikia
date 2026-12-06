# Ruang Cendekia

Platform web bimbingan belajar Ruang Cendekia untuk siswa SD–SMA dan persiapan UTBK. Situs ini menghubungkan informasi program, pendaftaran, pengelolaan operasional oleh admin, serta akses materi belajar siswa.

## Fitur utama

- **Situs publik:** menampilkan program dan harga paket, fasilitas belajar, profil tutor, serta jadwal tryout.
- **Pendaftaran kelas:** formulir pendaftaran siswa dengan pilihan paket, informasi pembayaran, dan unggah bukti pembayaran.
- **Pendaftaran tryout mandiri:** calon peserta dapat mendaftar tryout tanpa harus mengambil paket kelas.
- **Portal siswa (`/siswa`):** siswa dapat masuk, melihat status pendaftaran, paket aktif, dan materi yang tersedia setelah pendaftaran diverifikasi.
- **Dashboard admin (`/admin`):** admin yang terdaftar dapat mengelola pendaftaran kelas dan tryout, paket, fasilitas, tutor, jadwal tryout, serta materi belajar.
- **Relasi tutor dan program:** admin dapat menetapkan tutor ke paket belajar.
- **Konten terhubung ke Supabase:** data utama dan kontrol akses dikelola melalui Supabase Database, Auth, Storage, dan Row Level Security (RLS).

## Teknologi

React, TypeScript, Vite, CSS, dan Supabase.

## Menjalankan aplikasi

```sh
npm install
npm run dev
```

`npm run build` menjalankan pemeriksaan TypeScript dan membuat build produksi di `dist/`.

## Konfigurasi Supabase

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, dan `VITE_WHATSAPP_ADMIN`.
3. Terapkan **seluruh migration** secara berurutan dari `supabase/migrations/` ke project Supabase, lalu refresh schema cache jika diperlukan.
4. Daftarkan akun admin pertama pada tabel `admin_users` melalui Supabase.
5. Isi data paket, fasilitas, tutor, dan jadwal tryout di dashboard admin sebelum publikasi.

Jangan menyimpan Supabase `service_role` key di frontend atau variabel berawalan `VITE_`. Gunakan hanya URL project dan anon key di aplikasi browser. Tanpa konfigurasi Supabase, halaman publik dapat dibuka, tetapi fitur yang memerlukan data atau pengiriman pendaftaran tidak akan berfungsi normal. Isi `VITE_WHATSAPP_ADMIN` dengan nomor resmi berformat internasional tanpa tanda `+` untuk mengaktifkan tautan WhatsApp.

## Deploy

Aplikasi dapat di-deploy ke Vercel sebagai proyek Vite. Gunakan build command `npm run build`, output directory `dist`, dan atur variabel environment di pengaturan project Vercel. Setelah deploy, tambahkan domain produksi pada Supabase Authentication **URL Configuration** agar tautan konfirmasi dan pemulihan kata sandi dapat kembali ke situs.

## Catatan sebelum publikasi

Pastikan migration telah diterapkan, konfigurasi Auth dan RLS telah diperiksa, serta konten contoh seperti harga, jadwal, foto, identitas tutor, dan testimoni telah diganti dengan data resmi.
