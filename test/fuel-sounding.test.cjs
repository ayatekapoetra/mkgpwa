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
  return loadFile(`${V}/soundings/utils.js`);
}

// FIXTURE (bentuk kontrak PRD-FUEL-007 §4) — BUKAN respons BE asli. T2b mengganti dengan evidence/fuel-007/samples.json.
const DAY = { diagnostic: { error: false }, rows: {
  date_ops: '2026-12-05', toleransi_persen: 0.5, wajib_mulai: '2026-12-06', kunci_aktif: true,
  tanks: [
    { tank_id: 1, kode: 'T01', nama: 'Tangki 1', kapasitas_liter: 20000, metode: 'LINEAR', tera_per_cm: 50, stok_sistem: 10000, sounding_id: 7, tinggi_cm: 200.5, liter_sonding: 10025, status: 'OK' },
    { tank_id: 2, kode: 'T02', nama: 'Tangki 2', kapasitas_liter: 10000, metode: 'TABEL', calibrations: [{ cm: 0, liter: 0 }, { cm: 100, liter: 5000 }], stok_sistem: 4000, sounding_id: null, status: 'BELUM' },
    { tank_id: 3, kode: 'T03', nama: 'Tangki 3', kapasitas_liter: 5000, metode: null, stok_sistem: 1000, sounding_id: 9, liter_sonding: 1300, status: 'SELISIH' }
  ] } };

test('normalizeSoundingDay: baris, mode input, selisih, progres', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(DAY);
  assert.equal(d.tanks.length, 3);
  assert.equal(d.tanks[0].inputMode, 'cm');
  assert.equal(d.tanks[0].selisih, 25);
  assert.equal(d.tanks[0].toleransi, 100);
  assert.equal(d.tanks[1].inputMode, 'cm');
  assert.equal(d.tanks[1].status, 'BELUM');
  assert.equal(d.tanks[2].inputMode, 'liter');
  assert.equal(d.tanks[2].toleransi, 25);
  assert.equal(d.tanks[2].status, 'SELISIH');
  assert.equal(d.done, 2);
  const p = u.progressSummary(d, '2026-12-05');
  assert.equal(p.doneText, '2 dari 3 tangki sudah disonding');
  assert.equal(p.lockText, '1 tangki belum \u2192 transaksi 06-12-2026 terkunci');
});

test('toleransi = persen x kapasitas; status OK/SELISIH/BELUM', async () => {
  const u = await load();
  assert.equal(u.toleranceLiter(0.5, 20000), 100);
  assert.equal(u.computeStatus(100, 100), 'OK');
  assert.equal(u.computeStatus(-100.01, 100), 'SELISIH');
  assert.equal(u.computeStatus(null, 100), 'BELUM');
  assert.equal(u.computeSelisih(10025, 10000), 25);
  assert.equal(u.signedLiter(-30), '\u221230,00 L');
  assert.equal(u.signedLiter(25), '+25,00 L');
});

test('hari operasional WITA: 06.59 vs 07.00, default kemarin, buka tutup D+1 06.00', async () => {
  const u = await load();
  // 2026-12-06 06:59 WITA = 22:59Z 12-05 ; 07:00 WITA = 23:00Z
  assert.equal(u.operationalDay(new Date('2026-12-05T22:59:00Z')), '2026-12-05');
  assert.equal(u.operationalDay(new Date('2026-12-05T23:00:00Z')), '2026-12-06');
  assert.equal(u.defaultSoundingDate(new Date('2026-12-05T23:00:00Z')), '2026-12-05');
  assert.equal(u.canCloseDay('2026-12-05', new Date('2026-12-05T21:59:00Z')), false); // 05:59 D+1
  assert.equal(u.canCloseDay('2026-12-05', new Date('2026-12-05T22:00:00Z')), true); // 06:00 D+1
  assert.equal(u.canCloseDay('2026-12-06', new Date('2026-12-06T10:00:00Z')), false);
  assert.equal(u.addDays('2026-12-31', 1), '2027-01-01');
  assert.match(u.periodText('2026-12-05'), /07\.00 .* 06\.59 WITA/);
});

test('validasi input & payload: cm TABEL/LINEAR, liter tanpa tera, batas kapasitas +1%', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(DAY);
  const [t1, t2, t3] = d.tanks;
  assert.equal(u.previewLiters(t1, '200,5').liter, 10025);
  assert.equal(u.previewLiters(t2, '50').liter, 2500);
  assert.equal(u.validateSoundingInput(t1, ''), 'Isi tinggi (cm)');
  assert.equal(u.validateSoundingInput(t1, '-1'), 'Tidak boleh negatif');
  assert.equal(u.validateSoundingInput(t1, '200'), '');
  assert.equal(u.validateSoundingInput(t3, '5049'), '');
  assert.match(u.validateSoundingInput(t3, '5051'), /Melebihi kapasitas/);
  assert.equal(u.validateSoundingInput(t3, ''), 'Isi liter');
  assert.deepEqual(u.toSoundingPayload(t1, '200,5', '2026-12-05'), { tank_id: 1, date_ops: '2026-12-05', tinggi_cm: 200.5 });
  assert.deepEqual(u.toSoundingPayload(t3, '1300', '2026-12-05', { alasan: ' salah baca ' }), { tank_id: 3, date_ops: '2026-12-05', liter_sonding: 1300, alasan: 'salah baca' });
  assert.notEqual(u.validateReason(''), '');
  assert.equal(u.validateReason('salah baca'), '');
});

test('parseSondingLock: 422 SONDING_BELUM -> kotak kunci + tautan; error lain null', async () => {
  const u = await load();
  const err = { response: { status: 422, data: { code: 'SONDING_BELUM', tank_id: 3, date_ops: '2026-12-05', diagnostic: { error: true, message: 'x' } } } };
  const lock = u.parseSondingLock(err);
  assert.equal(lock.tankId, 3);
  assert.equal(lock.dateOps, '2026-12-05');
  assert.equal(u.lockMessage({ ...lock, kode: 'T03' }), 'Tangki T03 terkunci \u2014 sonding tutup 05-12-2026 belum diisi.');
  assert.equal(u.lockLink(lock), '/fuel-management/soundings?date_ops=2026-12-05&tank_id=3');
  assert.equal(u.lockAppliesTo(lock, [1, 3]), true);
  assert.equal(u.lockAppliesTo(lock, [1, 2]), false);
  assert.equal(u.parseSondingLock({ response: { status: 422, data: { code: 'LAIN' } } }), null);
  assert.equal(u.parseSondingLock({ response: { status: 500, data: { code: 'SONDING_BELUM' } } }), null);
  assert.equal(u.parseSondingLock(new Error('x')), null);
  // kode dari diagnostic juga diterima
  assert.equal(u.parseSondingLock({ response: { status: 422, data: { diagnostic: { code: 'SONDING_BELUM', tank_id: 2, date_ops: '2026-12-05' } } } }).tankId, 2);
});

test('normalizeRecap: matriks, kartu ringkasan, filter, nama file', async () => {
  const u = await load();
  const RECAP = { rows: {
    tanks: [{ tank_id: 1, kode: 'T01', kapasitas_liter: 20000, toleransi_liter: 100 }, { tank_id: 2, kode: 'T02', kapasitas_liter: 10000, toleransi_liter: 50 }],
    cells: [
      { date_ops: '2026-12-05', tank_id: 1, sounding_id: 7, liter_sonding: 10025, stok_sistem: 10000, selisih: 25, toleransi_liter: 100, status: 'OK' },
      { date_ops: '2026-12-05', tank_id: 2, sounding_id: 8, liter_sonding: 3900, stok_sistem: 4000, selisih: -100, toleransi_liter: 50, status: 'SELISIH' },
      { date_ops: '2026-12-04', tank_id: 1, status: 'BELUM' }
    ] } };
  const r = u.normalizeRecap(RECAP);
  assert.deepEqual(r.dates, ['2026-12-04', '2026-12-05']);
  assert.equal(u.recapCell(r, '2026-12-05', 2).selisih, -100);
  assert.equal(u.recapCell(r, '2026-12-04', 2), null);
  assert.deepEqual({ s: r.summary.sonding, ok: r.summary.ok, sel: r.summary.selisih, bel: r.summary.belum, pct: r.summary.okPercent }, { s: 2, ok: 1, sel: 1, bel: 1, pct: 50 });
  assert.equal(u.RECAP_CARDS(r.summary).length, 4);
  assert.notEqual(u.validateRecapFilter({ dari: '2026-12-05', sampai: '2026-12-01' }), '');
  assert.notEqual(u.validateRecapFilter({ dari: '2026-01-01', sampai: '2026-12-01' }), '');
  assert.equal(u.validateRecapFilter({ dari: '2026-12-01', sampai: '2026-12-05' }), '');
  assert.equal(u.recapFilename('2026-12-01', '2026-12-05'), 'Rekap-Sonding-2026-12-01_2026-12-05.xlsx');
});

test('pengaturan sonding: normalisasi, validasi, payload', async () => {
  const u = await load();
  const s = u.normalizeSettings({ rows: { sonding_toleransi_persen: '0.5', sonding_wajib_mulai: null, riwayat: [{ created_at: '2026-12-06', createdby: 'admin', kunci: 'sonding_toleransi_persen', nilai_lama: '0.5', nilai_baru: '0.4' }] } });
  assert.equal(s.toleransiPersen, 0.5);
  assert.equal(s.wajibMulai, '');
  assert.equal(s.riwayat.length, 1);
  assert.match(u.settingsSummary(s), /Kunci belum aktif/);
  assert.deepEqual(u.validateSettings({ toleransiPersen: '0,5', wajibMulai: '' }), {});
  assert.ok(u.validateSettings({ toleransiPersen: '', wajibMulai: '' }).toleransiPersen);
  assert.ok(u.validateSettings({ toleransiPersen: '0', wajibMulai: '' }).toleransiPersen);
  assert.deepEqual(u.toSettingsPayload({ toleransiPersen: '0,4', wajibMulai: '2026-12-06' }), { sonding_toleransi_persen: 0.4, sonding_wajib_mulai: '2026-12-06' });
  assert.equal(u.toSettingsPayload({ toleransiPersen: '0,5', wajibMulai: '' }).sonding_wajib_mulai, null);
});

test('integrasi file: rute, tab, API, form terkunci, Terima Solar tidak disentuh', () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  assert.match(read('src/app/(dashboard)/fuel-management/soundings/page.js'), /<FuelTransaksiTabs \/>/);
  assert.match(read('src/api/menu.js'), /"\/fuel-management\/soundings"/);
  const api = read('src/api/fuel-management.js');
  assert.match(api, /SOUNDING_BASE = '\/fuel-management\/soundings'/);
  assert.match(api, /format: 'xlsx'/);
  for (const f of ['dispensing/form.js', 'transfers/form.js']) {
    const s = read(`${V}/${f}`);
    assert.match(s, /SoundingLockBox/, f);
    assert.match(s, /disabled=\{saving \|\| !canSave \|\| locked\}/, f);
  }
  assert.ok(!/sounding/i.test(read(`${V}/receipts/form.js`)), 'Terima Solar tidak boleh disentuh');
  assert.match(read(`${V}/master/index.js`), /SoundingSettingsCard/);
});
