const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadUtils() {
  const file = 'src/views/operational/daily-activity/utils.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

// Kasus nyata: Raisman tercatat di MTK (834) dan MKG (1990) dengan KTP & HP sama.
const raismanMtk = { id: 834, bisnis_id: 3, nama: 'Raisman', phone: '081344682334', ktp: '7310052410900001', aktif: 'Y', section: 'driver' };
const raismanMkg = { id: 1990, bisnis_id: 1, nama: 'Raisman', phone: '081344682334', ktp: '7310052410900001', aktif: 'Y', section: 'driver' };
const budi = { id: 10, nama: 'Budi', ktp: '7310000000000002', aktif: 'Y', section: 'operator' };
const ids = (rows) => rows.map((row) => row.id);

test('Daily Activity: operator unik per KTP — catatan terbaru yang tampil', async () => {
  const { uniqueOperatorsByKtp } = await loadUtils();
  assert.deepEqual(ids(uniqueOperatorsByKtp([budi, raismanMtk, raismanMkg])), [10, 1990]);
  // Format KTP berbeda (spasi/titik) tetap dianggap sama.
  assert.deepEqual(ids(uniqueOperatorsByKtp([{ ...raismanMtk, ktp: '7310 0524 1090 0001' }, raismanMkg])), [1990]);
});

test('Daily Activity: catatan yang sudah dipakai di form (edit) dipertahankan', async () => {
  const { uniqueOperatorsByKtp } = await loadUtils();
  assert.deepEqual(ids(uniqueOperatorsByKtp([budi, raismanMtk, raismanMkg], ['834'])), [10, 834]);
  // Data lama yang memakai kedua catatan: keduanya tetap tampil agar nilai tersimpan tidak hilang.
  assert.deepEqual(ids(uniqueOperatorsByKtp([raismanMtk, raismanMkg], ['834', '1990'])), [834, 1990]);
});

test('Daily Activity: hanya aktif = Y; tanpa KTP tidak digabung', async () => {
  const { uniqueOperatorsByKtp } = await loadUtils();
  const nonaktif = { ...raismanMkg, aktif: 'N' };
  assert.deepEqual(ids(uniqueOperatorsByKtp([raismanMtk, nonaktif])), [834]);
  // Nonaktif yang sudah tersimpan di form tetap tampil.
  assert.deepEqual(ids(uniqueOperatorsByKtp([raismanMtk, nonaktif], ['1990'])), [1990]);
  const tanpaKtp = [{ id: 1, nama: 'A', ktp: '-', aktif: 'Y' }, { id: 2, nama: 'A', ktp: null, aktif: 'Y' }];
  assert.deepEqual(ids(uniqueOperatorsByKtp(tanpaKtp)), [1, 2]);
});
