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
  await loadFile(`${V}/dispensing/utils.js`);
  return loadFile(`${V}/transfers/utils.js`);
}
const ok = (rows) => ({ diagnostic: { error: false, message: 'OK' }, rows });
const T1 = { id: 1, kode: 'T01' };
const FT1 = { id: 3, kode: 'FT01' };
const MPR = { id: 9, kode: 'MPR', nama: 'PT MPR' };

test('efek jenis transfer: antar tangki 2 baris ±, pinjam 1 baris (AC-04)', async () => {
  const u = await load();
  assert.deepEqual(u.transferEffects('ANTAR_TANGKI'), [{ tankKey: 'from', sign: -1 }, { tankKey: 'to', sign: 1 }]);
  assert.deepEqual(u.transferEffects('PINJAM_KE'), [{ tankKey: 'from', sign: -1 }]);
  assert.deepEqual(u.transferEffects('PINJAM_DARI'), [{ tankKey: 'to', sign: 1 }]);
  assert.deepEqual(u.transferEffects('X'), []);
  assert.equal(u.transferType('PINJAM_KE').status, 'PIUTANG');
  assert.equal(u.transferType('PINJAM_DARI').status, 'UTANG');
  assert.equal(u.transferType('ANTAR_TANGKI').status, null);
});

test('transferEffectText per jenis', async () => {
  const u = await load();
  const base = u.EMPTY_TRANSFER_FORM('2026-12-03', '10:00');
  assert.equal(u.transferEffectText({ ...base, from: FT1, to: T1, jumlah: '500' }), 'Kartu stok FT01 \u2212500,00 L, T01 +500,00 L');
  assert.match(u.transferEffectText({ ...base, jenis: 'PINJAM_KE', from: T1, partner: MPR, jumlah: '100' }), /T01 \u2212100,00 L.*piutang dari MPR/);
  assert.match(u.transferEffectText({ ...base, jenis: 'PINJAM_DARI', to: T1, partner: MPR, jumlah: '100' }), /T01 \+100,00 L.*utang ke MPR/);
});

test('changeTransferType: field tak dipakai dikosongkan', async () => {
  const u = await load();
  const v = { ...u.EMPTY_TRANSFER_FORM(), from: FT1, to: T1 };
  const k = u.changeTransferType(v, 'PINJAM_KE');
  assert.equal(k.from, FT1);
  assert.equal(k.to, null);
  const d = u.changeTransferType({ ...k, partner: MPR }, 'PINJAM_DARI');
  assert.equal(d.from, null);
  assert.equal(d.partner, MPR);
  const a = u.changeTransferType(d, 'ANTAR_TANGKI');
  assert.equal(a.partner, null);
});

test('validateTransferForm: antar tangki asal ≠ tujuan, pinjam wajib mitra', async () => {
  const u = await load();
  const b = u.EMPTY_TRANSFER_FORM('2026-12-03', '10:00');
  assert.deepEqual(u.validateTransferForm({ ...b, from: FT1, to: T1, jumlah: '500' }), {});
  assert.ok(u.validateTransferForm({ ...b, from: T1, to: T1, jumlah: '500' }).to);
  assert.deepEqual(Object.keys(u.validateTransferForm(b)).sort(), ['from', 'jumlah', 'to']);
  assert.ok(u.validateTransferForm({ ...b, jenis: 'PINJAM_KE', from: T1, jumlah: '5' }).partner);
  assert.deepEqual(u.validateTransferForm({ ...b, jenis: 'PINJAM_KE', from: T1, partner: MPR, jumlah: '5' }), {});
  assert.deepEqual(u.validateTransferForm({ ...b, jenis: 'PINJAM_DARI', to: T1, partner: MPR, jumlah: '5' }), {});
  assert.ok(u.validateTransferForm({ ...b, jenis: 'PINJAM_DARI', partner: MPR, jumlah: '5' }).to);
  assert.ok(u.validateTransferForm({ ...b, from: FT1, to: T1, jumlah: '0' }).jumlah);
  assert.ok(u.validateTransferForm({ ...b, from: FT1, to: T1, jumlah: '1,234' }).jumlah);
  assert.ok(u.validateTransferForm({ ...b, jenis: 'LAIN' }).jenis);
  assert.ok(u.validateTransferForm({ ...b, from: FT1, to: T1, jumlah: '5' }, { reasonRequired: true }).alasan);
});

test('toTransferPayload hanya memuat field relevan per jenis', async () => {
  const u = await load();
  const b = u.EMPTY_TRANSFER_FORM('2026-12-03', '10:00');
  assert.deepEqual(u.toTransferPayload({ ...b, from: FT1, to: T1, jumlah: '1.250,5' }), { jenis: 'ANTAR_TANGKI', tanggal: '2026-12-03', jam: '10:00', jumlah: 1250.5, catatan: null, tank_dari_id: 3, tank_ke_id: 1 });
  const k = u.toTransferPayload({ ...b, jenis: 'PINJAM_KE', from: T1, to: FT1, partner: MPR, jumlah: '10', catatan: ' x ' });
  assert.equal(k.tank_ke_id, undefined);
  assert.equal(k.mitra_id, 9);
  assert.equal(k.catatan, 'x');
  const d = u.toTransferPayload({ ...b, jenis: 'PINJAM_DARI', from: FT1, to: T1, partner: MPR, jumlah: '10' }, { alasan: 'koreksi' });
  assert.equal(d.tank_dari_id, undefined);
  assert.equal(d.tank_ke_id, 1);
  assert.equal(d.alasan, 'koreksi');
});

test('sourceStockWarning: hanya jenis dengan tangki asal', async () => {
  const u = await load();
  const b = u.EMPTY_TRANSFER_FORM();
  assert.match(u.sourceStockWarning({ ...b, from: FT1, jumlah: '700' }, 600), /minus/);
  assert.equal(u.sourceStockWarning({ ...b, from: FT1, jumlah: '500' }, 600), '');
  assert.equal(u.sourceStockWarning({ ...b, jenis: 'PINJAM_DARI', jumlah: '700' }, 600), '');
});

test('normalizeTransferRows: payload BE {diagnostic, rows}, string desimal, rute & status', async () => {
  const u = await load();
  const rows = u.normalizeTransferRows(ok([
    { id: 1, nomor: 'TRF-2612-0001', jenis: 'ANTAR_TANGKI', tanggal: '2026-12-03', jam: '10:00:00', from_tank_kode: 'FT01', to_tank_kode: 'T01', jumlah: '500.00' },
    { id: 2, nomor: 'TRF-2612-0002', jenis: 'PINJAM_KE', from_tank_kode: 'T01', mitra_kode: 'MPR', jumlah: '100.00' },
    { id: 3, nomor: 'TRF-2612-0003', jenis: 'PINJAM_DARI', to_tank_kode: 'T01', mitra_kode: 'MPR', jumlah: '75.50' }
  ]).rows);
  assert.deepEqual(rows.map((r) => u.routeText(r)), ['FT01 \u2192 T01', 'T01 \u2192 MPR', 'MPR \u2192 T01']);
  assert.deepEqual(rows.map((r) => u.statusLabel(r)), ['-', 'Piutang', 'Utang']);
  assert.equal(rows[2].jumlah, 75.5);
  assert.equal(rows[0].jam, '10:00');
  assert.deepEqual(u.normalizeTransferRows(null), []);
});

test('normalizeTransferDetail', async () => {
  const u = await load();
  const d = u.normalizeTransferDetail(ok({ row: { id: 4, jenis: 'PINJAM_KE', jumlah: '9.00' }, events: [{ aksi: 'DIBUAT' }] }));
  assert.equal(d.row.status_utang, 'PIUTANG');
  assert.equal(d.events.length, 1);
  assert.equal(u.normalizeTransferDetail(ok(null)), null);
  const f = u.transferToForm({ jenis: 'PINJAM_DARI', tanggal: '2026-12-03', jam: '09:00', to_tank_id: 1, mitra_id: 9, jumlah: 12.5 }, { tanks: [T1], partners: [MPR] });
  assert.equal(f.to, T1);
  assert.equal(f.partner, MPR);
  assert.equal(f.jumlah, '12,5');
});

test('normalizePartnerSummary: ringkasan utang/piutang per mitra = Σ (R9)', async () => {
  const u = await load();
  const s = u.normalizePartnerSummary(ok([
    { mitra_id: 9, kode: 'MPR', nama: 'PT MPR', utang: '1500.00', piutang: '400.00' },
    { mitra_id: 10, kode: 'IMN', nama: 'IMN', utang: '0', piutang: '250.50' }
  ]));
  assert.equal(s.items.length, 2);
  assert.equal(s.items[0].neto, -1100);
  assert.equal(s.totalUtang, 1500);
  assert.equal(s.totalPiutang, 650.5);
  assert.deepEqual(u.normalizePartnerSummary(ok([])).items, []);
  assert.equal(u.normalizePartnerSummary(null).totalUtang, 0);
});

test('validatePartner / partnerToPayload (tab Mitra Transfer)', async () => {
  const u = await load();
  assert.deepEqual(u.validatePartner({ kode: 'MPR', nama: 'PT MPR' }), {});
  assert.deepEqual(Object.keys(u.validatePartner({ kode: '', nama: ' ' })).sort(), ['kode', 'nama']);
  assert.ok(u.validatePartner({ kode: 'A B', nama: 'x' }).kode);
  assert.deepEqual(u.partnerToPayload({ kode: ' mpr ', nama: ' PT MPR ' }), { kode: 'MPR', nama: 'PT MPR' });
});

test('route transfers & tab Mitra Transfer terdaftar', () => {
  const A = 'src/app/(dashboard)/fuel-management/transfers';
  assert.ok(fs.existsSync(path.join(root, A, 'page.js')));
  const m = fs.readFileSync(path.join(root, V, 'master/utils.js'), 'utf8');
  assert.match(m, /key: 'mitra-transfer', label: 'Mitra Transfer'/);
  const api = fs.readFileSync(path.join(root, 'src/api/fuel-management.js'), 'utf8');
  assert.match(api, /'mitra-transfer': 'transfer-partners'/);
});

test('REV-1: label jenis mitra = Supply ke / Terima dari, enum tetap', async () => {
  const u = await load();
  assert.equal(u.transferType('PINJAM_KE').label, 'Supply ke mitra');
  assert.equal(u.transferType('PINJAM_KE').short, 'Supply ke');
  assert.equal(u.transferType('PINJAM_DARI').label, 'Terima dari mitra');
  assert.equal(u.transferType('PINJAM_DARI').short, 'Terima dari');
  assert.equal(u.transferType('PINJAM_KE').status, 'PIUTANG');
  assert.equal(u.transferType('PINJAM_DARI').status, 'UTANG');
});
