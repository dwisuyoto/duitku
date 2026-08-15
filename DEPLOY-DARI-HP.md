# 📱 Deploy DuitKu Sepenuhnya dari HP

Panduan ini menggantikan **Bagian 2** di `DEPLOY.md`. Tidak perlu komputer sama sekali —
cukup HP dan browser. **Total ±20 menit.**

---

## Kabar baik: tidak perlu folder

GitHub lewat browser HP **tidak bisa mengunggah folder**, hanya file satu per satu.
Itu masalah karena DuitKu punya folder `public/`.

**Sudah saya atasi:** kode DuitKu kini mendeteksi otomatis kedua susunan.
Kamu boleh mengunggah **semua file rata dalam satu tingkat**, tanpa folder apa pun.
Aplikasi tetap berjalan normal — sudah saya uji di kedua susunan.

Jadi susunan repo-mu nanti cukup begini:

```
duitku/
├── server.js
├── db.js
├── package.json
├── package-lock.json
├── seed-demo.js
├── render.yaml
├── .gitignore
├── index.html      ← tanpa folder public/
├── style.css       ← tanpa folder public/
└── app.js          ← tanpa folder public/
```

---

## Langkah 1 — Unduh paketnya (1 menit)

Di ruang kerja ini ada berkas **`duitku-untuk-github.zip`** (36 KB, 12 file).
Ketuk berkas itu → **Download**. Semua file sudah rata, siap unggah.

Buka ZIP-nya pakai aplikasi berkas bawaan HP (Files / Pengelola File) atau
**ZArchiver** (gratis di Play Store), lalu **ekstrak** ke satu folder.

---

## Langkah 2 — Buat akun & repo GitHub (5 menit)

1. Buka **github.com** di browser HP → **Sign up** (gratis)
2. Setelah masuk, buka **github.com/new**
3. Isi:
   - **Repository name**: `duitku`
   - Pilih **Public** (wajib publik agar Render gratis bisa membacanya)
   - ❌ **Jangan** centang "Add a README file" — biarkan repo kosong
4. Ketuk **Create repository**

---

## Langkah 3 — Unggah file (7 menit)

Di halaman repo yang baru dibuat, cari tulisan
**"uploading an existing file"** (ada di kalimat *"...or upload files"*) → ketuk.

Lalu **choose your files** → pilih file dari HP.

> 💡 **Tips penting:** kamu bisa memilih **banyak file sekaligus**. Tekan lama satu file,
> lalu centang semuanya. Tidak perlu satu per satu.

Unggah **11 file** ini:

| No | Nama file | Keterangan |
|---|---|---|
| 1 | `server.js` | Otak aplikasi |
| 2 | `db.js` | Pengatur database |
| 3 | `package.json` | Daftar kebutuhan |
| 4 | `package-lock.json` | Versi pasti tiap kebutuhan |
| 5 | `seed-demo.js` | Pengisi data contoh |
| 6 | `render.yaml` | Pengaturan deploy |
| 7 | `index.html` | Halaman |
| 8 | `style.css` | Tampilan |
| 9 | `app.js` | Logika tampilan |
| 10 | `README.md` | Dokumentasi |
| 11 | `DEPLOY.md` | Panduan |

Setelah semua muncul di daftar, gulir ke bawah → ketuk **Commit changes**.

### Soal file `.gitignore`

Di ZIP namanya **`gitignore.txt`** — karena Android sering menyembunyikan file
yang diawali titik. Cara memasangnya:

1. Unggah `gitignore.txt` bersama file lain
2. Setelah ter-commit, ketuk file `gitignore.txt` di GitHub
3. Ketuk ikon **pensil** (✏️) untuk mengubah
4. Hapus nama `gitignore.txt` di kolom atas, ganti jadi **`.gitignore`** (pakai titik di depan)
5. **Commit changes**

> File ini opsional — kalau merepotkan, lewati saja. Fungsinya hanya mencegah
> file sampah ikut terunggah nanti.

---

## Langkah 4 — Lanjut ke Render

Sekarang kembali ke **`DEPLOY.md` Bagian 3**, semuanya sama persis dan
semua bisa dikerjakan dari browser HP.

Ringkasnya:
1. **render.com** → Get Started with GitHub
2. **New +** → **Web Service** → pilih repo `duitku`
3. Region **Singapore**, Instance Type **Free**
4. Tambahkan 4 Environment Variable: `TURSO_URL`, `TURSO_TOKEN`, `JWT_SECRET`, `NODE_ENV`
5. **Create Web Service**

Jangan lupa Bagian 1 (bikin database Turso) dikerjakan lebih dulu — juga bisa dari HP.

---

## ✅ Cara memastikan unggahanmu benar

Buka halaman repo-mu. Kamu harus melihat **11 berkas** berjajar rata,
**tanpa folder** sama sekali. Kalau ada folder bernama `public`, tidak masalah juga —
aplikasi tetap jalan. Yang penting `index.html`, `style.css`, dan `app.js`
ada di tempat yang sama satu sama lain.

---

## 🔧 Masalah yang sering muncul saat unggah dari HP

| Gejala | Solusi |
|---|---|
| Tidak menemukan tombol upload | Pastikan repo masih kosong. Kalau sudah ada README, ketuk **Add file** → **Upload files** di kanan atas. |
| Tampilan GitHub terlalu sempit | Menu browser → centang **Situs desktop** / **Desktop site**. |
| File tidak bisa dipilih | Ekstrak dulu ZIP-nya. Berkas di dalam ZIP tidak bisa langsung diunggah. |
| Unggahan terputus di tengah | Unggah bertahap: 5 file dulu, commit, lalu **Add file → Upload files** lagi untuk sisanya. |
| Tidak melihat `gitignore.txt` | Aktifkan "Tampilkan file tersembunyi" di pengelola berkas, atau lewati saja file ini. |
| Deploy gagal, log bilang `Cannot find module` | Ada file yang belum terunggah. Cocokkan dengan tabel 11 file di atas. |
| Halaman terbuka tapi polos tanpa warna | `style.css` belum terunggah atau namanya berubah (misal jadi `style(1).css`). |

---

## 💡 Alternatif tanpa GitHub sama sekali

Kalau langkah GitHub terasa merepotkan, Render juga bisa menerima unggahan langsung —
tapi butuh CLI dari komputer, jadi justru lebih sulit dari HP.

**Cara termudah tanpa GitHub:** minta bantuan seseorang yang punya laptop untuk
menjalankan 5 baris perintah di `DEPLOY.md`. Setelah repo jadi sekali,
semua pembaruan berikutnya bisa kamu lakukan sendiri dari HP lewat browser.
