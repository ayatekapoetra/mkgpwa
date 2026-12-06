// Kontrak FE <-> BE FUEL-005: fixture = respons BE ASLI (fixtures/fuel-005-be-samples.json, salinan verbatim T1b-samples.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const V = 'src/views/fuel-management';
const S = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/fuel-005-be-samples.json'), 'utf8'));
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
  const d = await loadFile(`${V}/dispensing/utils.js`);
  const t = await loadFile(`${V}/transfers/utils.js`);
  return { d, t };
}

// Field yang dibaca BE (FuelDispenseRules.validateDispense / validateTransfer).
const BE_DISPENSE_KEYS = ['tanggal', 'jam', 'equipment_id', 'tank_id', 'hm_km', 'jumlah', 'pekerjaan', 'catatan', 'uom', 'alasan'];
const BE_TRANSFER_KEYS = ['jenis', 'tanggal', 'jam', 'jumlah', 'tank_dari_id', 'tank_ke_id', 'mitra_id', 'catatan', 'alasan'];

test('payload Solar Keluar memakai nama field BE (hm_km)', async () => {
  const { d } = await load();
  const p = d.toDispensingPayload({ tanggal: '2026-12-02', jam: '07:30', equipment: { id: 1 }, tank: { id: 1 }, hm: '1.000', jumlah: '100', pekerjaan: 'Mining', catatan: '' }, { alasan: 'x' });
  assert.equal(p.hm_km, 1000);
  assert.equal('hm' in p, false);
  for (const k of Object.keys(p)) assert.ok(BE_DISPENSE_KEYS.includes(k), `field tak dikenal BE: ${k}`);
});

test('payload Transfer memakai tank_dari_id/tank_ke_id untuk tiga jenis', async () => {
  const { t } = await load();
  const b = t.EMPTY_TRANSFER_FORM('2026-12-03', '09:00');
  const T = { id: 1, kode: 'T01' }; const F = { id: 3, kode: 'FT01' }; const M = { id: 1, kode: 'MPR' };
  const a = t.toTransferPayload({ ...b, from: T, to: F, jumlah: '300' });
  assert.equal(a.tank_dari_id, 1); assert.equal(a.tank_ke_id, 3); assert.equal('mitra_id' in a, false);
  const k = t.toTransferPayload({ ...b, jenis: 'PINJAM_KE', from: T, partner: M, jumlah: '200,1' });
  assert.equal(k.tank_dari_id, 1); assert.equal('tank_ke_id' in k, false); assert.equal(k.mitra_id, 1);
  const dr = t.toTransferPayload({ ...b, jenis: 'PINJAM_DARI', to: F, partner: M, jumlah: '450,25' }, { alasan: 'koreksi' });
  assert.equal(dr.tank_ke_id, 3); assert.equal('tank_dari_id' in dr, false);
  for (const p of [a, k, dr]) for (const key of Object.keys(p)) assert.ok(BE_TRANSFER_KEYS.includes(key), `field tak dikenal BE: ${key}`);
});

test('daftar Solar Keluar dari respons BE asli terisi (unit, tangki, HM)', async () => {
  const { d } = await load();
  const raw = S['GET /fuel-management/dispensing'];
  const rows = d.normalizeDispensingRows(raw.rows);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].unit_kode, 'PC 06');
  assert.equal(rows[0].tank_kode, 'FT01');
  assert.equal(rows[0].hm, 1205);
  assert.equal(rows[0].equipment_id, 1);
  assert.equal(rows[0].tank_id, 3);
  assert.equal(rows[0].jumlah, 10);
  assert.equal(d.formatHm(rows[0]), '1.205 HM');
  assert.equal(d.dispensingTotals(raw.rows, rows).liter, 1720.5);
});

test('detail Solar Keluar + form Ubah terisi dari respons BE asli', async () => {
  const { d } = await load();
  const det = d.normalizeDispensingDetail(S['GET /fuel-management/dispensing/:id']);
  assert.equal(det.row.unit_kode, 'PC 06');
  assert.equal(det.row.unit_nama, 'Excavator');
  assert.equal(det.row.tank_kode, 'T01');
  assert.equal(det.row.hm, 1000);
  assert.equal(det.row.hm_selisih, 0);
  assert.equal(det.events.length, 1);
  const f = d.dispensingToForm(det.row, { tanks: [{ id: 1, kode: 'T01' }] });
  assert.equal(f.equipment.id, 1);
  assert.equal(f.equipment.kode, 'PC 06');
  assert.equal(f.tank.kode, 'T01');
  assert.equal(f.hm, '1000');
  assert.equal(f.jumlah, '100');
  assert.equal(f.pekerjaan, 'Mining');
  assert.equal(d.toDispensingPayload(f).hm_km, 1000);
});

test('unit by-qr (sesudah pengisian) membaca terakhir{hm_km,jumlah} BE', async () => {
  const { d } = await load();
  const e = d.normalizeEquipmentOne(S['GET /fuel-management/equipment/by-qr (sesudah pengisian)']);
  assert.equal(e.hm_terakhir, 1000);
  assert.equal(e.isi_terakhir_liter, 100);
  assert.match(e.isi_terakhir_at, /^2026-12-02 07:30/);
});

test('daftar/detail Transfer dari respons BE asli: tank_dari, tank_ke, mitra', async () => {
  const { t } = await load();
  const list = t.normalizeTransferRows(S['GET /fuel-management/transfers'].rows);
  assert.equal(t.routeText(list[0]), 'T01 \u2192 FT01');
  const k = t.normalizeTransfer(S['POST /fuel-management/transfers (PINJAM_KE)'].rows);
  assert.equal(t.routeText(k), 'T01 \u2192 MPR');
  assert.equal(k.mitra_id, 1);
  const dr = t.normalizeTransfer(S['POST /fuel-management/transfers (PINJAM_DARI)'].rows);
  assert.equal(t.routeText(dr), 'QA1 \u2192 TDN01');
  const det = t.normalizeTransferDetail(S['GET /fuel-management/transfers/:id']);
  assert.equal(det.row.from_tank_kode, 'T01');
  assert.equal(det.row.to_tank_kode, 'FT01');
  assert.equal(det.events.length, 1);
});

test('form Ubah Transfer terisi dari respons BE asli (3 jenis)', async () => {
  const { t } = await load();
  const tanks = [{ id: 1, kode: 'T01' }, { id: 3, kode: 'FT01' }, { id: 7, kode: 'TDN01' }];
  const partners = [{ id: 1, kode: 'MPR' }, { id: 17, kode: 'QA1' }];
  const a = t.transferToForm(t.normalizeTransfer(S['GET /fuel-management/transfers/:id'].rows), { tanks, partners });
  assert.equal(a.from.kode, 'T01'); assert.equal(a.to.kode, 'FT01'); assert.equal(a.partner, null);
  const k = t.transferToForm(t.normalizeTransfer(S['POST /fuel-management/transfers (PINJAM_KE)'].rows), { tanks, partners });
  assert.equal(k.from.kode, 'T01'); assert.equal(k.to, null); assert.equal(k.partner.kode, 'MPR');
  const d = t.transferToForm(t.normalizeTransfer(S['POST /fuel-management/transfers (PINJAM_DARI)'].rows), { tanks, partners });
  assert.equal(d.to.kode, 'TDN01'); assert.equal(d.from, null); assert.equal(d.partner.kode, 'QA1');
  assert.equal(d.jumlah, '450,25');
  // round-trip: payload hasil form Ubah = field BE
  const p = t.toTransferPayload(d);
  assert.equal(p.tank_ke_id, 7); assert.equal(p.mitra_id, 17);
});

test('ringkasan mitra dari partner-summary BE asli: rows={mitra[],total_piutang,total_utang}', async () => {
  const { t } = await load();
  const s = t.normalizePartnerSummary(S['GET /fuel-management/transfers/partner-summary']);
  assert.equal(s.items.length, 4);
  const mpr = s.items.find((i) => i.kode === 'MPR');
  assert.equal(mpr.piutang, 100199.1);
  assert.equal(mpr.utang, 50);
  assert.equal(mpr.neto, 100149.1);
  assert.equal(s.totalPiutang, 100199.1);
  assert.equal(s.totalUtang, 500.25);
});

// Opsional: bila worktree BE ada, payload FE harus lolos validasi BE ASLI (FuelDispenseRules).
const BE_RULES = '/home/it_makkuragatama/mkg-team/workspaces/fleetmon-002/be/app/Services/FuelManagement/FuelDispenseRules.js';
test('payload FE lolos validateDispense/validateTransfer BE asli', { skip: !fs.existsSync(BE_RULES) }, async () => {
  const R = require(BE_RULES);
  const { d, t } = await load();
  const v = R.validateDispense(d.toDispensingPayload({ tanggal: '2026-12-02', jam: '07:30', equipment: { id: 1 }, tank: { id: 1 }, hm: '1.000', jumlah: '88,5', pekerjaan: 'Eksplorasi', catatan: '' }));
  assert.equal(v.hm_km, 1000);
  const b = t.EMPTY_TRANSFER_FORM('2026-12-03', '09:00');
  const T = { id: 1 }; const F = { id: 3 }; const M = { id: 1 };
  assert.equal(R.validateTransfer(t.toTransferPayload({ ...b, from: T, to: F, jumlah: '300' })).tank_ke_id, 3);
  assert.equal(R.validateTransfer(t.toTransferPayload({ ...b, jenis: 'PINJAM_KE', from: T, partner: M, jumlah: '200,1' })).mitra_id, 1);
  assert.equal(R.validateTransfer(t.toTransferPayload({ ...b, jenis: 'PINJAM_DARI', to: F, partner: M, jumlah: '450,25' }, { alasan: 'k' })).tank_ke_id, 3);
});
