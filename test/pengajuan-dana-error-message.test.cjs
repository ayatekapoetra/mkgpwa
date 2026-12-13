const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The helper only uses `export const` / `export function`, so a plain rewrite is enough to load it.
function load() {
  const file = path.join(__dirname, '../src/views/accounting/pengajuan-dana/error-message.js');
  const source = fs.readFileSync(file, 'utf8').replace(/^export (const|function) (\w+)/gm, (_, kind, name) => `${kind} ${name}`);
  const names = [...fs.readFileSync(file, 'utf8').matchAll(/^export (?:const|function) (\w+)/gm)].map((match) => match[1]);
  const context = { module: { exports: {} } };
  vm.runInNewContext(`${source}\nmodule.exports = { ${names.join(', ')} };`, context, { filename: file });
  return context.module.exports;
}

const { describePengajuanDanaError, PD_ERROR_TOAST_MS } = load();

test('PD_V4_POLICY_UNAVAILABLE dijelaskan dengan penyebab, langkah, detail teknis, dan kode', () => {
  const result = describePengajuanDanaError(
    {
      success: false,
      code: 'PD_V4_POLICY_UNAVAILABLE',
      message: 'Gagal verify pengajuan dana',
      error:
        'Aturan akunting Pengajuan Dana tidak dapat diambil dari mkgkeu (ACCOUNTING_REQUEST_FAILED). Pastikan mkgkeu berjalan dan ACCOUNTING_API_URL / ACCOUNTING_INTERNAL_SERVICE_TOKEN benar.'
    },
    'Gagal memverifikasi pengajuan'
  );
  assert.equal(result.title, 'Aplikasi Akunting (mkgkeu) tidak dapat dihubungi');
  assert.match(result.message, /tidak ada data yang berubah/);
  assert.match(result.message, /Coba lagi beberapa saat/);
  assert.match(result.message, /Detail teknis: Aturan akunting Pengajuan Dana tidak dapat diambil dari mkgkeu \(ACCOUNTING_REQUEST_FAILED\)/);
  assert.match(result.message, /Kode: PD_V4_POLICY_UNAVAILABLE$/);
  assert.ok(PD_ERROR_TOAST_MS > 5000);
});

test('kode Builder yang dikenal tidak mengulang kode sebagai detail teknis', () => {
  const result = describePengajuanDanaError({ code: 'PD_WALLET_REQUIRED', message: 'Gagal verify pengajuan dana', error: 'PD_WALLET_REQUIRED' });
  assert.equal(result.title, 'Sumber dana belum dipilih');
  assert.doesNotMatch(result.message, /Detail teknis/);
  assert.match(result.message, /Kode: PD_WALLET_REQUIRED/);
});

test('kode tidak dikenal tetap menampilkan penyebab dari server dan kodenya', () => {
  const result = describePengajuanDanaError({ code: 'PD_INVOICE_TOTAL_MISMATCH', message: 'Gagal verify pengajuan dana', error: 'Total faktur tidak sama' });
  assert.equal(result.title, 'Gagal verify pengajuan dana');
  assert.equal(result.message, 'Total faktur tidak sama\nKode: PD_INVOICE_TOTAL_MISMATCH');
});

test('error tanpa kode/penyebab (timeout jaringan) memakai judul aksi dan pesan apa adanya', () => {
  const result = describePengajuanDanaError(new Error('Mohon menunggu sejenak!'), 'Gagal memverifikasi pengajuan');
  assert.equal(result.title, 'Gagal memverifikasi pengajuan');
  assert.equal(result.message, 'Mohon menunggu sejenak!');
  assert.equal(result.code, null);
});

test('error kosong tetap memberi pesan yang bisa ditindaklanjuti', () => {
  const result = describePengajuanDanaError(undefined);
  assert.equal(result.title, 'Gagal memproses aksi');
  assert.match(result.message, /hubungi tim IT/);
});
