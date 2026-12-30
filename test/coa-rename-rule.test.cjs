const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { transform } = require('next/dist/build/swc');

// Aturan ganti nama COA di form /coa/:id (cermin be CoaMasterService.renamePlan).
const rule = (async () => {
  const file = path.resolve(__dirname, '../src/views/master/coa/renameRule.js');
  const { code } = await transform(fs.readFileSync(file, 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
})();

const coa = { coa_name: 'Biaya Sewa Peralatan', alias: '51109', keu_mapping_status: 'VALID', keu_coa_name: 'Beban Sewa Peralatan', sibling_mappings: [] };
const base = { isEdit: true, integrated: true, coa, values: { coa_name: coa.coa_name, alias: '51109' } };

test('tambah COA, unit belum terhubung, atau tim akuntansi saja: tidak ada aturan ganti nama', async () => {
  const { coaRenameState } = await rule;
  const none = { locked: false, reason: null, notice: null };
  assert.deepEqual(coaRenameState({ ...base, isEdit: false }), none);
  assert.deepEqual(coaRenameState({ ...base, integrated: false, values: { coa_name: 'Baru', alias: '' } }), none);
  assert.deepEqual(coaRenameState({ ...base, keuOnly: true, values: { coa_name: coa.coa_name, alias: '' } }), none);
});

test('belum dipetakan, pemetaan bermasalah, atau akun mkgkeu dipakai bersama → nama dikunci', async () => {
  const { coaRenameState } = await rule;
  assert.match(coaRenameState({ ...base, values: { coa_name: 'Baru', alias: ' ' } }).reason, /belum dipetakan/);
  const bad = coaRenameState({ ...base, coa: { ...coa, keu_mapping_status: 'TIPE_BEDA' }, statusLabel: 'Tipe tidak sesuai' });
  assert.equal(bad.locked, true);
  assert.match(bad.reason, /bermasalah \(Tipe tidak sesuai\)/);
  const shared = coaRenameState({ ...base, coa: { ...coa, sibling_mappings: [{ id: 2, kode: '500.45', coa_name: 'Beban OAT' }] } });
  assert.match(shared.reason, /juga dipakai COA lain/);
});

test('pemetaan valid: nama mkgkeu ikut diganti, tanpa notice bila nama sama', async () => {
  const { coaRenameState } = await rule;
  assert.deepEqual(coaRenameState(base), { locked: false, reason: null, notice: null });
  assert.equal(
    coaRenameState({ ...base, values: { coa_name: 'Beban Sewa Alat Berat', alias: '51109' } }).notice,
    'Nama akun mkgkeu 51109 "Beban Sewa Peralatan" juga akan diganti menjadi "Beban Sewa Alat Berat".'
  );
  assert.equal(coaRenameState({ ...base, values: { coa_name: 'Beban Sewa Peralatan', alias: '51109' } }).notice, null);
});

test('memetakan dan mengganti nama sekaligus: boleh, nama mkgkeu tujuan ikut diganti', async () => {
  const { coaRenameState } = await rule;
  const unmapped = { ...coa, alias: null, keu_mapping_status: 'KOSONG', keu_coa_name: null };
  const s = coaRenameState({ ...base, coa: unmapped, values: { coa_name: 'Beban Sewa Alat', alias: '51110' } });
  assert.equal(s.locked, false);
  assert.equal(s.notice, 'Nama akun mkgkeu 51110 juga akan diganti menjadi "Beban Sewa Alat".');
});
