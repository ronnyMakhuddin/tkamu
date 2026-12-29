# CBT TKA — Tes Kemampuan Akademik (SD · SMP · SMA)

**by Ronny Makhfuddin Akbar**

Aplikasi ujian berbasis komputer (Next.js + Neon Postgres) dengan desain **claymorphism** dan efek animasi **Sakuga VFX**.

## Fitur
- **Siswa masuk dengan email + nama lengkap** tanpa daftar (otomatis terdaftar; nama berfungsi sebagai kunci kedua).
- **Tipe soal**: Pilihan Ganda, PG Kompleks (MCMA), PG Kompleks Kategori (Benar/Salah, Sesuai/Tidak Sesuai, Ya/Tidak, Fakta/Opini).
- **Editor soal** dengan **rumus LaTeX** (`$...$`, `$$...$$`, toolbar rumus), **unggah/tempel gambar** (dikompres ke WebP, disimpan di Neon), pratinjau langsung.
- **Impor soal** dari Excel/CSV/JSON + template Excel berpetunjuk; mapel dibuat otomatis.
- **Ujian tanpa token**: jenjang, mapel, durasi, jadwal buka/tutup, acak soal & opsi, skor parsial, bobot.
- **Ujian bisa diulang**: tiap pengulangan menjadi percobaan ke-1, ke-2, dst. dan semuanya tersimpan di riwayat (nilai terakhir & terbaik). Batas pengulangan bisa diatur (0 = tanpa batas).
- **Pratinjau ujian** untuk admin: coba semua soal dengan tampilan siswa, lihat kunci & pembahasan, tanpa membuat sesi atau nilai.
- **Anti curang**: wajib layar penuh, deteksi pindah tab/aplikasi, kehilangan fokus, keluar layar penuh, DevTools, layar terbagi, salin/tempel, klik kanan, tombol pintas, cetak/tangkap layar; watermark nama siswa; konten diburamkan saat tidak fokus; **kunci otomatis** setelah N pelanggaran (dibuka pengawas); satu akun = satu perangkat aktif; kunci jawaban tidak pernah dikirim ke peramban; waktu dihitung di server.
- **Monitor pengawas** real-time: status, progres, online/offline, pelanggaran, buka kunci, tambah waktu, paksa selesai, reset, ekspor Excel.
- **Riwayat pengerjaan** siswa (untuk siswa dan admin) dengan log pelanggaran.
- **Pembahasan AI** via OpenRouter (model gratis `openrouter/free`), dibuat admin atau diminta siswa di riwayat, lalu disimpan.

## Deploy ke Vercel
1. Import repo ini di Vercel (framework: Next.js).
2. Environment Variables:
   | Nama | Isi |
   |---|---|
   | `DATABASE_URL` | Connection string Neon (otomatis bila Neon dihubungkan lewat Vercel → Storage) |
   | `AUTH_SECRET` | String acak panjang (≥32 karakter) |
   | `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Akun admin pertama (default `admin` / `admin123`) — segera ganti di menu Pengaturan |
   | `OPENROUTER_API_KEY` | Kunci API dari openrouter.ai (gratis) untuk pembahasan AI |
   | `OPENROUTER_MODEL` | Opsional, default `openrouter/free` |
3. Deploy. Tabel dibuat otomatis di schema `cbt_tka` saat pertama dipakai (lihat `db/schema.sql`).

## Pengembangan lokal
```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL dsb.
npm run dev
```
Untuk Postgres lokal biasa (bukan Neon), tambahkan `LOCAL_PG=1` dan `npm i -D pg`.

## Format impor Excel
Kolom: `jenjang, mapel, tipe, stimulus, pertanyaan, gambar, opsi_a..opsi_e, kunci, label, bobot, pembahasan`.
- `tipe`: `pg` · `mcma` · `kategori`
- `kunci`: pg `A` · mcma `A,C,E` · kategori `B,S,B` atau `S,TS,S`
- Rumus: `$\frac{1}{2}$`, gambar: `![gambar](https://...)`

Unduh template lengkap dari menu **Impor Soal**.
