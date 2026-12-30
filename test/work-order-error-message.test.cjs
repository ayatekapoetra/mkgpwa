const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The helper only uses `export const` / `export function`, so a plain rewrite is enough to load it.
function load() {
  const file = path.join(__dirname, '../src/views/maintenance/work-order/error-message.js');
  const raw = fs.readFileSync(file, 'utf8');
  const source = raw.replace(/^export (const|function) (\w+)/gm, (_, kind, name) => `${kind} ${name}`);
  const names = [...raw.matchAll(/^export (?:const|function) (\w+)/gm)].map((match) => match[1]);
  const context = { module: { exports: {} } };
  vm.runInNewContext(`${source}\nmodule.exports = { ${names.join(', ')} };`, context, { filename: file });
  return context.module.exports;
}

const { describeWorkOrderError, WO_ERROR_TOAST_MS } = load();

test('body respons yang di-reject interceptor axios: pesan server tampil, bukan fallback', () => {
  const result = describeWorkOrderError(
    {
      diagnostic: {
        ver: 3,
        error: true,
        message: 'Status belum tersimpan: breakdown unit DT 872 di Daily Activity tidak dapat ditutup. Waktu selesai diperbaiki (30-12-2026 17:00) lebih awal dari waktu breakdown (30-12-2026 17:42).',
        code: 'READY_BEFORE_BREAKDOWN',
        detail: null
      },
      rows: null
    },
    'Gagal update status'
  );
  assert.equal(result.title, 'Gagal update status');
  assert.match(result.message, /breakdown unit DT 872/);
  assert.match(result.message, /Kode: READY_BEFORE_BREAKDOWN$/);
  assert.doesNotMatch(result.message, /Detail teknis/);
  assert.equal(result.code, 'READY_BEFORE_BREAKDOWN');
});

test('error sistem menampilkan detail teknis dan kode untuk tim IT', () => {
  const result = describeWorkOrderError(
    { diagnostic: { message: 'Terjadi kesalahan sistem; tidak ada perubahan yang tersimpan.', code: 'WO_SYSTEM_ERROR', detail: 'ER_BAD_FIELD_ERROR: Unknown column' } },
    'Gagal update status'
  );
  assert.equal(
    result.message,
    'Terjadi kesalahan sistem; tidak ada perubahan yang tersimpan.\n\nDetail teknis: ER_BAD_FIELD_ERROR: Unknown column\nKode: WO_SYSTEM_ERROR'
  );
});

test('bentuk AxiosError lama (error.response.data.diagnostic) tetap terbaca', () => {
  const result = describeWorkOrderError({ response: { data: { diagnostic: { message: 'Work order tidak ditemukan' } } } }, 'Gagal update status');
  assert.equal(result.message, 'Work order tidak ditemukan');
  assert.equal(result.code, null);
});

test('gangguan jaringan diterjemahkan, offline & timeout memakai pesan interceptor', () => {
  assert.match(describeWorkOrderError({ message: 'Network Error', isAxiosError: true }, 'Gagal update status').message, /Tidak dapat terhubung ke server/);
  assert.equal(describeWorkOrderError(new Error('Fitur ini memerlukan koneksi internet'), 'X').message, 'Fitur ini memerlukan koneksi internet');
});

test('tanpa pesan apa pun tetap memberi langkah, bukan hanya judul', () => {
  const result = describeWorkOrderError({ rows: null }, 'Gagal update status');
  assert.equal(result.title, 'Gagal update status');
  assert.match(result.message, /perubahan belum tersimpan/);
  assert.ok(WO_ERROR_TOAST_MS >= 10000);
});
