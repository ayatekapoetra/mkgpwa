// PRD-KSB-001 Tahap 3: helper tampilan Cashier › Pinjaman Karyawan (utils pinjaman-karyawan).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function load(file, deps = {}) {
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (name) => deps[name] || require(name));
  return mod.exports;
}
const loadUtils = async () => load('src/views/cashier/pinjaman-karyawan/utils.js', { '../transfer-bank-kas/utils': await load('src/views/cashier/transfer-bank-kas/utils.js') });

const NOW = '2027-02-20';
const doc = (over = {}) => ({
  revision: 3, status: 'BERJALAN', nilai: 3000000, sisa: 2500000, diterima_at: 'd0', mutasi: [{ jenis: 'PENCAIRAN', status: 'AKTIF', tanggal: '2027-02-05' }],
  riwayat: [{ action: 'PELUNASAN', created_at: 'd2' }, { action: 'CAIRKAN', created_at: 'd1' }], hris: { ok: true, data: { maks_tunai: 2000000, tertahan: 500000 } }, ...over
});
const wallet = (over = {}) => ({ id: 7, name: 'Bank A', saldo: 5000000, submittable: true, ...over });
const isi = (mode, over = {}) => ({ wallet_type: 'BANK', wallet_id: '7', tanggal: NOW, nilai: '', biaya_admin: '', referensi: 'TRF-1', ...over });
const states = (items) => Object.fromEntries(items.map((i) => [i.key, i.state]));

test('nilai pencairan selalu dari HRD; biaya admin hanya untuk bank', async () => {
  const u = await loadUtils();
  const v = isi('cairkan', { nilai: '999', biaya_admin: '2.500' });
  assert.deepEqual(u.moneyPayload('cairkan', v, doc()), { wallet_type: 'BANK', wallet_id: '7', tanggal: NOW, referensi: 'TRF-1', expected_revision: 3, biaya_admin: '2500.00' });
  assert.equal(u.walletDelta('cairkan', v, doc()), -3002500);
  assert.equal(u.walletDelta('cairkan', { ...v, wallet_type: 'KAS' }, doc()), -3000000);
  assert.equal(u.moneyPayload('pelunasan', isi('pelunasan', { nilai: '1.250.000,50' }), doc()).nilai, '1250000.50');
});

test('perkiraan jurnal seimbang', async () => {
  const u = await loadUtils();
  const total = (j, side) => u.sum(j.lines.map((l) => l[side]));
  const [cair] = u.journalPreview('cairkan', isi('cairkan', { biaya_admin: '2500' }), doc(), wallet());
  assert.deepEqual([cair.lines.length, total(cair, 'debit'), total(cair, 'credit')], [3, 3002500, 3002500]);
  const [lunas] = u.journalPreview('pelunasan', isi('pelunasan', { nilai: '750000' }), doc(), wallet());
  assert.deepEqual([lunas.lines[1].name, total(lunas, 'debit'), total(lunas, 'credit')], ['Piutang Karyawan', 750000, 750000]);
  assert.deepEqual(u.journalPreview('pelunasan', isi('pelunasan'), doc(), wallet()), []);
});

test('pencairan: saldo kurang hanya peringatan; referensi dan bukti wajib', async () => {
  const u = await loadUtils();
  const cek = (v, w, proofCount = 1) => states(u.moneyReadiness({ mode: 'cairkan', values: v, doc: doc(), wallet: w, proofCount, now: NOW }));
  assert.deepEqual(cek(isi('cairkan'), wallet()), { wallet: 'ok', tanggal: 'ok', referensi: 'ok', proof: 'ok', saldo: 'ok' });
  assert.equal(cek(isi('cairkan'), wallet({ saldo: 1000 })).saldo, 'warn');
  assert.equal(cek(isi('cairkan'), wallet({ submittable: false })).wallet, 'error');
  assert.deepEqual([cek(isi('cairkan', { referensi: ' ' }), wallet()).referensi, cek(isi('cairkan'), wallet(), 0).proof, cek(isi('cairkan', { tanggal: '2027-02-21' }), wallet()).tanggal], ['todo', 'todo', 'error']);
  assert.equal('referensi' in cek(isi('cairkan', { wallet_type: 'KAS', referensi: '' }), wallet()), false);
  assert.equal(cek(isi('cairkan', { biaya_admin: '1.2.3' }), wallet()).fee, 'error');
});

test('pelunasan dibatasi angka hrisapp dan tidak boleh sebelum pencairan', async () => {
  const u = await loadUtils();
  const cek = (v, d = doc()) => states(u.moneyReadiness({ mode: 'pelunasan', values: v, doc: d, wallet: wallet(), proofCount: 1, now: NOW }));
  assert.equal(cek(isi('pelunasan', { nilai: '2000000' })).nilai, 'ok');
  assert.equal(cek(isi('pelunasan', { nilai: '2000000,01' })).nilai, 'error');
  assert.equal(cek(isi('pelunasan')).nilai, 'todo');
  assert.equal(cek(isi('pelunasan', { nilai: '1', tanggal: '2027-02-04' })).tanggal, 'error');
  assert.equal(u.maxRepayment(doc({ hris: { ok: false } })), null);
});

test('tahapan, jurnal, dan kabar', async () => {
  const u = await loadUtils();
  const steps = (status) => u.statusSteps(doc({ status })).map((s) => `${s.key}:${s.state}`).join(' ');
  assert.equal(steps('MENUNGGU'), 'TERIMA:done CAIR:current LUNAS:todo');
  assert.equal(steps('BERJALAN'), 'TERIMA:done CAIR:done LUNAS:current');
  assert.equal(steps('LUNAS'), 'TERIMA:done CAIR:done LUNAS:done');
  assert.equal(steps('DITARIK'), 'TERIMA:done DITARIK:error');
  assert.equal(steps('DIBATALKAN'), 'TERIMA:done CAIR:done BATAL_CAIR:error');
  assert.equal(u.journalMeta({ kode: 'GAGAL' }, true).issue, true);
  assert.match(u.journalMeta({ kode: 'TERJURNAL', journal_no: 'JU-1' }).text, /JU-1/);
  assert.equal(u.kabarMeta({ status: 'PENDING', last_error: 'x' }).tone, 'warning');
  assert.deepEqual([u.companyOfBusiness(5), u.companyOfBusiness(2), u.companyOfBusiness('')], ['MTK', null, '']);
});

test('potongan gaji dan saldo awal (Tahap 4)', async () => {
  const u = await loadUtils();
  const awal = doc({ is_opening: true, mutasi: [{ jenis: 'SALDO_AWAL', status: 'AKTIF', tanggal: '2026-12-31', jurnal: { kode: 'TERJURNAL' } }], riwayat: [{ action: 'SALDO_AWAL', created_at: 'd1' }] });
  const steps = (d) => u.statusSteps(d).map((s) => `${s.key}:${s.state}`).join(' ');
  assert.equal(steps(awal), 'SALDO_AWAL:done LUNAS:current');
  assert.equal(steps({ ...awal, status: 'LUNAS' }), 'SALDO_AWAL:done LUNAS:done');
  assert.equal(steps({ ...awal, status: 'DITARIK' }), 'SALDO_AWAL:done DITARIK:error');
  assert.equal(u.disbursedDate(awal), '2026-12-31');
  // Saldo awal tidak membuat jurnal, jadi kalimatnya tidak boleh menyebut jurnal terbentuk.
  assert.match(u.journalMeta({ kode: 'TERJURNAL' }, false, true).text, /kartu piutang/);
  assert.equal(u.hasJournalIssue(awal), false);
  assert.equal(u.hasJournalIssue({ ...awal, potongan_gaji: [{ status: 'AKTIF', jurnal: { kode: 'GAGAL' } }] }), true);

  const rows = u.historyRows({ is_opening: true, riwayat: [{ action: 'POTONG_GAJI', snapshot: { periode: '2027-02', nilai: '500000.00' } }, { action: 'DITARIK' }] });
  assert.match(rows[0].action, /^Dipotong dari gaji Feb 2027: Rp\s?500\.000/);
  assert.equal(rows[1].action, 'Dihapus HRD');
});

test('Pengajuan Dana: kata kasbon dikenali tanpa salah tangkap', async () => {
  const stub = new Proxy({}, { get: () => () => null });
  const k = await load('src/views/accounting/pengajuan-dana/kasbon-warning.js', { '@mui/material': stub, 'next/link': stub });
  for (const ya of ['Kasbon Budi', 'KAS BON karyawan', 'panjar perjalanan', 'Pinjaman  karyawan site']) assert.equal(k.mentionsKasbon(ya), true, ya);
  for (const bukan of ['Kas kecil', 'pinjaman bank', 'Kabel bonding', '', null, 'karyawan pinjam alat']) assert.equal(k.mentionsKasbon(bukan), false, String(bukan));
  assert.deepEqual(k.kasbonHits({ narasi: 'kasbon', items: [{ narasi: 'solar' }, { narasi: 'panjar' }] }), [0, 2]);
});
