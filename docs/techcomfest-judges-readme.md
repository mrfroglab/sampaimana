# Sampaimana — README untuk Juri Techcomfest 2027

> **Status:** dokumen pendukung untuk juri. Rulebook Techcomfest 2027 tidak
> mewajibkan README — submission wajib hanya 3 link (video demo, repo GitHub,
> URL live). Salinan file ini juga ada di paket bahan goal Techcomfest.
> Terakhir diperbarui: 5 Des 2026. Semua klaim di bawah ini terverifikasi pada
> tanggal tersebut; yang belum terverifikasi ditandai.

## Apa itu Sampaimana?

**Sampaimana ("Sampai Mana")** adalah aplikasi web pelacak publik perkembangan
kasus hukum di Indonesia — dari laporan sampai putusan. Setiap kasus punya
**linimasa lima tahap** (Pelaporan → Penyidikan → Penuntutan → Persidangan →
Putusan), tenggat, sumber terverifikasi, dan riwayat perubahan yang terbuka.

Satu kalimat: **"Kasus X sampai mana?" — dijawab dalam 30 detik, dengan sumber.**

- **Sub-tema Techcomfest:** Smart Governance & Public Service (SDG 16).
- **URL live:** https://sampaimana.hallojanu.me
- **Repo (saat ini dua repo terpisah; monorepo disiapkan untuk link submission):**
  Web — https://github.com/mrfroglab/sampaimana.git ·
  API — https://github.com/mrfroglab/api-sampaimana.git
- **Tim:** Januarsyah Akbar (UGM, TRPL Sekolah Vokasi, angkatan 2024) + rekan UGM
  (dalam proses — maksimal 3 orang, satu institusi).

## Cara pakai (alur utama)

1. **Cari kasus** — ketik kata kunci (mis. "Timah") di pencarian, atau telusuri
   daftar kasus di halaman utama.
2. **Buka detail kasus** — lihat ringkasan, para pihak/terdakwa, pengadilan,
   dan lembaga penegak hukum yang menangani.
3. **Baca linimasa 5 tahap** — setiap tahap punya tanggal, judul, dan penjelasan;
   tahap aktif ditandai jelas; riwayat perubahan status tercatat publik.
4. **Periksa sumber** — setiap tahap mencantumkan sumbernya (putusan pengadilan,
   SIPP, atau berita terverifikasi). Sumber yang belum terverifikasi ditandai.
5. **Lihat tren/statistik** — halaman `/tren` merangkum perkembangan kasus
   (saat ini masih kosong — lihat "Data saat ini" di bawah).
6. **Ekspor / pakai API** — unduh data sebagai CSV/JSON, atau panggil API publik
   (dokumentasi di `/api/docs`).

## Cara verifikasi (untuk juri — tanpa login)

| Yang dicek | Cara | Hasil yang diharapkan (5 Des 2026) |
|---|---|---|
| Aplikasi live | Buka https://sampaimana.hallojanu.me | HTTP 200, halaman utama tampil |
| API health | Buka https://sampaimana.hallojanu.me/api/health | `{"success":true,"data":{"status":"ok",...}}` |
| Daftar kasus | Buka https://sampaimana.hallojanu.me/api/cases | JSON berisi kasus (saat ini 5 kasus demo) |
| Dokumentasi API | Buka https://sampaimana.hallojanu.me/api/openapi.json atau `/api/docs` | Spesifikasi OpenAPI tampil |
| Source code | Buka link repo GitHub di submission (monorepo) | Web + API dalam satu repo |

Akun pengguna (opsional, bukan syarat juri): registrasi tersedia di aplikasi,
dengan 2FA TOTP, lockout akun, daftar sesi, dan pengecekan password bocor.

## Stack

- **Web:** React 19 · React Router 7.18.5 (SSR) · TypeScript · Tailwind 4 · Vite 7
- **API:** Node 22 · Express 5 · Prisma 6 · PostgreSQL 16 · Zod · Vitest
- **Kualitas (diperiksa 5 Des 2026):** web — typecheck lolos, lint 0 error
  (22 warning), build lolos; API — `pnpm check` lolos, **134 unit test lolos**
  (11 file). Detail build ada di laporan progres ke Janu.

## Demo vs nyata — dibedakan dengan jujur

| Item | Status |
|---|---|
| Fitur (37 route web, API lengkap) | **Nyata dan live** — semua fitur di atas berjalan di URL live |
| Data kasus di produksi | **Demo** — 5 kasus demo (Bansos Juliari, Sambo, Timah, Dago Elos, Polusi Udara Jakarta), **0 sumber terverifikasi** |
| Halaman `/tren` | Live tapi **kosong** sampai ada kasus dengan sumber terverifikasi |
| Kasus nyata pengganti | **Draft, belum live** — 5 kasus nyata (Timah, Sambo, Jessica Wongso, Setya Novanto e-KTP, Ronald Tannur) disiapkan sebagai draft di branch kerja (`prisma/real-cases-draft.json`, status DRAFT, `doNotSeed: true`). Masih butuh verifikasi editorial (nomor perkara di SIPP, tanggal tiap tahap, URL sumber) sebelum masuk produksi |
| Notifikasi email | **Belum tersedia** — SMTP belum dikonfigurasi. Notifikasi saat ini hanya muncul di situs. Klaim email di halaman pengaturan akun sudah diperbaiki agar tidak menjanjikan email |
| Dokumen legal (Privacy/Terms/SECURITY.md) | **Belum ada** — placeholder nama pengelola, email kontak, dan tanggal berlaku masih menunggu diisi pemilik project |

## Struktur repo (monorepo submission — rencana)

```
sampaimana-monorepo/        (nama repo final ditentukan Janu)
├── web/                    ← dari repo sampaimana (React)
├── api/                    ← dari repo api-sampaimana (Node/Express/Prisma)
└── README.md               ← file ini (versi repo)
```

Repo utama web dan API **tetap terpisah di branch main masing-masing** sampai Janu
memutuskan dan menjalankan penggabungan. Monorepo hanya disiapkan sebagai draft
untuk link submission GitHub.

## Batasan yang diketahui

- Data produksi masih demo; `/tren` kosong.
- Email notifikasi belum tersedia (SMTP off).
- Dokumen legal belum dibuat.
- Project sudah live/publik — klarifikasi orisinalitas (rulebook G.1) ke panitia
  masih berjalan; itu di luar kendali teknis repo ini.
