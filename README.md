<div align="center">

<img src="public/logo-kemenkes-rs-ngoerah.png" alt="Kemenkes RS Ngoerah" height="72" />

# NICe — Ngoerah Information & Customer Service

**Aplikasi internal pencatatan, pemantauan, dan pelaporan kegiatan**
**Divisi Hukum & Hubungan Masyarakat — RSUP Prof. Ngoerah, Bali**

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?logo=supabase&logoColor=white)

<img src="public/foto-rs-ngoerah.webp" alt="Gedung RSUP Prof. Ngoerah" width="720" />

</div>

---

## Daftar isi

1. [Tentang aplikasi](#tentang-aplikasi)
2. [Fitur](#fitur)
3. [Status kegiatan](#status-kegiatan)
4. [Peran pengguna](#peran-pengguna)
5. [Teknologi](#teknologi)
6. [Arsitektur](#arsitektur)
7. [Struktur database](#struktur-database)
8. [Struktur folder](#struktur-folder)
9. [Instalasi & menjalankan](#instalasi--menjalankan)
10. [Variabel lingkungan](#variabel-lingkungan)
11. [Perintah npm](#perintah-npm)
12. [Laporan PDF & Excel](#laporan-pdf--excel)
13. [Keamanan](#keamanan)
14. [Deploy](#deploy)
15. [Pemecahan masalah](#pemecahan-masalah)

---

## Tentang aplikasi

Sebelumnya, jadwal kegiatan Ka. Sub Bag Hukum ditulis di papan tulis kantor (kolom *No, Hari, Tanggal, Kegiatan, Tempat, Ket.*). NICe memindahkan papan itu ke web, sehingga:

- seluruh staf divisi melihat jadwal yang **sama dan selalu terbaru**;
- kegiatan yang terlewat **otomatis ditandai Terlambat**;
- rekap bulanan/periodik bisa **diunduh sebagai PDF atau Excel** untuk laporan pimpinan.

## Fitur

| Menu | Kegunaan |
|---|---|
| **Dashboard** | Sapaan, kegiatan berikutnya, ringkasan bulan berjalan (total, jam kegiatan, terlambat, selesai), sebaran kategori, grafik aktivitas minggu ini, agenda mendatang. |
| **Kalender** | Tampilan bulanan; klik tanggal untuk melihat dan menambah kegiatan pada hari itu. Tombol **Cetak bulanan** mengunduh jadwal sebulan (Excel). |
| **Jadwal harian** | Timeline per jam (05.00–24.00) dengan garis "sekarang"; klik jam kosong untuk langsung mengisi form. Tombol **Cetak harian** mengunduh jadwal hari itu (Excel). |
| **Papan kegiatan** | Versi digital papan tulis kantor: tabel mingguan per hari, judul papan bisa diedit, filter kategori, mode **layar penuh** untuk TV ruangan, **Cetak mingguan** (Excel, mengikuti filter kategori), dan pembaruan otomatis tiap 30 detik. |
| **Monitoring** | Filter periode (bulan ini, bulan lalu, 3/6 bulan, tahun ini, rentang kustom), kategori, status, dan pencarian; grafik status, tingkat penyelesaian, rekap per kategori, daftar "perlu tindak lanjut", tabel detail, **unduh PDF / Excel**, dan cetak. |
| **Pengguna** *(admin)* | Kelola akun lengkap: tambah, cari & filter, ubah nama/email/bidang/peran/status, ganti password (dengan pembuat password acak), dan hapus akun. |

Fitur pendukung: pencarian global di topbar, tombol **Urungkan** setelah menghapus kegiatan, opsi waktu "sampai selesai", kategori berwarna (Rapat, Kajian hukum, Perjanjian, Publikasi, Pengaduan, Acara, Lainnya), dan tampilan responsif.

## Status kegiatan

Status **tidak disimpan**, tetapi dihitung dari waktu sekarang (zona **WITA**, `Asia/Makassar`), sehingga selalu akurat:

```mermaid
stateDiagram-v2
    [*] --> Direncanakan: kegiatan dibuat
    Direncanakan --> Selesai: ditandai selesai
    Direncanakan --> Terlambat: waktu lewat, belum ditandai
    Terlambat --> Selesai: ditandai selesai
    Selesai --> Direncanakan: tanda selesai dibatalkan
```

Untuk kegiatan "sampai selesai", batas waktunya dianggap pukul 23.59 pada hari itu.

## Peran pengguna

| Hak akses | Staf | Admin |
|---|:---:|:---:|
| Melihat semua menu kegiatan | ✅ | ✅ |
| Menambah, mengubah, menandai selesai, menghapus kegiatan | ✅ | ✅ |
| Mengubah judul papan | ✅ | ✅ |
| Mengunduh laporan PDF / Excel | ✅ | ✅ |
| Mengelola pengguna | — | ✅ |

Akun yang dinonaktifkan langsung dikeluarkan dan tidak dapat membaca data.

## Teknologi

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, `proxy.ts`) |
| UI | React 19, CSS murni (`app/globals.css`), font Plus Jakarta Sans |
| Database & login | Supabase (PostgreSQL, Auth, Row Level Security) via `@supabase/ssr` |
| Validasi | Zod 4 |
| Laporan | ExcelJS (Excel), jsPDF + jspdf-autotable (PDF) — dibuat di server |

## Arsitektur

```mermaid
flowchart LR
    U[Browser staf] -->|HTTP| P[proxy.ts<br/>cek sesi & akun aktif]
    P --> S[Server Components<br/>halaman]
    U -->|form| A[Server Actions<br/>simpan / hapus / selesai]
    U -->|unduh| R["Route /monitoring/ekspor<br/>(pdf / excel)"]
    S --> DB[(Supabase Postgres<br/>+ RLS)]
    A --> DB
    R --> DB
    P --> AU[Supabase Auth]
```

- Data dibaca di server (`lib/data.ts`) lalu dikirim ke komponen.
- Setiap perubahan lewat **Server Action** (`app/actions/kegiatan.ts`) yang memvalidasi input dengan Zod, lalu memperbarui semua halaman.
- Logika bersama (status, tanggal WITA, rekap) ada di `lib/kegiatan.ts` dan dipakai oleh server maupun browser.

## Struktur database

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFIL : "memiliki"
    PROFIL ||--o{ KEGIATAN : "mencatat"
    PROFIL {
        uuid id PK
        text nama
        text email
        peran peran "admin | staf"
        bidang bidang "hukum | humas"
        bool aktif
    }
    KEGIATAN {
        uuid id PK
        text judul
        text tempat
        date tanggal
        time jam_mulai
        time jam_selesai
        bool sampai_selesai
        kategori_kegiatan kategori
        text keterangan
        text catatan
        bool selesai
        timestamptz selesai_pada
        uuid dibuat_oleh FK
        uuid diubah_oleh FK
    }
    PENGATURAN {
        text kunci PK
        text nilai
    }
```

Tabel **`kata_sandi`** menyimpan catatan password setiap akun yang dibuat lewat menu Pengguna atau `seed:admin`. Tabel ini **hanya bisa dilihat dari dashboard Supabase** (Table Editor); aplikasi web tidak bisa membacanya karena RLS aktif tanpa policy dan hak akses `anon`/`authenticated` dicabut. Password yang diganti langsung di dashboard Supabase tidak ikut tercatat.

Skema lengkap, trigger, dan kebijakan RLS ada di folder [`supabase/migrations/`](supabase/migrations/).

## Struktur folder

```
nice-pencatatan-kegiatan/
├── app/
│   ├── (auth)/login/            Halaman & aksi login/logout
│   ├── (app)/                   Halaman setelah login (memakai sidebar)
│   │   ├── page.tsx             Dashboard
│   │   ├── kalender/            Kalender bulanan
│   │   ├── jadwal/              Jadwal harian (timeline)
│   │   ├── papan/               Papan kegiatan mingguan
│   │   ├── monitoring/          Rekap & laporan
│   │   │   └── ekspor/[format]/ Unduh PDF / Excel
│   │   └── pengguna/            Kelola pengguna (admin)
│   ├── actions/kegiatan.ts      Server Actions kegiatan
│   ├── globals.css              Seluruh gaya tampilan
│   └── layout.tsx               Layout akar & font
├── components/                  Sidebar, form, item, grafik, ikon, ilustrasi
├── lib/
│   ├── kegiatan.ts              Tipe, kategori, status, tanggal WITA, rekap
│   ├── laporan.ts               Pembuat file Excel & PDF
│   ├── data.ts · auth.ts        Akses data & pengguna (server)
│   ├── database.types.ts        Tipe tabel Supabase
│   └── supabase/                Klien browser, server, admin, proxy
├── supabase/migrations/         Skema database + RLS
├── scripts/                     Seed admin, seed data contoh, uji laporan
├── public/                      Logo & foto gedung
├── prototipe/index.html         Prototipe awal satu file (arsip)
└── proxy.ts                     Wajib login untuk semua halaman
```

## Instalasi & menjalankan

**Prasyarat:** Node.js 22 atau lebih baru, akun [Supabase](https://supabase.com) (paket gratis cukup).

1. **Clone dan pasang dependensi**
   ```bash
   git clone https://github.com/edgarkusuma07/NICe_Ngoerah_information_Customer_Service.git
   cd NICe_Ngoerah_information_Customer_Service
   npm install
   ```
2. **Buat project Supabase** (region Singapore disarankan).
3. **Isi konfigurasi** — salin `.env.example` menjadi `.env.local`, lalu isi nilainya (lihat [Variabel lingkungan](#variabel-lingkungan)).
4. **Buat tabel** — di dashboard Supabase buka **SQL Editor → New query**, jalankan (**Run**) isi setiap file di `supabase/migrations/` secara berurutan: `20261216000100_skema_awal.sql`, lalu `20261217000100_kata_sandi.sql`.
   *Alternatif lewat CLI:* `npx supabase login`, `npm run db:link -- --project-ref <ref>`, `npm run db:push`.
5. **Buat akun admin pertama**
   ```bash
   npm run seed:admin
   ```
6. *(Opsional)* **Isi data contoh** (±70 kegiatan):
   ```bash
   npm run seed:demo
   ```
7. **Jalankan**
   ```bash
   npm run dev
   ```
   Buka <http://localhost:3000> dan masuk dengan akun admin. Akun staf lain ditambahkan dari menu **Pengguna**.

> Jalankan semua perintah `npm` dari **dalam folder proyek** (yang berisi `package.json`).

## Variabel lingkungan

| Nama | Wajib | Keterangan |
|---|:---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | URL project, mis. `https://xxxx.supabase.co` (**tanpa** `/rest/v1`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | Key publik (`sb_publishable_…`). |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Key rahasia; dipakai server untuk membuat akun. **Jangan pernah dibagikan.** |
| `SEED_ADMIN_EMAIL` | seed | Email admin pertama. |
| `SEED_ADMIN_PASSWORD` | seed | Password admin pertama (min. 8 karakter). |
| `SEED_ADMIN_NAMA` | seed | Nama tampilan admin. |

Semua nilai diambil dari **Project Settings → API** di dashboard Supabase. File `.env.local` sudah dikecualikan oleh `.gitignore`.

## Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan di port 3000 |
| `npm run build` · `npm start` | Build & jalankan versi produksi |
| `npm run lint` | Pemeriksaan ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run seed:admin` | Membuat / memperbarui akun admin dari `.env.local` |
| `npm run seed:demo` | Mengisi contoh kegiatan |
| `npm run test:laporan -- <folder>` | Membuat contoh `uji.pdf` & `uji.xlsx` tanpa database |
| `npm run db:link` · `npm run db:push` | Menghubungkan & memasang migrasi lewat Supabase CLI |

## Laporan PDF & Excel

Dari menu **Monitoring**, laporan mengikuti filter yang sedang aktif.

- **PDF** (A4 landscape): kop RSUP Prof. Ngoerah, judul *Laporan Rekap Kegiatan*, ringkasan, rekap per kategori, tabel detail, kolom tanda tangan *Mengetahui, Ka. Sub Bag Hukum*, dan nomor halaman.
- **Excel**: sheet **Rekap** (ringkasan & per kategori) dan **Detail kegiatan** (header beku dan filter otomatis).
- **Cetak**: tombol cetak di halaman Monitoring memakai tata letak khusus cetak.

Selain itu, ada unduhan **Excel jadwal** bergaya papan kantor (kolom NO, HARI, TANGGAL digabung per hari, judul berkop, ringkasan status, siap cetak A4 landscape):

| Tombol | Halaman | Isi |
|---|---|---|
| Cetak harian | Jadwal harian | Semua kegiatan pada tanggal yang dipilih |
| Cetak mingguan | Papan kegiatan | Senin–Minggu, hari kosong ditandai "—" |
| Cetak bulanan | Kalender | Hari-hari yang memiliki kegiatan dalam bulan yang dipilih |

## Keamanan

- Semua halaman wajib login (`proxy.ts`); akun nonaktif dikeluarkan otomatis.
- **Row Level Security** aktif di semua tabel: hanya pengguna aktif yang dapat membaca/menulis; pengunjung tanpa login ditolak.
- Kelola pengguna hanya untuk admin dan dicek ulang di server; admin tidak bisa mengubah peran, menonaktifkan, atau menghapus akunnya sendiri, sehingga selalu ada minimal satu admin.
- Input divalidasi dengan Zod di server; key rahasia hanya dipakai di server (`server-only`).

## Deploy

Aplikasi siap di-deploy ke [Vercel](https://vercel.com):

1. Import repo ini di Vercel.
2. Isi tiga variabel `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` di **Settings → Environment Variables**.
3. Deploy. Tambahkan domain Vercel ke **Authentication → URL Configuration** di Supabase.

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| `npm error ENOENT … package.json` | Perintah dijalankan di folder yang salah. Masuk ke folder proyek dulu (`cd nice-pencatatan-kegiatan`). |
| Halaman login menampilkan "Supabase belum dikonfigurasi" | `.env.local` belum ada atau belum diisi. Salin dari `.env.example`, lalu restart `npm run dev`. |
| `Could not find the table 'public.profil'` (PGRST205) | Migrasi belum dijalankan di project Supabase yang dipakai. Jalankan file SQL di SQL Editor. |
| Login selalu gagal / kembali ke halaman login | Akun belum punya profil aktif. Jalankan `npm run seed:admin` atau aktifkan dari menu Pengguna. |
| Koneksi gagal meski key benar | Pastikan URL **tanpa** akhiran `/rest/v1/`. |
| Port 3000 sudah dipakai | Hentikan server lama atau jalankan `npm run dev -- -p 3100`. |

---

<div align="center">
<sub>Dikembangkan untuk Divisi Hukum & Hubungan Masyarakat RSUP Prof. Ngoerah · Denpasar, Bali</sub>
</div>
