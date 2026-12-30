// FUEL-ACC-001: Opname Solar, Tutup Bulan Solar, status jurnal, batal verifikasi, ongkos angkut, PT pemilik solar.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const V = 'src/views/fuel-management';
const cache = {};
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(read(rel), { filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' } });
  const mod = { exports: {} };
  const dir = path.dirname(rel);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const base = path.normalize(path.join(dir, spec));
    const file = fs.existsSync(path.join(root, `${base}.js`)) ? `${base}.js` : path.join(base, 'index.js');
    if (!cache[file]) throw new Error(`belum dimuat: ${file}`);
    return cache[file];
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  cache[rel] = mod.exports;
  return mod.exports;
}
async function load(rel) {
  for (const f of ['master/utils.js', 'purchase-orders/utils.js', 'accounting-status.js']) await loadFile(`${V}/${f}`);
  return loadFile(`${V}/${rel}`);
}

// ---------- status jurnal ----------
test('status jurnal: null = tidak dijurnal; hanya GAGAL yang merah; kode asing tetap tampil', async () => {
  const { accountingStatus, validateActionReason } = await load('accounting-status.js');
  assert.equal(accountingStatus(null), null);
  assert.equal(accountingStatus({}), null);
  assert.deepEqual(accountingStatus({ kode: 'TERJURNAL', journal_no: 'JV-1', pesan: null }), { label: 'Sudah dijurnal', color: 'success', kode: 'TERJURNAL', journalNo: 'JV-1', message: '' });
  assert.equal(accountingStatus({ kode: 'GAGAL', pesan: 'Periode ditutup' }).message, 'Periode ditutup');
  assert.deepEqual(['TERJURNAL', 'TERKIRIM', 'DIBALIK', 'DIBUKA', 'MENUNGGU', 'GAGAL'].filter((k) => accountingStatus({ kode: k }).color === 'error'), ['GAGAL']);
  assert.equal(accountingStatus({ kode: 'BARU' }).label, 'BARU');
  assert.match(validateActionReason('  pendek  '), /minimal 10/);
  assert.equal(validateActionReason('salah input liter'), '');
  assert.match(validateActionReason('x'.repeat(256)), /maksimal 255/);
});

// ---------- opname ----------
const tank = (over = {}) => ({ tank_id: 1, kode: 'T01', nama: 'Tangki 1', kapasitas_liter: '16000.00', liter_buku: '5000.00', liter_sonding: '4990.00', selisih: '-10.00', toleransi_liter: '50.00', opname: null, ...over });

test('opname: isian awal memakai sonding; tangki yang sudah diopname tidak dicentang', async () => {
  const u = await load('opnames/utils.js');
  const form = u.initialForm([tank(), tank({ tank_id: 2, liter_sonding: null }), tank({ tank_id: 3, opname: { id: 9, status: 'MENUNGGU' } })]);
  assert.deepEqual(form[1], { pilih: true, liter: '4990,00', alasan: '' });
  assert.deepEqual(form[2], { pilih: true, liter: '', alasan: '' });
  assert.equal(form[3].pilih, false);
});

test('opname: alasan wajib bila tanpa sonding, beda dari sonding, atau di luar toleransi', async () => {
  const u = await load('opnames/utils.js');
  assert.deepEqual(u.rowState(tank(), { liter: '4990' }), { fisik: 4990, selisih: -10, over: false, needsReason: false });
  assert.equal(u.rowState(tank(), { liter: '4991' }).needsReason, true); // beda dari sonding
  assert.equal(u.rowState(tank({ liter_sonding: null }), { liter: '5000' }).needsReason, true); // tanpa sonding
  const jauh = u.rowState(tank({ liter_sonding: '4900.00' }), { liter: '4900' });
  assert.deepEqual([jauh.over, jauh.needsReason, jauh.selisih], [true, true, -100]);
  assert.equal(u.rowState(tank(), { liter: '' }).fisik, null);
});

test('opname: validasi kapasitas, kosong, alasan; payload hanya tangki yang dicentang', async () => {
  const u = await load('opnames/utils.js');
  const tanks = [tank(), tank({ tank_id: 2 }), tank({ tank_id: 3, opname: { id: 1 } })];
  const ok = u.validateOpnameForm(tanks, { 1: { pilih: true, liter: '4990', alasan: '' }, 2: { pilih: false, liter: '1' }, 3: { pilih: true, liter: '1' } });
  assert.deepEqual(ok, { errors: {}, items: [{ tank_id: 1, liter_fisik: 4990, alasan: '' }], empty: false });
  assert.equal(u.validateOpnameForm([tank()], { 1: { pilih: true, liter: '' } }).errors[1].liter, 'Isi liter hasil ukur');
  assert.match(u.validateOpnameForm([tank()], { 1: { pilih: true, liter: '17000', alasan: 'alasan cukup panjang' } }).errors[1].liter, /kapasitas/);
  assert.match(u.validateOpnameForm([tank()], { 1: { pilih: true, liter: '4000', alasan: 'x' } }).errors[1].alasan, /minimal 10/);
  assert.equal(u.validateOpnameForm(tanks, {}).empty, true);
});

test('opname: hari terakhir bulan lalu dihitung di WITA', async () => {
  const u = await load('opnames/utils.js');
  assert.equal(u.lastMonthEnd(new Date('2027-01-31T15:59:00Z')), '2026-12-31'); // 31 Jan 23:59 WITA
  assert.equal(u.lastMonthEnd(new Date('2027-01-31T16:00:00Z')), '2027-01-31'); // 1 Feb 00:00 WITA
  assert.equal(u.defaultOpnameDate(new Date('2027-02-10T02:00:00Z')), '2027-01-31');
  assert.equal(u.defaultOpnameDate(new Date('2027-02-11T02:00:00Z')), '2027-02-10');
  assert.equal(u.fmtDiff('-10'), '\u221210,00 L');
  assert.equal(u.fmtDiff('10'), '+10,00 L');
});

// ---------- tutup bulan ----------
test('tutup bulan: siap/belum, label, status bulan berjalan', async () => {
  const u = await load('period-close/utils.js');
  assert.deepEqual(u.normalizePeriodList({ rows: { siap: false } }), { ready: false, start: null, rows: [] });
  assert.equal(u.normalizePeriodList({ rows: { siap: true, mulai_akunting: '2027-02-01', rows: [{ branch_id: 1 }] } }).rows.length, 1);
  assert.equal(u.monthLabel('2027-02'), 'Februari 2027');
  assert.equal(u.periodStatus({ status: 'BELUM', berjalan: true }).label, 'Bulan berjalan');
  assert.equal(u.periodStatus({ status: 'DITUTUP', berjalan: false }).color, 'success');
});

test('tutup bulan: ringkasan liter bertanda dan jumlahnya sama dengan stok akhir', async () => {
  const u = await load('period-close/utils.js');
  const total = { opening: '1000.00', receipts: '500.00', transfer_in: '50.00', transfer_out: '20.00', borrow_in: '10.00', issue: '700.00', lend_out: '0.00', opname: '-5.00', closing: '835.00' };
  const lines = u.totalLines(total);
  const at = (k) => lines.find((x) => x.key === k)?.value;
  assert.equal(lines.filter((x) => x.key !== 'closing').reduce((s, x) => s + x.value, 0), at('closing'));
  assert.equal(at('issue'), -700);
  assert.equal(lines.some((x) => x.key === 'lend_out'), false); // nol disembunyikan
  assert.deepEqual(u.totalLines({}).map((x) => x.key), ['opening', 'closing']);
});

test('tutup bulan: urutan pemeriksaan & tautan perbaikan ke halaman yang ada', async () => {
  const u = await load('period-close/utils.js');
  const checks = [{ kode: 'BULAN_SELESAI', ok: true, wajib: true }, { kode: 'SONDING', ok: false, wajib: false }, { kode: 'OPNAME', ok: false, wajib: true }];
  assert.deepEqual(u.sortChecks(checks).map((c) => c.kode), ['OPNAME', 'SONDING', 'BULAN_SELESAI']);
  assert.equal(u.checkLink(checks[0]), '');
  for (const kode of ['SALDO_AWAL', 'PENERIMAAN', 'JURNAL_PENERIMAAN', 'OPNAME', 'OPNAME_AWAL', 'SOLAR_KELUAR', 'KARTU_STOK', 'ENTITAS', 'SONDING']) {
    const link = u.checkLink({ kode, ok: false }).split('?')[0];
    assert.ok(fs.existsSync(path.join(root, 'src/app/(dashboard)', link, 'page.js')), `${kode} -> ${link}`);
  }
});

// ---------- penerimaan, setelan, cabang ----------
test('penerimaan: Batal Verifikasi hanya bila server memberi izin', async () => {
  const src = read(`${V}/receipts/utils.js`);
  assert.match(src, /cancelVerify:[^\n]*can_cancel_verify/);
  assert.match(src, /BATAL_VERIFIKASI/);
  const detail = read(`${V}/receipts/detail.js`);
  assert.match(detail, /acts\.cancelVerify && \(/);
  assert.match(detail, /cancelVerifyReceipt\(id, alasanBatal\)/);
});

test('ongkos angkut: hanya dikirim bila diisi; BE lama tanpa kolom tidak menampilkan pilihan', async () => {
  const u = await load('soundings/utils.js');
  const base = { toleransiPersen: '0,3', wajibMulai: '', penerimaanPersen: '0,3' };
  assert.equal('oat_perlakuan' in u.toSettingsPayload(base), false);
  assert.equal(u.toSettingsPayload({ ...base, oatPerlakuan: 'BEBAN' }, 'alasan').oat_perlakuan, 'BEBAN');
  const card = read(`${V}/soundings/settings-card.js`);
  assert.match(card, /settings\.oatPerlakuan && \(/);
});

test('cabang: PT pemilik solar ikut payload hanya bila server siap', async () => {
  const u = await load('branches/utils.js');
  const form = u.branchToForm({ id: 1, nama: 'Kolonodale', kode: 'K1', awalan_po: '5142', aktif: 1, bisnis_id: 3, bisnis_nama: 'MTK' });
  assert.equal(form.bisnis_id, '3');
  assert.equal('bisnis_id' in u.branchToPayload(form), false);
  assert.equal(u.branchToPayload(form, { withBisnis: true }).bisnis_id, 3);
  assert.equal(u.branchToPayload({ ...form, bisnis_id: '' }, { withBisnis: true }).bisnis_id, null);
  assert.deepEqual(u.normalizeBisnisOptions({ siap: true, bisnis: [{ id: 3 }] }), { ready: true, list: [{ id: 3 }] });
  assert.deepEqual(u.normalizeBisnisOptions([]), { ready: false, list: [] });
});

test('kontrak API: metode dan alamat opname, tutup bulan, batal verifikasi', () => {
  const api = read('src/api/fuel-management.js');
  assert.match(api, /OPNAME_BASE = ["'`]\/fuel-management\/opnames/);
  assert.match(api, /PERIOD_BASE = ["'`]\/fuel-management\/period-closes/);
  assert.match(api, /cancel-verify/);
  for (const p of ['opnames', 'period-close']) assert.match(read(`src/app/(dashboard)/fuel-management/${p}/page.js`), /<FuelTransaksiTabs \/>/);
});
