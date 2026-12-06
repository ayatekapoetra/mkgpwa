const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const V = 'src/views/fuel-management';
const cache = {};

async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(fs.readFileSync(path.join(root, rel), 'utf8'), {
    filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const dir = path.dirname(rel);
  const req = (spec) => {
    if (spec.startsWith('.')) {
      const base = path.normalize(path.join(dir, spec));
      const file = fs.existsSync(path.join(root, `${base}.js`)) ? `${base}.js` : path.join(base, 'index.js');
      if (!cache[file]) throw new Error(`belum dimuat: ${file}`);
      return cache[file];
    }
    return require(spec);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  cache[rel] = mod.exports;
  return mod.exports;
}
async function load() {
  await loadFile(`${V}/master/utils.js`);
  await loadFile(`${V}/purchase-orders/utils.js`);
  return loadFile(`${V}/stock/utils.js`);
}

// Payload sama persis bentuk FuelStockLedger.balances()/card()/opening() (BE T1a, a08037e).
const BAL = { diagnostic: { ver: 1, error: false }, rows: [
  { tank_id: 1, kode: 'T01', nama: 'Tangki 1', kapasitas_liter: 20000, saldo: 4204.8, persen: 21, saldo_awal: 4204.8, tgl_saldo_awal: '2026-12-01', total_masuk: 4204.8, total_keluar: 0, tgl_terakhir: '2026-12-01', ada_saldo_awal: true },
  { tank_id: 2, kode: 'T02', nama: 'Tangki 2', kapasitas_liter: 10000, saldo: -50.5, persen: -0.5, saldo_awal: null, tgl_saldo_awal: null, total_masuk: 0, total_keluar: 50.5, tgl_terakhir: null, ada_saldo_awal: false }
] };
const CARD = { diagnostic: { ver: 1, error: false }, rows: {
  tank: { id: 1, kode: 'T01', nama: 'Tangki 1' }, dari: '2026-12-02', sampai: '2026-12-05', saldo_awal_periode: 4204.8,
  total_masuk: 8000, total_keluar: 330, saldo_akhir: 11874.8,
  rows: [
    { id: 10, tanggal: '2026-12-02', jam: '08:00', sumber: 'PENERIMAAN', ref_id: 7, ref_nomor: 'GR-2612-0001', masuk: 8000, keluar: 0, saldo: 12204.8, keterangan: 'Terima', createdby: 1 },
    { id: 11, tanggal: '2026-12-03', jam: '07:10', sumber: 'SOLAR_KELUAR', ref_id: 5, ref_nomor: 'SK-2612-0005', masuk: 0, keluar: 330, saldo: 11874.8, keterangan: null, createdby: 1 }
  ] } };

test('normalizeBalances: payload BE asli, persen & minus', async () => {
  const u = await load();
  const b = u.normalizeBalances(BAL);
  assert.equal(b.length, 2);
  assert.equal(b[0].tankId, 1);
  assert.equal(b[0].saldo, 4204.8);
  assert.equal(b[0].persen, 21);
  assert.equal(b[0].adaSaldoAwal, true);
  assert.equal(b[1].minus, true);
  assert.equal(b[1].adaSaldoAwal, false);
  assert.equal(u.fillPercent(b[0]), 21);
  assert.equal(u.fillPercent(b[1]), 0);
  assert.deepEqual(u.normalizeBalances(null), []);
});

test('normalizeCard: tangki, periode, baris, tautan referensi', async () => {
  const u = await load();
  const c = u.normalizeCard(CARD);
  assert.equal(c.tank.kode, 'T01');
  assert.equal(c.saldoAwalPeriode, 4204.8);
  assert.equal(c.saldoAkhir, 11874.8);
  assert.equal(c.rows.length, 2);
  assert.equal(c.rows[0].link, '/fuel-management/receipts/7');
  assert.equal(c.rows[1].link, '/fuel-management/dispensing/5');
  assert.equal(c.rows[1].keterangan, '');
  assert.equal(c.rows[0].sumberLabel, 'Penerimaan');
  assert.equal(u.normalizeCard(null), null);
});

test('referenceLink: transfer, koreksi, saldo awal', async () => {
  const u = await load();
  assert.equal(u.referenceLink('TRANSFER_MASUK', 3, 'TRF-2612-0003'), '/fuel-management/transfers/3');
  assert.equal(u.referenceLink('PINJAM_KE', 4, 'TRF-2612-0004'), '/fuel-management/transfers/4');
  assert.equal(u.referenceLink('KOREKSI', 5, 'SK-2612-0005'), '/fuel-management/dispensing/5');
  assert.equal(u.referenceLink('KOREKSI', 6, 'TRF-2612-0006'), '/fuel-management/transfers/6');
  assert.equal(u.referenceLink('SALDO_AWAL', 1, 'SA-T01-2612'), null);
  assert.equal(u.referenceLink('PENERIMAAN', null, 'X'), null);
});

test('saldo berjalan: cocok = -1, tidak cocok = indeks baris', async () => {
  const u = await load();
  const c = u.normalizeCard(CARD);
  assert.equal(u.firstRunningMismatch(c), -1);
  c.rows[1].saldo = 11000;
  assert.equal(u.firstRunningMismatch(c), 1);
  assert.equal(u.firstRunningMismatch(null), -1);
});

test('signedLiter dan filter kartu', async () => {
  const u = await load();
  assert.equal(u.signedLiter(8000, 0), '+8.000,00');
  assert.equal(u.signedLiter(0, 330), '\u2212330,00');
  assert.equal(u.cardFilename({ tank: { kode: 'T01' }, dari: '2026-12-02', sampai: '2026-12-05' }), 'kartu-stok-T01-2026-12-02_2026-12-05.xlsx');
  assert.equal(u.validateCardFilter({ tankId: '', dari: '', sampai: '' }).tankId, 'Pilih tangki');
  assert.ok(u.validateCardFilter({ tankId: '1', dari: '2026-12-05', sampai: '2026-12-01' }).dari);
  assert.deepEqual(u.validateCardFilter({ tankId: '1', dari: '2026-12-01', sampai: '2026-12-05' }), {});
});

test('saldo awal: normalisasi, validasi, payload, terkunci', async () => {
  const u = await load();
  const rows = u.normalizeOpenings({ rows: [
    { tank_id: 1, kode: 'T01', nama: 'T1', metode: 'LINEAR', input_via: 'SONDING', sudah_ada: true, tgl_saldo_awal: '2026-12-01', saldo_awal: 4204.8, sonding_awal_cm: 48, keterangan: null, terkunci: true, saldo: 4300 },
    { tank_id: 3, kode: 'FT01', nama: 'FT', metode: 'LINEAR', input_via: 'LITER', sudah_ada: false, tgl_saldo_awal: null, saldo_awal: null, sonding_awal_cm: null, keterangan: null, terkunci: false, saldo: 0 }
  ] });
  assert.equal(rows[0].terkunci, true);
  assert.equal(rows[0].inputVia, 'SONDING');
  assert.match(u.openingStatusText(rows[0]), /4\.204,80 L \(sonding 48 cm\)/);
  assert.equal(u.openingStatusText(rows[1]), 'Belum ada saldo awal');

  const f = u.EMPTY_OPENING_FORM(rows[0]);
  assert.equal(f.tanggal, '2026-12-01');
  assert.equal(f.sonding, '48');
  assert.deepEqual(u.toOpeningPayload(rows[0], f), { tank_id: 1, tanggal: '2026-12-01', keterangan: null, sonding_cm: 48 });
  const lf = { tanggal: '2026-12-01', sonding: '', liter: '1.500,5', keterangan: ' awal ' };
  assert.deepEqual(u.toOpeningPayload(rows[1], lf), { tank_id: 3, tanggal: '2026-12-01', keterangan: 'awal', liter: 1500.5 });
  assert.ok(u.validateOpeningForm(rows[1], { ...lf, liter: '' }).liter);
  assert.ok(u.validateOpeningForm(rows[1], { ...lf, tanggal: '2026-11-30' }).tanggal);
  assert.ok(u.validateOpeningForm(rows[0], { ...f, sonding: '' }).sonding);
  assert.deepEqual(u.validateOpeningForm(rows[0], f), {});
});

test('pratinjau sonding = kalkulator tangki (AC-02: T01 48,0 cm x 87,6 = 4.204,80 L)', async () => {
  const u = await load();
  const r = u.openingPreview({ metode: 'LINEAR', tera_per_cm: 87.6, kapasitas_liter: 20000, calibrations: [] }, '48');
  assert.equal(r.ok, true);
  assert.equal(r.liter, 4204.8);
  assert.equal(u.openingPreview(null, '48').ok, false);
});

test('label QR: daftar unit unik, batas, nama file, param ids', async () => {
  const u = await load();
  let l = [];
  l = u.addLabelUnit(l, { id: 1, kode: 'M 34' });
  l = u.addLabelUnit(l, { id: 1, kode: 'M 34' });
  l = u.addLabelUnit(l, { id: 2, kode: 'CAT81' });
  assert.equal(l.length, 2);
  assert.equal(u.labelIdsParam(l), '1,2');
  assert.equal(u.labelFilename([l[0]]), 'label-qr-M_34.pdf');
  assert.match(u.labelFilename(l, new Date('2026-12-05T00:00:00Z')), /label-qr-unit-2026-12-05\.pdf/);
});
