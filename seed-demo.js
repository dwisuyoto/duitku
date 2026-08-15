/* Isi akun "demo" dengan data contoh 5 bulan terakhir. Jalankan: npm run seed */
const bcrypt = require('bcryptjs');
const { db, q, semua, satu, siapkanDb, seedKategori } = require('./db');

const iso = (d) => d.toISOString().slice(0, 10);
const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) / 500) * 500;
const pilih = (a) => a[Math.floor(Math.random() * a.length)];

/* [kategori, min, max, catatan, bobot] */
const POLA = [
  ['Makan & Minum', 15000, 60000, ['Makan siang warteg','Kopi susu','Nasi padang','Sarapan bubur','Gofood malam','Bakso','Ayam geprek','Mie ayam','Es teh & gorengan'], 45],
  ['Transportasi', 10000, 40000, ['Bensin motor','Ojol ke kantor','Parkir','Grab ke stasiun','Isi e-money'], 22],
  ['Belanja', 35000, 250000, ['Belanja bulanan','Sabun & shampoo','Kaos baru','Galon & gas','Peralatan dapur'], 12],
  ['Hiburan', 25000, 150000, ['Langganan streaming','Nonton bioskop','Nongkrong','Game top up'], 9],
  ['Kesehatan', 30000, 200000, ['Vitamin','Periksa dokter','Obat batuk','Masker'], 5],
  ['Pendidikan', 45000, 200000, ['Beli buku','Kursus online','Alat tulis'], 4],
  ['Tagihan', 40000, 150000, ['Air PDAM','Iuran lingkungan','Servis motor'], 3],
];
const TOTAL_BOBOT = POLA.reduce((a, p) => a + p[4], 0);
function pilihPola() {
  let r = Math.random() * TOTAL_BOBOT;
  for (const p of POLA) { r -= p[4]; if (r <= 0) return p; }
  return POLA[0];
}

(async () => {
  await siapkanDb();

  let u = await satu('SELECT * FROM users WHERE username = ?', ['demo']);
  if (!u) {
    const r = await q('INSERT INTO users (username, nama, password_hash) VALUES (?,?,?)',
      ['demo', 'Budi Santoso', bcrypt.hashSync('rahasia123', 10)]);
    await seedKategori(Number(r.lastInsertRowid));
    u = await satu('SELECT * FROM users WHERE id = ?', [Number(r.lastInsertRowid)]);
  }
  const uid = u.id;

  await q('DELETE FROM transaksi WHERE user_id = ?', [uid]);
  await q('DELETE FROM anggaran WHERE user_id = ?', [uid]);

  const kat = {};
  for (const k of await semua('SELECT * FROM kategori WHERE user_id = ?', [uid]))
    kat[k.jenis + '|' + k.nama] = k.id;

  const HARI_INI = new Date();
  const perintah = [];
  const tambah = (kategori_id, jenis, jumlah, tanggal, catatan) => perintah.push({
    sql: 'INSERT INTO transaksi (user_id, kategori_id, jenis, jumlah, tanggal, catatan) VALUES (?,?,?,?,?,?)',
    args: [uid, kategori_id, jenis, jumlah, tanggal, catatan],
  });

  for (let mundur = 4; mundur >= 0; mundur--) {
    const base = new Date(HARI_INI.getFullYear(), HARI_INI.getMonth() - mundur, 1);
    const y = base.getFullYear(), m = base.getMonth();
    const totalHari = mundur === 0 ? HARI_INI.getDate() : new Date(y, m + 1, 0).getDate();

    tambah(kat['pemasukan|Gaji'], 'pemasukan', 7500000, iso(new Date(y, m, 1)), 'Gaji bulan ' + (m + 1));
    if (Math.random() > 0.5)
      tambah(kat['pemasukan|Usaha'], 'pemasukan', rnd(400000, 1800000),
        iso(new Date(y, m, Math.min(12, totalHari))), 'Hasil jualan online');
    if (mundur === 2)
      tambah(kat['pemasukan|Bonus'], 'pemasukan', 3000000, iso(new Date(y, m, 20)), 'Bonus kinerja');

    for (const t of [['Listrik', 285000, 5], ['Internet', 350000, 8], ['Pulsa & kuota', 100000, 10]])
      if (t[2] <= totalHari)
        tambah(kat['pengeluaran|Tagihan'], 'pengeluaran', t[1], iso(new Date(y, m, t[2])), t[0]);

    for (let d = 1; d <= totalHari; d++) {
      const r = Math.random();
      const n = r < 0.1 ? 1 : r < 0.55 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const p = pilihPola();
        tambah(kat['pengeluaran|' + p[0]], 'pengeluaran', rnd(p[1], p[2]), iso(new Date(y, m, d)), pilih(p[3]));
      }
    }
  }

  for (const [nama, batas] of [['Makan & Minum', 1500000], ['Transportasi', 600000],
                               ['Belanja', 1200000], ['Hiburan', 400000], ['Tagihan', 900000]]) {
    perintah.push({
      sql: `INSERT INTO anggaran (user_id, kategori_id, jumlah) VALUES (?,?,?)
            ON CONFLICT(user_id, kategori_id) DO UPDATE SET jumlah = excluded.jumlah`,
      args: [uid, kat['pengeluaran|' + nama], batas],
    });
  }

  // kirim bertahap agar aman untuk Turso
  for (let i = 0; i < perintah.length; i += 50)
    await db.batch(perintah.slice(i, i + 50), 'write');

  const n = await satu('SELECT COUNT(*) c FROM transaksi WHERE user_id=?', [uid]);
  const s = await satu(
    `SELECT COALESCE(SUM(CASE WHEN jenis='pemasukan' THEN jumlah ELSE -jumlah END),0) s
     FROM transaksi WHERE user_id=?`, [uid]);
  console.log(`✅ Data demo siap: ${n.c} transaksi, saldo Rp ${Math.round(s.s).toLocaleString('id-ID')}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
