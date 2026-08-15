/* ================= DuitKu — frontend ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const State = { user: null, kategori: [], bulan: null };

/* ---------- util ---------- */
const rp = (n) =>
  'Rp ' + Math.round(Math.abs(n)).toLocaleString('id-ID') ;
const rpSigned = (n) => (n < 0 ? '-' : '') + rp(n);
const angka = (s) => Number(String(s).replace(/[^\d]/g, '')) || 0;

const NAMA_BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

function tglIndo(iso) {
  const [y, m, d] = iso.split('-');
  return `${+d} ${NAMA_BULAN[+m - 1]} ${y}`;
}
function labelHari(iso) {
  const hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const d = new Date(iso + 'T00:00:00');
  const hariIni = new Date().toISOString().slice(0, 10);
  if (iso === hariIni) return 'Hari ini';
  return `${hari[d.getDay()]}, ${tglIndo(iso)}`;
}
function rentangBulan(ym) {
  const [y, m] = ym.split('-').map(Number);
  const akhir = new Date(y, m, 0).getDate();
  return { dari: `${ym}-01`, sampai: `${ym}-${String(akhir).padStart(2, '0')}` };
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  $('#toast-wrap').append(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(40px)'; }, 2600);
  setTimeout(() => t.remove(), 3000);
}

async function api(url, opt = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...opt,
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

/* format input rupiah live */
function pasangFormatRupiah(el) {
  el.addEventListener('input', () => {
    const v = angka(el.value);
    el.value = v ? v.toLocaleString('id-ID') : '';
  });
}

/* ================= AUTH ================= */
$$('[data-auth-tab]').forEach((b) =>
  b.addEventListener('click', () => {
    $$('[data-auth-tab]').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    const t = b.dataset.authTab;
    $('#form-masuk').classList.toggle('hidden', t !== 'masuk');
    $('#form-daftar').classList.toggle('hidden', t !== 'daftar');
    $('#auth-error').classList.add('hidden');
  })
);

function authError(msg) {
  const el = $('#auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

$('#form-masuk').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    const { user } = await api('/api/masuk', { method: 'POST', body: f });
    masukApp(user);
  } catch (err) { authError(err.message); }
});

$('#form-daftar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    const { user } = await api('/api/daftar', { method: 'POST', body: f });
    masukApp(user);
    toast('Akun berhasil dibuat. Selamat datang! 🎉');
  } catch (err) { authError(err.message); }
});

$('#btn-keluar').addEventListener('click', async () => {
  await api('/api/keluar', { method: 'POST' });
  location.reload();
});

async function masukApp(user) {
  State.user = user;
  $('#auth-page').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#user-nama').textContent = user.nama;
  $('#user-username').textContent = '@' + user.username;
  $('#avatar').textContent = user.nama.charAt(0).toUpperCase();
  State.bulan = new Date().toISOString().slice(0, 7);
  $('#filter-bulan').value = State.bulan;
  await muatKategori();
  await muatSemua();
}

/* ================= NAVIGASI ================= */
const JUDUL = {
  dasbor: ['Dasbor', 'Ringkasan keuanganmu'],
  transaksi: ['Transaksi', 'Riwayat semua pemasukan & pengeluaran'],
  anggaran: ['Anggaran', 'Pantau batas belanja per kategori'],
  kategori: ['Kategori', 'Atur kategori transaksimu'],
};

function pindah(page) {
  $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.page === page));
  $$('.page').forEach((p) => p.classList.toggle('hidden', p.id !== 'page-' + page));
  $('#page-title').textContent = JUDUL[page][0];
  $('#page-sub').textContent = JUDUL[page][1];
  $('#sidebar').classList.remove('open');
}
$$('.nav-item').forEach((n) => n.addEventListener('click', () => pindah(n.dataset.page)));
$$('[data-goto]').forEach((b) => b.addEventListener('click', () => pindah(b.dataset.goto)));
$('#btn-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

$('#filter-bulan').addEventListener('change', (e) => {
  State.bulan = e.target.value || new Date().toISOString().slice(0, 7);
  muatSemua();
});

/* ================= KATEGORI ================= */
async function muatKategori() {
  State.kategori = await api('/api/kategori');
  isiSelectKategori();
  renderKategori();
}

function isiSelectKategori() {
  const jenis = $('input[name=jenis]:checked', $('#form-trx'))?.value || 'pengeluaran';
  const sel = $('#sel-kategori');
  sel.innerHTML = State.kategori
    .filter((k) => k.jenis === jenis)
    .map((k) => `<option value="${k.id}">${k.ikon} ${esc(k.nama)}</option>`)
    .join('');

  $('#f-kategori').innerHTML =
    '<option value="">Semua kategori</option>' +
    State.kategori.map((k) => `<option value="${k.id}">${k.ikon} ${esc(k.nama)}</option>`).join('');

  $('#sel-anggaran').innerHTML = State.kategori
    .filter((k) => k.jenis === 'pengeluaran')
    .map((k) => `<option value="${k.id}">${k.ikon} ${esc(k.nama)}</option>`)
    .join('');
}

function renderKategori() {
  const box = $('#list-kategori');
  const grup = { pengeluaran: 'Pengeluaran', pemasukan: 'Pemasukan' };
  box.innerHTML = Object.entries(grup)
    .map(([j, label]) => {
      const items = State.kategori.filter((k) => k.jenis === j);
      if (!items.length) return '';
      return `<div style="margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;
          letter-spacing:.5px;margin-bottom:8px">${label}</div>
        ${items.map((k) => `
          <div class="kat-row">
            <div class="kat-ic" style="background:${k.warna}22;color:${k.warna}">${k.ikon}</div>
            <div class="kat-info"><b style="font-size:14px">${esc(k.nama)}</b></div>
            <button class="icon-btn" data-hapus-kat="${k.id}" title="Hapus">🗑️</button>
          </div>`).join('')}
      </div>`;
    }).join('');

  $$('[data-hapus-kat]', box).forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('Hapus kategori ini? Transaksi lamanya tetap ada tapi jadi tanpa kategori.')) return;
      await api('/api/kategori/' + b.dataset.hapusKat, { method: 'DELETE' });
      toast('Kategori dihapus');
      await muatKategori();
      muatSemua();
    })
  );
}

$('#form-kategori').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await api('/api/kategori', { method: 'POST', body: f });
    toast('Kategori ditambahkan ✅');
    e.target.reset();
    $('[name=ikon]', e.target).value = '🏷️';
    await muatKategori();
  } catch (err) { toast(err.message, true); }
});

/* ================= MODAL TRANSAKSI ================= */
const modalTrx = $('#modal-trx');
const formTrx = $('#form-trx');
pasangFormatRupiah($('#in-jumlah'));
pasangFormatRupiah($('#in-anggaran'));

$$('input[name=jenis]', formTrx).forEach((r) =>
  r.addEventListener('change', isiSelectKategori)
);

function bukaModalTrx(trx = null) {
  formTrx.reset();
  if (trx) {
    $('#modal-trx-judul').textContent = 'Edit Transaksi';
    $('[name=id]', formTrx).value = trx.id;
    $(`input[name=jenis][value="${trx.jenis}"]`, formTrx).checked = true;
    isiSelectKategori();
    $('#in-jumlah').value = Number(trx.jumlah).toLocaleString('id-ID');
    $('[name=tanggal]', formTrx).value = trx.tanggal;
    if (trx.kategori_id) $('#sel-kategori').value = trx.kategori_id;
    $('[name=catatan]', formTrx).value = trx.catatan || '';
  } else {
    $('#modal-trx-judul').textContent = 'Tambah Transaksi';
    $('[name=id]', formTrx).value = '';
    isiSelectKategori();
    $('[name=tanggal]', formTrx).value = new Date().toISOString().slice(0, 10);
  }
  modalTrx.classList.remove('hidden');
  setTimeout(() => $('#in-jumlah').focus(), 60);
}

$('#btn-tambah').addEventListener('click', () => bukaModalTrx());
$$('[data-close]').forEach((b) =>
  b.addEventListener('click', () => b.closest('.modal-backdrop').classList.add('hidden'))
);
$$('.modal-backdrop').forEach((m) =>
  m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); })
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $$('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
});

formTrx.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(formTrx));
  const body = {
    jenis: f.jenis,
    jumlah: angka(f.jumlah),
    tanggal: f.tanggal,
    kategori_id: f.kategori_id || null,
    catatan: f.catatan,
  };
  try {
    if (f.id) await api('/api/transaksi/' + f.id, { method: 'PUT', body });
    else await api('/api/transaksi', { method: 'POST', body });
    modalTrx.classList.add('hidden');
    toast(f.id ? 'Transaksi diperbarui ✅' : 'Transaksi tersimpan ✅');
    muatSemua();
  } catch (err) { toast(err.message, true); }
});

/* ================= ANGGARAN ================= */
$('#btn-tambah-anggaran').addEventListener('click', () => {
  $('#form-anggaran').reset();
  $('#modal-anggaran').classList.remove('hidden');
});

$('#form-anggaran').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await api('/api/anggaran', { method: 'POST', body: { kategori_id: f.kategori_id, jumlah: angka(f.jumlah) } });
    $('#modal-anggaran').classList.add('hidden');
    toast('Anggaran disimpan 🎯');
    muatAnggaran();
  } catch (err) { toast(err.message, true); }
});

async function muatAnggaran() {
  const { dari, sampai } = rentangBulan(State.bulan);
  const rows = await api(`/api/anggaran?dari=${dari}&sampai=${sampai}`);
  const box = $('#list-anggaran');
  if (!rows.length) {
    box.innerHTML = `<div class="empty"><span class="em">🎯</span>
      <p>Belum ada anggaran. Set batas belanja bulanan agar pengeluaran lebih terkendali.</p></div>`;
    return;
  }
  box.innerHTML = rows.map((a) => {
    const pct = Math.min(100, (a.terpakai / a.batas) * 100);
    const lebih = a.terpakai > a.batas;
    const warna = lebih ? 'var(--bad)' : pct > 80 ? 'var(--warn)' : a.warna;
    const sisa = a.batas - a.terpakai;
    return `<div class="kat-row">
      <div class="kat-ic" style="background:${a.warna}22;color:${a.warna}">${a.ikon}</div>
      <div class="kat-info">
        <div class="kat-top">
          <b>${esc(a.nama)}</b>
          <span>${rp(a.terpakai)} / ${rp(a.batas)}</span>
        </div>
        <div class="progress"><i style="width:${pct}%;background:${warna}"></i></div>
        <div style="font-size:11.5px;color:${lebih ? 'var(--bad)' : 'var(--muted)'};margin-top:5px">
          ${lebih ? `⚠️ Melebihi anggaran ${rp(-sisa)}` : `Sisa ${rp(sisa)} · ${Math.round(pct)}% terpakai`}
        </div>
      </div>
      <button class="icon-btn" data-hapus-ang="${a.id}" title="Hapus">🗑️</button>
    </div>`;
  }).join('');

  $$('[data-hapus-ang]', box).forEach((b) =>
    b.addEventListener('click', async () => {
      await api('/api/anggaran/' + b.dataset.hapusAng, { method: 'DELETE' });
      toast('Anggaran dihapus');
      muatAnggaran();
    })
  );
}

/* ================= RENDER TRANSAKSI ================= */
function barisTrx(t, tampilTanggal = false) {
  const ikon = t.kategori_ikon || '❓';
  const warna = t.kategori_warna || '#94a3b8';
  const nama = t.catatan || t.kategori_nama || 'Tanpa kategori';
  const kat = t.kategori_nama || 'Tanpa kategori';
  const sub = tampilTanggal ? `${kat} · ${tglIndo(t.tanggal)}`
            : t.catatan ? kat : tglIndo(t.tanggal);
  return `<div class="trx" data-id="${t.id}">
    <div class="trx-ic" style="background:${warna}22;color:${warna}">${ikon}</div>
    <div class="trx-info"><b>${esc(nama)}</b><small>${esc(sub)}</small></div>
    <div class="trx-amt ${t.jenis === 'pemasukan' ? 'in' : 'out'}">
      ${t.jenis === 'pemasukan' ? '+' : '−'} ${rp(t.jumlah)}
    </div>
    <div class="trx-act">
      <button class="icon-btn" data-edit="${t.id}" title="Edit">✏️</button>
      <button class="icon-btn" data-hapus="${t.id}" title="Hapus">🗑️</button>
    </div>
  </div>`;
}

function pasangAksiTrx(box, daftar) {
  $$('[data-edit]', box).forEach((b) =>
    b.addEventListener('click', () => bukaModalTrx(daftar.find((x) => x.id == b.dataset.edit)))
  );
  $$('[data-hapus]', box).forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('Hapus transaksi ini?')) return;
      await api('/api/transaksi/' + b.dataset.hapus, { method: 'DELETE' });
      toast('Transaksi dihapus');
      muatSemua();
    })
  );
}

async function muatTransaksi() {
  const q = new URLSearchParams();
  if ($('#f-jenis').value) q.set('jenis', $('#f-jenis').value);
  if ($('#f-kategori').value) q.set('kategori_id', $('#f-kategori').value);
  if ($('#f-cari').value) q.set('cari', $('#f-cari').value);
  const data = await api('/api/transaksi?' + q);
  const box = $('#list-transaksi');
  if (!data.length) {
    box.innerHTML = `<div class="empty"><span class="em">🧾</span>
      <p>Belum ada transaksi yang cocok. Klik <b>+ Transaksi</b> untuk mulai mencatat.</p></div>`;
    return;
  }
  let html = '', tglTerakhir = '';
  for (const t of data) {
    if (t.tanggal !== tglTerakhir) {
      html += `<div class="date-sep">${labelHari(t.tanggal)}</div>`;
      tglTerakhir = t.tanggal;
    }
    html += barisTrx(t);
  }
  box.innerHTML = html;
  pasangAksiTrx(box, data);
}
['#f-jenis', '#f-kategori'].forEach((s) => $(s).addEventListener('change', muatTransaksi));
let timerCari;
$('#f-cari').addEventListener('input', () => {
  clearTimeout(timerCari);
  timerCari = setTimeout(muatTransaksi, 300);
});

/* ================= DASBOR ================= */
async function muatDasbor() {
  const { dari, sampai } = rentangBulan(State.bulan);
  const r = await api(`/api/ringkasan?dari=${dari}&sampai=${sampai}`);

  $('#s-pemasukan').textContent = rp(r.pemasukan);
  $('#s-pengeluaran').textContent = rp(r.pengeluaran);
  $('#s-selisih').textContent = rpSigned(r.selisih);
  $('#s-selisih').style.color = r.selisih >= 0 ? '#34d399' : '#fb7185';
  $('#s-saldo').textContent = rpSigned(r.saldo);
  $('#s-saldo').style.color = r.saldo >= 0 ? 'var(--txt)' : '#fb7185';

  /* --- grafik bulanan --- */
  const cb = $('#chart-bulan');
  if (!r.perBulan.length) {
    cb.innerHTML = `<div class="empty"><span class="em">📊</span><p>Belum ada data untuk digrafikkan.</p></div>`;
  } else {
    const max = Math.max(...r.perBulan.flatMap((b) => [b.pemasukan, b.pengeluaran]), 1);
    cb.innerHTML = r.perBulan.map((b) => {
      const [y, m] = b.bulan.split('-');
      return `<div class="bar-group">
        <div class="bars">
          <div class="bar in" style="height:${(b.pemasukan / max) * 100}%" data-v="Masuk ${rp(b.pemasukan)}"></div>
          <div class="bar out" style="height:${(b.pengeluaran / max) * 100}%" data-v="Keluar ${rp(b.pengeluaran)}"></div>
        </div>
        <div class="bar-lbl">${NAMA_BULAN[+m - 1]} ${y.slice(2)}</div>
      </div>`;
    }).join('');
  }

  /* --- pengeluaran per kategori --- */
  const ck = $('#chart-kategori');
  if (!r.perKategori.length) {
    ck.innerHTML = `<div class="empty"><span class="em">🍩</span><p>Belum ada pengeluaran bulan ini.</p></div>`;
  } else {
    const total = r.perKategori.reduce((a, k) => a + k.total, 0);
    ck.innerHTML = r.perKategori.slice(0, 7).map((k) => {
      const pct = (k.total / total) * 100;
      return `<div class="kat-row">
        <div class="kat-ic" style="background:${k.warna}22;color:${k.warna}">${k.ikon}</div>
        <div class="kat-info">
          <div class="kat-top"><b>${esc(k.nama)}</b><span>${rp(k.total)} · ${pct.toFixed(0)}%</span></div>
          <div class="progress"><i style="width:${pct}%;background:${k.warna}"></i></div>
        </div>
      </div>`;
    }).join('');
  }

  /* --- transaksi terakhir --- */
  const terakhir = await api('/api/transaksi?limit=6');
  const box = $('#list-terakhir');
  if (!terakhir.length) {
    box.innerHTML = `<div class="empty"><span class="em">✨</span>
      <p>Mulai catat transaksi pertamamu — klik tombol <b>+ Transaksi</b>.</p></div>`;
  } else {
    box.innerHTML = terakhir.map((t) => barisTrx(t, true)).join('');
    pasangAksiTrx(box, terakhir);
  }
}

async function muatSemua() {
  try {
    await Promise.all([muatDasbor(), muatTransaksi(), muatAnggaran()]);
  } catch (e) { toast(e.message, true); }
}

/* ================= START ================= */
(async () => {
  try {
    const { user } = await api('/api/saya');
    await masukApp(user);
  } catch {
    $('#auth-page').classList.remove('hidden');
  }
})();
