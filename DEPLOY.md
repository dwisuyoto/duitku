# 🚀 Deploy DuitKu — Gratis & Permanen

Panduan ini membuat DuitKu online permanen dengan **alamat tetap** yang bisa dibuka
kapan saja di HP. Semuanya **gratis dan tanpa kartu kredit**.

**Total waktu: ±15 menit.**

---

## Kenapa kombinasi ini?

Hasil riset kondisi 2026:

| Platform | Free tier | Kartu kredit | Catatan |
|---|---|---|---|
| **Render** | ✅ Permanen | ❌ Tidak perlu | Satu-satunya yang masih punya free tier sungguhan |
| Railway | ❌ Dihapus 2023 | ✅ Wajib | Hanya kredit coba $5 sekali |
| Fly.io | ❌ Dihapus Okt 2024 | ✅ Wajib | Hanya trial 2 jam |

Tapi **Render free tidak punya penyimpanan permanen** — file di server terhapus setiap
kali aplikasi restart. Kalau database SQLite ditaruh di sana, semua catatan keuanganmu hilang.

**Solusinya:** database dipisah ke **Turso** — layanan SQLite di cloud, gratis selamanya
(5 GB, 500 juta baca/bulan), juga tanpa kartu kredit.

```
   HP kamu  ──►  Render (aplikasi)  ──►  Turso (database)
                  gratis permanen        gratis permanen
```

Kode DuitKu sudah disiapkan untuk keduanya: **tanpa pengaturan apa pun ia pakai file lokal,
dan begitu diberi `TURSO_URL` ia otomatis pindah ke cloud.** Tidak ada kode yang perlu diubah.

---

## Bagian 1 — Database Turso (±5 menit)

1. Buka **https://turso.tech** → **Sign up** (pakai akun GitHub, tanpa kartu kredit)
2. Buat database baru:
   - Nama: `duitku`
   - Region: pilih **Singapore (sin)** — paling dekat dari Indonesia
3. Setelah jadi, buka database itu → tab **Connect**, salin dua hal ini:
   - **URL** — bentuknya `libsql://duitku-namamu.turso.io`
   - **Auth Token** — klik *Create Token* kalau belum ada (teks panjang)

📌 Simpan keduanya, sebentar lagi dipakai.

---

## Bagian 2 — Unggah kode ke GitHub (±5 menit)

> 📱 **Pakai HP, bukan komputer?** Lompat ke **[DEPLOY-DARI-HP.md](DEPLOY-DARI-HP.md)** —
> panduan khusus tanpa Git, semua lewat browser. Lalu kembali ke Bagian 3 di bawah.

Render mengambil kode dari GitHub.

1. Buka **https://github.com/new** → nama repo `duitku` → **Create repository**
2. Dari komputer, di dalam folder `duitku`:

```bash
git init
git add .
git commit -m "DuitKu - aplikasi pencatat keuangan"
git branch -M main
git remote add origin https://github.com/USERNAME-KAMU/duitku.git
git push -u origin main
```

> File `.gitignore` sudah disiapkan, jadi `node_modules/` dan file database lokal
> tidak ikut terunggah.

**Tidak punya Git?** Bisa lewat web: di halaman repo klik **uploading an existing file**,
lalu seret semua file **kecuali** folder `node_modules` dan file `*.db`.

---

## Bagian 3 — Deploy ke Render (±5 menit)

1. Buka **https://render.com** → **Get Started** (login pakai GitHub, tanpa kartu kredit)
2. **New +** → **Web Service** → pilih repo `duitku`
3. Isi pengaturan:

   | Kolom | Isi |
   |---|---|
   | Name | `duitku` |
   | Region | **Singapore** |
   | Branch | `main` |
   | Runtime | `Node` |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | **Free** |

4. Buka **Advanced** → **Add Environment Variable**, tambahkan 4 baris:

   | Key | Value |
   |---|---|
   | `TURSO_URL` | URL dari Turso tadi (`libsql://...`) |
   | `TURSO_TOKEN` | Auth Token dari Turso tadi |
   | `JWT_SECRET` | teks acak panjang bebas, misal `duitku-kunci-rahasia-saya-2026-xyz789` |
   | `NODE_ENV` | `production` |

5. Klik **Create Web Service** dan tunggu ±3 menit.

Selesai! Alamatnya jadi seperti: **`https://duitku.onrender.com`**

> 💡 Kalau repo-mu berisi `render.yaml` (sudah saya sertakan), bisa juga pakai
> **New + → Blueprint**; Render akan mengisi semua pengaturan otomatis dan kamu
> tinggal menambahkan `TURSO_URL` dan `TURSO_TOKEN`.

---

## Bagian 4 — Buat akun & pakai di HP

1. Buka alamat Render tadi di browser HP
2. Klik tab **Daftar**, buat akunmu sendiri (bukan akun demo)
3. Menu browser → **Add to Home Screen** → jadi ikon seperti aplikasi biasa 📱

Ingin data contoh dulu? Jalankan dari komputer:

```bash
TURSO_URL="libsql://..." TURSO_TOKEN="..." npm run seed
```

---

## ⚠️ Soal "tidur" — dan cara mengatasinya

Render free **menidurkan** aplikasi setelah 15 menit tanpa kunjungan.
Kunjungan berikutnya perlu **30–60 detik** untuk membangunkannya. Setelah bangun, cepat lagi.

Datamu **aman** saat tidur — tersimpan di Turso, bukan di Render.

**Cara agar tidak pernah tidur (gratis):**

1. Daftar di **https://uptimerobot.com** (gratis, tanpa kartu)
2. **Add New Monitor**:
   - Type: **HTTP(s)**
   - URL: `https://duitku.onrender.com/api/sehat`
   - Interval: **5 menit**
3. Simpan.

UptimeRobot akan menyapa aplikasimu tiap 5 menit sehingga tidak pernah sempat tertidur.
Endpoint `/api/sehat` memang saya siapkan khusus untuk ini — ringan dan tidak menyentuh database.

---

## 🔧 Kalau ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| Halaman lama sekali terbuka | Normal untuk kunjungan pertama (aplikasi bangun dari tidur). Tunggu 1 menit. Pasang UptimeRobot agar tidak terulang. |
| "Terjadi kesalahan di server" saat login | `TURSO_URL` / `TURSO_TOKEN` salah atau tertukar. Periksa di Render → Environment. |
| Deploy gagal | Buka tab **Logs** di Render. Biasanya `node_modules` ikut terunggah — hapus dari repo. |
| Data hilang setelah deploy ulang | Berarti `TURSO_URL` belum terpasang, jadi aplikasi memakai file lokal yang ikut terhapus. |
| Login berhasil tapi langsung keluar lagi | Pastikan `NODE_ENV=production` terisi agar cookie bekerja di HTTPS. |

Cek log kapan saja: Render → service `duitku` → tab **Logs**.

---

## 🔒 Catatan keamanan

- Password disimpan sebagai hash bcrypt — tidak pernah disimpan apa adanya
- Sesi memakai JWT di cookie httpOnly, dan `secure` otomatis aktif saat `NODE_ENV=production`
- **Jangan** memakai `JWT_SECRET` bawaan dari kode saat online — selalu isi sendiri di Render
- Tiap pengguna hanya bisa melihat datanya sendiri (semua query difilter per `user_id`)

---

## 💻 Alternatif: jalankan sendiri tanpa deploy

Tidak ingin repot deploy? Jalankan di komputer, lalu buka dari HP lewat WiFi yang sama:

```bash
cd duitku
npm install
npm start
```

Cari alamat IP komputer (`ipconfig` di Windows / `ifconfig` di Mac-Linux),
lalu di HP buka `http://192.168.x.x:3000`.

Syaratnya HP dan komputer harus tersambung ke WiFi yang sama, dan komputer harus tetap menyala.
