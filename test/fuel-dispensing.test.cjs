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
  return loadFile(`${V}/dispensing/utils.js`);
}
const ok = (rows, extra) => ({ diagnostic: { error: false, message: 'OK' }, rows, ...(extra ? { extra } : {}) });

test('parseQrCode: MKG-EQ:<id>:<kode> valid, kode boleh berspasi dan titik dua', async () => {
  const u = await load();
  assert.deepEqual(u.parseQrCode('MKG-EQ:34:M 34'), { id: 34, kode: 'M 34', code: 'MKG-EQ:34:M 34' });
  assert.equal(u.parseQrCode('  mkg-eq:7:CAT 81  ').id, 7);
  assert.equal(u.parseQrCode('MKG-EQ:7:A:B').kode, 'A:B');
});

test('parseQrCode: format salah / kosong / bukan MKG ditolak', async () => {
  const u = await load();
  for (const bad of ['', null, undefined, 'hello', 'MKG-EQ:abc:M 34', 'MKG-EQ:0:M 34', 'MKG-EQ:34', 'MKG-EQ:34:', 'XYZ:34:M 34', 'https://x.id/?a=1']) {
    assert.equal(u.parseQrCode(bad), null, String(bad));
  }
  assert.ok(u.resolveScan('bukan qr').error);
  assert.equal(u.resolveScan('MKG-EQ:34:M 34').code, 'MKG-EQ:34:M 34');
});

test('uomFor: DT/LV/TR = KM, lainnya HM, uom BE diutamakan', async () => {
  const u = await load();
  assert.equal(u.uomFor({ kategori: 'DT' }), 'KM');
  assert.equal(u.uomFor({ kategori: 'lv' }), 'KM');
  assert.equal(u.uomFor({ kategori: 'HE' }), 'HM');
  assert.equal(u.uomFor({ kategori: 'DT', uom: 'HM' }), 'HM');
  assert.equal(u.uomFor({}), 'HM');
});

test('normalizeEquipmentOne: payload by-qr {diagnostic, rows} + string desimal MySQL', async () => {
  const u = await load();
  const e = u.normalizeEquipmentOne(ok({ id: 34, kode: 'M 34', nama: 'Excavator', kategori: 'HE', cabang_nama: 'Kolonodale', hm_terakhir: '9891.40', isi_terakhir_at: '2026-12-03 07:10:00', isi_terakhir_liter: '330.00' }));
  assert.equal(e.id, 34);
  assert.equal(e.hm_terakhir, 9891.4);
  assert.equal(e.uom, 'HM');
  assert.equal(u.lastFillText(e), 'HM terakhir 9.891,4 · isi terakhir 03-12 07.10 (330 L)');
  assert.equal(u.equipmentLabel(e), 'M 34 · Excavator');
  assert.equal(u.normalizeEquipmentOne(ok(null)), null);
});

test('normalizeEquipmentList: lookup rows array; baris tanpa id dibuang', async () => {
  const u = await load();
  const list = u.normalizeEquipmentList(ok([{ id: 1, kode: 'CAT 81', kategori: 'HE' }, { kode: 'tanpa id' }, { id: 2, kode: 'MD 01', kategori: 'DT' }]));
  assert.deepEqual(list.map((x) => [x.id, x.uom]), [[1, 'HM'], [2, 'KM']]);
});

const FORM = () => ({
  tanggal: '2026-12-03', jam: '17:00', equipment: { id: 34, kode: 'M 34', uom: 'HM' }, tank: { id: 5, kode: 'FT03' },
  hm: '9.908,1', jumlah: '336', pekerjaan: 'Mining', catatan: ''
});

test('validateDispensingForm: form lengkap valid, payload sesuai kontrak', async () => {
  const u = await load();
  assert.deepEqual(u.validateDispensingForm(FORM()), {});
  assert.deepEqual(u.toDispensingPayload(FORM()), { tanggal: '2026-12-03', jam: '17:00', equipment_id: 34, tank_id: 5, hm_km: 9908.1, jumlah: 336, pekerjaan: 'Mining', catatan: null });
  assert.equal(u.toDispensingPayload(FORM(), { alasan: ' salah ketik ' }).alasan, 'salah ketik');
});

test('validateDispensingForm: wajib semua, HM/jumlah > 0, 2 desimal, pekerjaan terdaftar', async () => {
  const u = await load();
  const e = u.validateDispensingForm({ tanggal: '', jam: '', equipment: null, tank: null, hm: '', jumlah: '', pekerjaan: '', catatan: '' });
  assert.deepEqual(Object.keys(e).sort(), ['equipment', 'hm', 'jam', 'jumlah', 'pekerjaan', 'tangal'.replace('tangal', 'tanggal'), 'tank'].sort());
  assert.ok(u.validateDispensingForm({ ...FORM(), hm: '0' }).hm);
  assert.ok(u.validateDispensingForm({ ...FORM(), jumlah: '-5' }).jumlah);
  assert.ok(u.validateDispensingForm({ ...FORM(), jumlah: '10,123' }).jumlah);
  assert.ok(u.validateDispensingForm({ ...FORM(), pekerjaan: 'Utang-Piutang' }).pekerjaan);
  assert.ok(u.validateDispensingForm(FORM(), { reasonRequired: true, alasan: '  ' }).alasan);
  assert.equal(u.validateDispensingForm(FORM(), { reasonRequired: true, alasan: 'koreksi' }).alasan, undefined);
});

test('peringatan HM mundur dan stok minus tidak memblokir validasi', async () => {
  const u = await load();
  const eq = { uom: 'HM', hm_terakhir: 9891.4 };
  assert.match(u.hmWarning('9.800,0', eq), /lebih kecil dari pengisian terakhir/);
  assert.equal(u.hmWarning('9.908,1', eq), '');
  assert.equal(u.hmWarning('9.908,1', { uom: 'HM', hm_terakhir: null }), '');
  assert.equal(u.hmHelper('9.908,1', eq), 'Selisih HM 16,7 sejak isi terakhir');
  assert.equal(u.hmHelper('9.800', eq), '');
  assert.match(u.stockWarning('7000', 6240), /minus/);
  assert.equal(u.stockWarning('336', 6240), '');
  assert.equal(u.stockWarning('336', null), '');
  assert.deepEqual(u.validateDispensingForm({ ...FORM(), hm: '1', jumlah: '99999' }), {});
});

test('tankBalance: baca saldo dari payload /stock (rows array)', async () => {
  const u = await load();
  const rows = ok([{ tank_id: 5, kode: 'FT03', saldo: '6240.00' }, { tank_id: 1, saldo: '10' }]).rows;
  assert.equal(u.tankBalance({ id: 5 }, rows), 6240);
  assert.equal(u.tankBalance({ id: 99 }, rows), null);
  assert.equal(u.tankBalance(null, rows), null);
});

test('normalizeDispensingRows + dispensingTotals: payload BE {diagnostic, rows} dan paginator {data}', async () => {
  const u = await load();
  const raw = ok([
    { id: 1, nomor: 'SK-2612-0001', tanggal: '2026-12-03', jam: '17:00:00', equipment_id: 34, unit_kode: 'M 34', tank_kode: 'FT03', hm: '9908.10', uom: 'HM', jumlah: '336.00', pekerjaan: 'Mining' },
    { id: 2, nomor: 'SK-2612-0002', tanggal: '2026-12-03', jam: '16:42', unit_kode: 'CAT 81', tank_kode: 'FT02', hm: '19811.00', jumlah: '174.00', pekerjaan: 'Barging' }
  ]);
  const rows = u.normalizeDispensingRows(raw.rows);
  assert.equal(rows[0].jam, '17:00');
  assert.equal(rows[0].jumlah, 336);
  assert.equal(u.formatHm(rows[0]), '9.908,1 HM');
  assert.deepEqual(u.dispensingTotals(null, rows), { transaksi: 2, liter: 510 });
  assert.deepEqual(u.dispensingTotals({ total_liter: '1083.00', total_transaksi: 6 }, rows), { transaksi: 6, liter: 1083 });
  assert.equal(u.normalizeDispensingRows({ data: raw.rows }).length, 2);
  assert.deepEqual(u.normalizeDispensingRows(undefined), []);
});

test('normalizeDispensingDetail: rows {row, events}', async () => {
  const u = await load();
  const d = u.normalizeDispensingDetail(ok({ row: { id: 3, nomor: 'SK-2612-0003', jumlah: '50.00', jam: '08:00:00' }, events: [{ aksi: 'DIBUAT' }] }));
  assert.equal(d.row.jumlah, 50);
  assert.equal(d.events.length, 1);
  assert.equal(u.normalizeDispensingDetail(ok(null)), null);
  assert.equal(u.eventMeta('DIHAPUS').color, 'error');
});

test('dispensingToForm: pulihkan form ubah dari detail', async () => {
  const u = await load();
  const f = u.dispensingToForm({ tanggal: '2026-12-03', jam: '17:00', equipment_id: 34, unit_kode: 'M 34', tank_id: 5, hm: 9908.1, jumlah: 336, pekerjaan: 'Mining' }, { tanks: [{ id: 5, kode: 'FT03' }] });
  assert.equal(f.tank.kode, 'FT03');
  assert.equal(f.hm, '9908,1');
  assert.equal(f.equipment.id, 34);
});

test('file halaman & menu Solar Keluar ada (route /dispensing, /new, /[id])', () => {
  const A = 'src/app/(dashboard)/fuel-management/dispensing';
  for (const f of ['page.js', 'new/page.js', '[id]/page.js']) assert.ok(fs.existsSync(path.join(root, A, f)), f);
});

test('scan QR: pakai BarcodeDetector, kamera belakang, pesan fallback, tanpa dependensi baru', () => {
  const s = fs.readFileSync(path.join(root, V, 'dispensing/qr-scanner.js'), 'utf8');
  assert.match(s, /BarcodeDetector/);
  assert.match(s, /facingMode:\s*\{\s*ideal:\s*'environment'\s*\}/);
  assert.match(s, /pencarian manual/i);
  assert.match(s, /getTracks\(\)\.forEach/);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).join(' ');
  assert.doesNotMatch(deps, /jsqr|zxing|html5-qrcode|qr-scanner/i);
});

test('form Solar Keluar HP-first: inputmode decimal, tombol Simpan lebar penuh, tombol pekerjaan', () => {
  const s = fs.readFileSync(path.join(root, V, 'dispensing/form.js'), 'utf8');
  assert.match(s, /inputMode:\s*'decimal'/);
  assert.match(s, /fullWidth[\s\S]*Simpan/);
  assert.match(s, /PEKERJAAN\.map/);
  assert.match(s, /Scan QR Unit/);
});
