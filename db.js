/**
 * Lapisan database DuitKu.
 * - Tanpa env  -> SQLite file lokal (duitku.db)
 * - Dengan TURSO_URL + TURSO_TOKEN -> Turso (SQLite di cloud, gratis)
 * Keduanya memakai @libsql/client sehingga API-nya identik.
 */
const { createClient } = require('@libsql/client');
const path = require('path');

const pakaiTurso = Boolean(process.env.TURSO_URL);

const db = createClient(
  pakaiTurso
    ? { url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN }
    : { url: 'file:' + path.join(__dirname, 'duitku.db') }
);

console.log(pakaiTurso ? '🌐 Database: Turso (cloud)' : '💾 Database: SQLite lokal (duitku.db)');

/* ---------- helper ringkas ---------- */
const q = (sql, args = []) => db.execute({ sql, args });
const semua = async (sql, args = []) => (await q(sql, args)).rows;
const satu = async (sql, args = []) => (await q(sql, args)).rows[0] || null;

const SKEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    nama TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS kategori (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nama TEXT NOT NULL,
    jenis TEXT NOT NULL CHECK (jenis IN ('pemasukan','pengeluaran')),
    ikon TEXT NOT NULL DEFAULT '',
    warna TEXT NOT NULL DEFAULT '#64748b',
    UNIQUE (user_id, nama, jenis)
  )`,
  `CREATE TABLE IF NOT EXISTS transaksi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kategori_id INTEGER REFERENCES kategori(id) ON DELETE SET NULL,
    jenis TEXT NOT NULL CHECK (jenis IN ('pemasukan','pengeluaran')),
    jumlah REAL NOT NULL CHECK (jumlah > 0),
    tanggal TEXT NOT NULL,
    catatan TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_trx_user_tgl ON transaksi(user_id, tanggal)`,
  `CREATE TABLE IF NOT EXISTS anggaran (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kategori_id INTEGER NOT NULL REFERENCES kategori(id) ON DELETE CASCADE,
    jumlah REAL NOT NULL CHECK (jumlah > 0),
    UNIQUE (user_id, kategori_id)
  )`,
];

const KATEGORI_DEFAULT = [
  ['Gaji', 'pemasukan', '💼', '#10b981'],
  ['Bonus', 'pemasukan', '🎁', '#14b8a6'],
  ['Usaha', 'pemasukan', '🏪', '#06b6d4'],
  ['Investasi', 'pemasukan', '📈', '#22c55e'],
  ['Lainnya', 'pemasukan', '➕', '#84cc16'],
  ['Makan & Minum', 'pengeluaran', '🍜', '#f97316'],
  ['Transportasi', 'pengeluaran', '🛵', '#3b82f6'],
  ['Belanja', 'pengeluaran', '🛍️', '#ec4899'],
  ['Tagihan', 'pengeluaran', '🧾', '#ef4444'],
  ['Kesehatan', 'pengeluaran', '🏥', '#06b6d4'],
  ['Hiburan', 'pengeluaran', '🎬', '#a855f7'],
  ['Pendidikan', 'pengeluaran', '📚', '#6366f1'],
  ['Lainnya', 'pengeluaran', '📦', '#64748b'],
];

async function siapkanDb() {
  for (const sql of SKEMA) await db.execute(sql);
}

async function seedKategori(userId) {
  await db.batch(
    KATEGORI_DEFAULT.map((k) => ({
      sql: 'INSERT OR IGNORE INTO kategori (user_id, nama, jenis, ikon, warna) VALUES (?,?,?,?,?)',
      args: [userId, k[0], k[1], k[2], k[3]],
    })),
    'write'
  );
}

module.exports = { db, q, semua, satu, siapkanDb, seedKategori, KATEGORI_DEFAULT, pakaiTurso };
