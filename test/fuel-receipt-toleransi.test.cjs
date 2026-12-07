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
  return { rc: await loadFile(`${V}/receipts/utils.js`), st: await loadFile(`${V}/soundings/utils.js`) };
}

// Fixture = samples.json BE FUEL-009 (SHA BE 1aae88f), byte-identik.
const S = JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/fuel-009-be-samples.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const K3 = 'GET /fuel-management/receipts/:id (data nyata TR-2612-0003, MENUNGGU; persen = setting aktif)';
const K2 = 'GET /fuel-management/receipts/:id (data nyata TR-2612-0002, TERVERIFIKASI data lama: kolom NULL dibaca 0.3)';

test('FUEL-009 AC-09: TR-2612-0003 tampil 2 baris toleransi dengan rumus', async () => {
  const { rc } = await load();
  const r = rc.normalizeReceiptDetail(S[K3]).receipt;
  assert.equal(r.tampil_toleransi, true);
  const t = rc.toleransiRows(r);
  assert.equal(t.toleransiLabel, 'Toleransi 0,3% \u00d7 SJ');
  assert.equal(t.toleransi, '30,00 L');
  assert.equal(t.tambahan, '58,80 L (9.911,20 + 30,00 + 58,80 = 10.000,00 L)');
});

test('FUEL-009 AC-09: dalam toleransi (9.986,40), false, dan field undefined -> tidak ada baris', async () => {
  const { rc } = await load();
  const r2 = rc.normalizeReceiptDetail(S[K2]).receipt;
  assert.equal(r2.tampil_toleransi, false);
  assert.equal(rc.toleransiRows(r2), null);
  const old = rc.normalizeReceipt({ id: 1, nomor: 'TR-1', qty_surat_jalan: '10000', total_masuk: '9995.16' });
  assert.equal(old.tampil_toleransi, false);
  assert.equal(rc.toleransiRows(old), null);
  assert.equal(rc.toleransiRows(undefined), null);
  assert.equal(rc.toleransiRows({ tampil_toleransi: 'true' }), null);
});

test('FUEL-009 AC-10: label BAST aktual + toleransi memakai bast_jumlah_aktual; opsi surat jalan tetap', async () => {
  const { rc } = await load();
  const r = rc.normalizeReceiptDetail(S[K3]).receipt;
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[0], r), 'Sesuai aktual + toleransi (9.941,20 L)');
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[1], r), 'Sesuai qty surat jalan (10.000,00 L)');
  // BE belum mengirim field -> jatuh ke total_masuk
  const old = rc.normalizeReceipt({ id: 1, qty_surat_jalan: '10000', total_masuk: '9995.16' });
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[0], old), 'Sesuai aktual + toleransi (9.995,16 L)');
});

test('FUEL-009 AC-10: pengaturan penerimaan_toleransi_persen — baca, default 0,3, payload PUT, validasi 0-5', async () => {
  const { st } = await load();
  const s = st.normalizeSettings(S['GET /fuel-management/settings/sounding']);
  assert.equal(s.penerimaanToleransiPersen, 0.3);
  assert.equal(st.normalizeSettings({ rows: { toleransi_persen: 0.5 } }).penerimaanToleransiPersen, 0.3);
  assert.deepEqual(st.toSettingsPayload({ toleransiPersen: '0,5', wajibMulai: '', penerimaanPersen: '0,25' }), {
    toleransi_persen: 0.5, penerimaan_toleransi_persen: 0.25, wajib_mulai: null
  });
  const v = (p) => st.validateSettings({ toleransiPersen: '0,5', wajibMulai: '', penerimaanPersen: p });
  assert.deepEqual(v('0'), {});
  assert.deepEqual(v('0,3'), {});
  assert.deepEqual(v('5'), {});
  assert.ok(v('5,01').penerimaanPersen);
  assert.ok(v('-0,1').penerimaanPersen);
  assert.ok(v('abc').penerimaanPersen);
  assert.ok(v('').penerimaanPersen);
  assert.ok(v('0,123').penerimaanPersen);
  // kompatibel: pemanggil lama tanpa field tidak kena validasi
  assert.deepEqual(st.validateSettings({ toleransiPersen: '0,5', wajibMulai: '' }), {});
  assert.match(st.describeChange({ penerimaan_toleransi_persen: 0.3 }, { penerimaan_toleransi_persen: 0.4 }), /Toleransi penerimaan \(%\): 0.3 \u2192 0.4/);
});

test('FUEL-009: error 422 pengaturan (meniru Promise.reject(body)) terbaca per kolom', async () => {
  const { st } = await load();
  const body = S['PUT /fuel-management/settings/sounding {penerimaan_toleransi_persen:5.01} (422)'];
  const fe = st.settingsErrors(body);
  assert.equal(fe.penerimaanPersen, 'Toleransi penerimaan harus 0 s/d 5 (%)');
  assert.equal(fe.toleransiPersen, '');
  assert.equal(st.settingsErrors({ diagnostic: { errors: {} } }).penerimaanPersen, undefined);
});

test('FUEL-009: UI terpasang (detail, kartu pengaturan); form.js Terima Solar tidak menyebut toleransi', () => {
  const d = read(`${V}/receipts/detail.js`);
  assert.match(d, /toleransiRows\(r\)/);
  assert.match(d, /Tambahan diperlukan/);
  assert.match(d, /color="warning\.main"/);
  const c = read(`${V}/soundings/settings-card.js`);
  assert.match(c, /Toleransi penerimaan \(%\)/);
  assert.match(c, /Dari qty surat jalan; dikunci per penerimaan saat diverifikasi/);
  assert.doesNotMatch(read(`${V}/receipts/form.js`), /toleransi/i);
});

test('FUEL-009 T2b: fallback bast_jumlah_aktual — null/undefined -> total_masuk; nilai 0 tetap 0', async () => {
  const { rc } = await load();
  const base = { id: 1, qty_surat_jalan: '10000', total_masuk: '9995.16' };
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[0], rc.normalizeReceipt({ ...base, bast_jumlah_aktual: null })), 'Sesuai aktual + toleransi (9.995,16 L)');
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[0], rc.normalizeReceipt({ ...base, bast_jumlah_aktual: 0 })), 'Sesuai aktual + toleransi (0,00 L)');
  assert.equal(rc.bastLabel(rc.BAST_OPTIONS[0], rc.normalizeReceipt({ ...base, bast_jumlah_aktual: 9941.2 })), 'Sesuai aktual + toleransi (9.941,20 L)');
});

test('FUEL-009 T2b: kontrak asli — tampil_toleransi boolean, 9 field sama di detail dan bast-data, PUT sukses', async () => {
  const { rc, st } = await load();
  const t = rc.normalizeReceiptDetail(S['GET /fuel-management/receipts/:id (TERVERIFIKASI, kekurangan > toleransi: tampil_toleransi=true)']).receipt;
  assert.equal(t.tampil_toleransi, true);
  assert.equal(rc.toleransiRows(t).tambahan, '20,00 L (9.950,00 + 30,00 + 20,00 = 10.000,00 L)');
  const f = rc.normalizeReceiptDetail(S['GET /fuel-management/receipts/:id (TERVERIFIKASI, kekurangan <= toleransi: tampil_toleransi=false)']).receipt;
  assert.equal(f.tampil_toleransi, false);
  assert.equal(rc.toleransiRows(f), null);
  assert.equal(f.bast_jumlah_aktual, 10000);
  const keys = ['toleransi_persen', 'toleransi_liter', 'hasil_sonding_liter', 'tampil_toleransi', 'tambahan_diperlukan_liter', 'susut_liter', 'susut_pct', 'bast_jumlah_aktual', 'bast_jumlah_order'];
  for (const k of ['aktual', 'order']) {
    const b = S[Object.keys(S).find((x) => x.includes(`format=json&dasar=${k}`))].rows.bast;
    for (const key of keys) assert.ok(key in b, `${k}: ${key}`);
  }
  const put = st.normalizeSettings(S['PUT /fuel-management/settings/sounding {penerimaan_toleransi_persen:0.5, alasan}']);
  assert.equal(put.penerimaanToleransiPersen, 0.5);
  assert.equal(put.toleransiPersen, 0.3);
});
