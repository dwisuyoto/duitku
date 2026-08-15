# 💰 DuitKu — Pencatat Keuangan Pribadi

Aplikasi web full-stack untuk mencatat pemasukan & pengeluaran pribadi, lengkap dengan
login multi-user, kategori, anggaran bulanan, grafik, dan ekspor CSV. Semua antarmuka
berbahasa Indonesia.

## ✨ Fitur

| Fitur | Keterangan |
|---|---|
| 🔐 **Login multi-user** | Daftar & masuk dengan username + password. Password di-hash (bcrypt), sesi pakai JWT di cookie httpOnly. Data tiap user terpisah total. |
| 🧾 **Transaksi** | Tambah, edit, hapus pemasukan/pengeluaran. Input rupiah auto-format (`45000` → `45.000`). |
| 🏷️ **Kategori** | 13 kategori bawaan otomatis saat daftar. Bisa tambah sendiri lengkap dengan emoji & warna. |
| 📊 **Dasbor** | Kartu ringkasan (pemasukan, pengeluaran, selisih, saldo total), grafik batang arus kas 6 bulan, dan peringkat pengeluaran per kategori. |
| 🎯 **Anggaran** | Set batas belanja bulanan per kategori. Progress bar berubah kuning di >80% dan merah saat melebihi batas. |
| 🔍 **Filter & cari** | Filter berdasarkan jenis, kategori, dan pencarian teks pada catatan. |
| 📅 **Pemilih bulan** | Semua ringkasan & anggaran mengikuti bulan yang dipilih di kanan atas. |
| ⬇️ **Ekspor CSV** | Unduh seluruh transaksi, siap dibuka di Excel (sudah pakai BOM UTF-8 agar emoji & huruf tidak rusak). |
| 📱 **Responsif** | Sidebar berubah jadi menu geser di layar HP. |

## 🌐 Online permanen & gratis

Ingin dibuka kapan saja dari HP dengan alamat tetap? Ikuti **[DEPLOY.md](DEPLOY.md)** —
panduan lengkap ±15 menit memakai **Render + Turso**, keduanya gratis permanen
tanpa kartu kredit.

## 🚀 Cara menjalankan di komputer

```bash
cd duitku
npm install
npm start
```

Buka http://localhost:3000

### Akun demo
Sudah tersedia data contoh 5 bulan (±340 transaksi) supaya grafik langsung terisi:

```
username : demo
password : rahasia123
```

Untuk mengisi ulang data contoh: `npm run seed`
(perintah ini menghapus transaksi & anggaran milik akun `demo` lalu membuatnya kembali).

Kalau ingin mulai dari nol, cukup daftar akun baru lewat tab **Daftar**.

## 🛠️ Teknologi

- **Backend** — Node.js + Express 5
- **Database** — SQLite via `@libsql/client`, **dua mode otomatis**:
  - tanpa pengaturan → file lokal `duitku.db`
  - ada `TURSO_URL` → Turso (SQLite di cloud) — tanpa mengubah kode sedikit pun
- **Auth** — bcryptjs (hash password) + jsonwebtoken (cookie httpOnly, 30 hari, `secure` otomatis di produksi)
- **Frontend** — HTML + CSS + JavaScript vanilla (tanpa framework & tanpa CDN, jadi bisa jalan offline)

## ⚙️ Variabel lingkungan

Semuanya opsional saat dijalankan lokal.

| Variabel | Fungsi |
|---|---|
| `TURSO_URL` | Alamat database Turso. Kalau kosong, pakai file lokal. |
| `TURSO_TOKEN` | Token akses Turso. |
| `JWT_SECRET` | Kunci penanda tangan sesi. **Wajib diisi saat online.** |
| `NODE_ENV` | Isi `production` saat online agar cookie `secure` aktif. |
| `PORT` | Port server (bawaan 3000). |

## 📁 Struktur

```
duitku/
├── server.js        # Express: routing + seluruh REST API
├── db.js            # Skema database + pemilih mode lokal/Turso
├── seed-demo.js     # Pengisi data contoh akun "demo"
├── render.yaml      # Blueprint deploy otomatis ke Render
├── DEPLOY.md        # Panduan deploy gratis & permanen
├── duitku.db        # File database lokal (dibuat otomatis)
├── preview/         # Screenshot tampilan aplikasi
└── public/
    ├── index.html   # Struktur halaman
    ├── style.css    # Tema gelap
    └── app.js       # Logika SPA (routing, fetch, render, grafik)
```

## 🔌 Ringkasan API

Semua endpoint di bawah `/api` (kecuali daftar/masuk) butuh cookie sesi.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/daftar` | Buat akun baru |
| POST | `/api/masuk` | Login |
| POST | `/api/keluar` | Logout |
| GET | `/api/saya` | Info user yang sedang login |
| GET/POST/DELETE | `/api/kategori` | Kelola kategori |
| GET/POST | `/api/transaksi` | Daftar (filter: `dari`, `sampai`, `jenis`, `kategori_id`, `cari`, `limit`) & tambah |
| PUT/DELETE | `/api/transaksi/:id` | Ubah / hapus transaksi |
| GET | `/api/ringkasan?dari=&sampai=` | Statistik dasbor |
| GET/POST/DELETE | `/api/anggaran` | Kelola anggaran |
| GET | `/api/ekspor` | Unduh CSV |
| GET | `/api/sehat` | Cek kesehatan (dipakai UptimeRobot agar server tidak tidur) |

## 🔒 Catatan keamanan

- Password disimpan sebagai hash bcrypt, tidak pernah disimpan apa adanya
- Setiap query difilter per `user_id`, jadi data antar pengguna terisolasi penuh
- Cookie `secure` menyala otomatis saat `NODE_ENV=production`
- **Saat online, wajib mengisi `JWT_SECRET` sendiri** — jangan pakai nilai bawaan di kode
- Untuk trafik publik yang ramai, pertimbangkan menambah rate limiting pada `/api/masuk`
