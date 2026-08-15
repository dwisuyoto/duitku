const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const path = require('path');
const { q, semua, satu, siapkanDb, seedKategori } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'duitku-rahasia-lokal-ganti-di-produksi';
const PRODUKSI = process.env.NODE_ENV === 'production';

const fs = require('fs');

/**
 * Folder berkas tampilan.
 * Normalnya ada di public/. Tapi kalau semua file diunggah "rata" ke satu folder
 * (cara termudah saat upload lewat HP), file tampilan ada di folder utama.
 * Kode ini mendeteksi keduanya secara otomatis.
 */
const DIR_PUBLIK = fs.existsSync(path.join(__dirname, 'public', 'index.html'))
  ? path.join(__dirname, 'public')
  : __dirname;

const BERKAS_TAMPILAN = new Set(['/index.html', '/style.css', '/app.js', '/favicon.ico']);

app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

// hanya sajikan berkas tampilan — jangan bocorkan server.js, db.js, dll.
app.use((req, res, next) => {
  if (BERKAS_TAMPILAN.has(req.path)) {
    return res.sendFile(path.join(DIR_PUBLIK, path.basename(req.path)), (e) => e && next());
  }
  next();
});

/* ---------- helper ---------- */
const rupiah = (n) => Number(n) || 0;
const bungkus = (fn) => (req, res) => fn(req, res).catch((e) => {
  console.error(e);
  res.status(500).json({ error: 'Terjadi kesalahan di server' });
});

function setCookie(res, user) {
  const token = jwt.sign({ id: user.id, username: user.username }, SECRET, { expiresIn: '30d' });
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: PRODUKSI,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

function auth(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Belum login' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sesi tidak valid, silakan login ulang' });
  }
}

/* ---------- AUTH ---------- */
app.post('/api/daftar', bungkus(async (req, res) => {
  const { username, nama, password } = req.body || {};
  if (!username || !nama || !password)
    return res.status(400).json({ error: 'Nama, username, dan password wajib diisi' });
  if (String(username).length < 3)
    return res.status(400).json({ error: 'Username minimal 3 karakter' });
  if (String(password).length < 6)
    return res.status(400).json({ error: 'Password minimal 6 karakter' });

  const uname = String(username).toLowerCase().trim();
  if (await satu('SELECT id FROM users WHERE username = ?', [uname]))
    return res.status(409).json({ error: 'Username sudah dipakai' });

  const hash = bcrypt.hashSync(String(password), 10);
  const r = await q('INSERT INTO users (username, nama, password_hash) VALUES (?,?,?)',
    [uname, String(nama).trim(), hash]);
  const id = Number(r.lastInsertRowid);

  await seedKategori(id);
  const user = { id, username: uname, nama: String(nama).trim() };
  setCookie(res, user);
  res.json({ user });
}));

app.post('/api/masuk', bungkus(async (req, res) => {
  const { username, password } = req.body || {};
  const uname = String(username || '').toLowerCase().trim();
  const user = await satu('SELECT * FROM users WHERE username = ?', [uname]);
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash))
    return res.status(401).json({ error: 'Username atau password salah' });
  setCookie(res, user);
  res.json({ user: { id: user.id, username: user.username, nama: user.nama } });
}));

app.post('/api/keluar', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

app.get('/api/saya', auth, bungkus(async (req, res) => {
  const user = await satu('SELECT id, username, nama FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(401).json({ error: 'User tidak ditemukan' });
  res.json({ user });
}));

/* ---------- KATEGORI ---------- */
app.get('/api/kategori', auth, bungkus(async (req, res) => {
  res.json(await semua(
    'SELECT * FROM kategori WHERE user_id = ? ORDER BY jenis DESC, nama', [req.user.id]));
}));

app.post('/api/kategori', auth, bungkus(async (req, res) => {
  const { nama, jenis, ikon, warna } = req.body || {};
  if (!nama || !['pemasukan', 'pengeluaran'].includes(jenis))
    return res.status(400).json({ error: 'Nama dan jenis kategori wajib benar' });
  try {
    const r = await q('INSERT INTO kategori (user_id, nama, jenis, ikon, warna) VALUES (?,?,?,?,?)',
      [req.user.id, String(nama).trim(), jenis, ikon || '🏷️', warna || '#64748b']);
    res.json(await satu('SELECT * FROM kategori WHERE id = ?', [Number(r.lastInsertRowid)]));
  } catch {
    res.status(409).json({ error: 'Kategori dengan nama & jenis itu sudah ada' });
  }
}));

app.delete('/api/kategori/:id', auth, bungkus(async (req, res) => {
  await q('DELETE FROM kategori WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

/* ---------- TRANSAKSI ---------- */
app.get('/api/transaksi', auth, bungkus(async (req, res) => {
  const { dari, sampai, jenis, kategori_id, cari, limit } = req.query;
  let sql = `SELECT t.*, k.nama AS kategori_nama, k.ikon AS kategori_ikon, k.warna AS kategori_warna
             FROM transaksi t LEFT JOIN kategori k ON k.id = t.kategori_id
             WHERE t.user_id = ?`;
  const p = [req.user.id];
  if (dari) { sql += ' AND t.tanggal >= ?'; p.push(dari); }
  if (sampai) { sql += ' AND t.tanggal <= ?'; p.push(sampai); }
  if (jenis) { sql += ' AND t.jenis = ?'; p.push(jenis); }
  if (kategori_id) { sql += ' AND t.kategori_id = ?'; p.push(kategori_id); }
  if (cari) { sql += ' AND t.catatan LIKE ?'; p.push('%' + cari + '%'); }
  sql += ' ORDER BY t.tanggal DESC, t.id DESC';
  if (limit) { sql += ' LIMIT ?'; p.push(Number(limit)); }
  res.json(await semua(sql, p));
}));

app.post('/api/transaksi', auth, bungkus(async (req, res) => {
  const { jenis, jumlah, tanggal, kategori_id, catatan } = req.body || {};
  if (!['pemasukan', 'pengeluaran'].includes(jenis))
    return res.status(400).json({ error: 'Jenis transaksi tidak valid' });
  if (!(rupiah(jumlah) > 0)) return res.status(400).json({ error: 'Jumlah harus lebih dari 0' });
  if (!tanggal) return res.status(400).json({ error: 'Tanggal wajib diisi' });

  const r = await q(
    'INSERT INTO transaksi (user_id, kategori_id, jenis, jumlah, tanggal, catatan) VALUES (?,?,?,?,?,?)',
    [req.user.id, kategori_id || null, jenis, rupiah(jumlah), tanggal, String(catatan || '').trim()]);
  res.json(await satu('SELECT * FROM transaksi WHERE id = ?', [Number(r.lastInsertRowid)]));
}));

app.put('/api/transaksi/:id', auth, bungkus(async (req, res) => {
  const { jenis, jumlah, tanggal, kategori_id, catatan } = req.body || {};
  const ada = await satu('SELECT id FROM transaksi WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]);
  if (!ada) return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
  if (!(rupiah(jumlah) > 0)) return res.status(400).json({ error: 'Jumlah harus lebih dari 0' });

  await q('UPDATE transaksi SET jenis=?, jumlah=?, tanggal=?, kategori_id=?, catatan=? WHERE id=? AND user_id=?',
    [jenis, rupiah(jumlah), tanggal, kategori_id || null, String(catatan || '').trim(),
     req.params.id, req.user.id]);
  res.json({ ok: true });
}));

app.delete('/api/transaksi/:id', auth, bungkus(async (req, res) => {
  await q('DELETE FROM transaksi WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

/* ---------- RINGKASAN ---------- */
app.get('/api/ringkasan', auth, bungkus(async (req, res) => {
  const { dari, sampai } = req.query;
  const uid = req.user.id;

  const total = await semua(
    `SELECT jenis, COALESCE(SUM(jumlah),0) AS total FROM transaksi
     WHERE user_id = ? AND tanggal BETWEEN ? AND ? GROUP BY jenis`, [uid, dari, sampai]);
  const pemasukan = Number(total.find((t) => t.jenis === 'pemasukan')?.total || 0);
  const pengeluaran = Number(total.find((t) => t.jenis === 'pengeluaran')?.total || 0);

  const saldoRow = await satu(
    `SELECT COALESCE(SUM(CASE WHEN jenis='pemasukan' THEN jumlah ELSE -jumlah END),0) AS saldo
     FROM transaksi WHERE user_id = ?`, [uid]);

  const perKategori = await semua(
    `SELECT COALESCE(k.nama,'Tanpa kategori') AS nama, COALESCE(k.ikon,'❓') AS ikon,
            COALESCE(k.warna,'#94a3b8') AS warna, SUM(t.jumlah) AS total, COUNT(*) AS n
     FROM transaksi t LEFT JOIN kategori k ON k.id = t.kategori_id
     WHERE t.user_id = ? AND t.jenis='pengeluaran' AND t.tanggal BETWEEN ? AND ?
     GROUP BY t.kategori_id ORDER BY total DESC`, [uid, dari, sampai]);

  const perBulan = await semua(
    `SELECT substr(tanggal,1,7) AS bulan,
            COALESCE(SUM(CASE WHEN jenis='pemasukan' THEN jumlah END),0) AS pemasukan,
            COALESCE(SUM(CASE WHEN jenis='pengeluaran' THEN jumlah END),0) AS pengeluaran
     FROM transaksi WHERE user_id = ?
     GROUP BY bulan ORDER BY bulan DESC LIMIT 6`, [uid]);

  const jml = await satu(
    'SELECT COUNT(*) AS n FROM transaksi WHERE user_id = ? AND tanggal BETWEEN ? AND ?',
    [uid, dari, sampai]);

  res.json({
    pemasukan,
    pengeluaran,
    selisih: pemasukan - pengeluaran,
    saldo: Number(saldoRow.saldo),
    perKategori,
    perBulan: perBulan.reverse(),
    jumlahTransaksi: Number(jml.n),
  });
}));

/* ---------- ANGGARAN ---------- */
app.get('/api/anggaran', auth, bungkus(async (req, res) => {
  const { dari, sampai } = req.query;
  res.json(await semua(
    `SELECT a.id, a.kategori_id, a.jumlah AS batas, k.nama, k.ikon, k.warna,
            COALESCE((SELECT SUM(t.jumlah) FROM transaksi t
                      WHERE t.kategori_id = a.kategori_id AND t.user_id = a.user_id
                        AND t.jenis='pengeluaran' AND t.tanggal BETWEEN ? AND ?),0) AS terpakai
     FROM anggaran a JOIN kategori k ON k.id = a.kategori_id
     WHERE a.user_id = ? ORDER BY k.nama`, [dari, sampai, req.user.id]));
}));

app.post('/api/anggaran', auth, bungkus(async (req, res) => {
  const { kategori_id, jumlah } = req.body || {};
  if (!kategori_id || !(rupiah(jumlah) > 0))
    return res.status(400).json({ error: 'Kategori dan jumlah anggaran wajib diisi' });
  await q(`INSERT INTO anggaran (user_id, kategori_id, jumlah) VALUES (?,?,?)
           ON CONFLICT(user_id, kategori_id) DO UPDATE SET jumlah = excluded.jumlah`,
    [req.user.id, kategori_id, rupiah(jumlah)]);
  res.json({ ok: true });
}));

app.delete('/api/anggaran/:id', auth, bungkus(async (req, res) => {
  await q('DELETE FROM anggaran WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

/* ---------- EKSPOR CSV ---------- */
app.get('/api/ekspor', auth, bungkus(async (req, res) => {
  const rows = await semua(
    `SELECT t.tanggal, t.jenis, COALESCE(k.nama,'') AS kategori, t.jumlah, t.catatan
     FROM transaksi t LEFT JOIN kategori k ON k.id = t.kategori_id
     WHERE t.user_id = ? ORDER BY t.tanggal DESC`, [req.user.id]);
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = ['Tanggal,Jenis,Kategori,Jumlah,Catatan',
    ...rows.map((r) => [r.tanggal, r.jenis, r.kategori, r.jumlah, r.catatan].map(esc).join(','))
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="transaksi-duitku.csv"');
  res.send('\uFEFF' + csv);
}));

/* cek kesehatan — dipakai penjaga anti-tidur */
app.get('/api/sehat', (req, res) => res.json({ ok: true, waktu: new Date().toISOString() }));

/**
 * Penangkap terakhir: kirim index.html supaya navigasi SPA bekerja.
 * PENTING: tidak boleh mengirim berkas lain — daftar putih di atas
 * memastikan server.js, db.js, dan *.db tidak pernah bisa diunduh.
 */
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint tidak ditemukan' });
  res.status(200).sendFile(path.join(DIR_PUBLIK, 'index.html'));
});

siapkanDb()
  .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`DuitKu jalan di http://0.0.0.0:${PORT}`)))
  .catch((e) => { console.error('Gagal menyiapkan database:', e); process.exit(1); });
