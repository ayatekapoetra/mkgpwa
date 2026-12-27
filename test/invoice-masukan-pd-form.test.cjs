// PRD-APEXT-002: helper form Invoice Masukan jenis PENGAJUAN_DANA (utils invoice-eksternal).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadUtils() {
  const file = 'src/views/accounting/invoice-eksternal/utils.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const req = (name) => (name === 'moment' ? require(path.join(root, 'node_modules/moment')) : require(name));
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}

// Bentuk respons GET /ap-ext/invoices/pd-candidates (faktur 14684, local_mrt_v2).
const candidate = {
  faktur: { id: 14684, kdfb: '261103SUP026300125', grandtotal: '9178590.00', sisa: '9178590.00', date_faktur: '2026-11-03' },
  pd: { id: 10164, kode: 'PD-261102MKG00003', narasi: 'Pengajuan Pembelian APD Site TBM', tanggal: '2026-11-02', division_code: null },
  pemasok: { id: 263, kode: 'SP251', nama: 'PT. Canne Berniaga Berkah', kategori: 'SPAREPART', top_hari: 0 },
  rekening: { id: 5, nm_bank: 'BCA', no_rekening: '123', an: 'PT Canne' },
  bisnis_id: 1, cabang_id: 6, dpp: '8269000.00', ppn: '909590.00', gross: '9178590.00', ppn_rate: '11.00',
  ap_coa: { id: 371, kode: '200.1.6', alias: '21002', nama: 'Utang Sparepart' },
  lines: [{ coa_id: 73, uraian: 'APD Site TBM', satuan: 'UNIT', satuan_asal: 'karton', qty: '1', harga: '8269000.00', kena_ppn: 'Y', kena_pph: 'Y' }],
};

test('pilih faktur PD → PT/cabang/akun hutang/TOP dari PD, baris dari item PD, PPN dari PD', async () => {
  const u = await loadUtils();
  assert.equal(u.JENIS_LABELS.PENGAJUAN_DANA, 'Pengajuan Dana');
  assert.equal(u.isFundJenis('PENGAJUAN_DANA'), true);
  const v = u.fundHeaderFromCandidate({ jenis: 'PENGAJUAN_DANA', ppn_rate: '11.00', uraian: '' }, candidate, 'MKG — PT MKG');
  assert.equal(v.faktur_id, '14684');
  assert.equal(v.bisnis_id, '1');
  assert.equal(v.cabang_id, '6');
  assert.equal(v.ap_coa_id, '371');
  assert.equal(v.top_hari, '0');
  assert.equal(v.is_ppn, 'Y');
  assert.equal(v.uraian, 'Pengajuan Pembelian APD Site TBM');
  assert.equal(v.fund_info.pd.kode, 'PD-261102MKG00003');
  assert.equal(v.fund_info.dpp, '8269000.00');
  assert.deepEqual(v.lines.map((l) => [l.coa_id, l.satuan, l.satuan_asal, l.qty, l.harga, l.kena_ppn]), [['73', 'UNIT', 'karton', '1', '8269000', 'Y']]);
});

test('payload PENGAJUAN_DANA: faktur_id + data pajak pemasok; tanpa mitra, unit, HM, satuan_asal', async () => {
  const u = await loadUtils();
  const v = u.fundHeaderFromCandidate({ jenis: 'PENGAJUAN_DANA', ppn_rate: '11.00', uraian: '', no_invoice_vendor: 'INV-1', tgl_invoice: '2026-12-20', pph_type: 'PPH23', pemasok_jenis: 'BADAN', pemasok_npwp: '0123456789012345', pemasok_nik: '' }, candidate);
  const body = u.payloadFromForm(v);
  assert.equal(body.jenis, 'PENGAJUAN_DANA');
  assert.equal(body.faktur_id, '14684');
  assert.equal(body.pemasok_jenis, 'BADAN');
  assert.equal(body.pemasok_npwp, '0123456789012345');
  assert.equal(body.pemasok_nik, null);
  for (const key of ['partner_id', 'partner_rekening_id', 'periode_awal', 'fund_info', 'purchase_lines']) assert.equal(key in body, false, key);
  assert.deepEqual(Object.keys(body.lines[0]).sort(), ['coa_id', 'harga', 'kena_pph', 'kena_ppn', 'qty', 'satuan', 'uraian']);
});

test('Ganti PD → faktur, PT, akun, baris dikosongkan', async () => {
  const u = await loadUtils();
  const v = u.fundHeaderFromCandidate(u.fundHeaderFromCandidate({ jenis: 'PENGAJUAN_DANA' }, candidate), null);
  assert.equal(v.faktur_id, '');
  assert.equal(v.bisnis_id, '');
  assert.equal(v.ap_coa_id, '');
  assert.equal(v.fund_info, null);
  assert.equal(v.lines.length, 1);
});

test('edit draf: data pajak & info PD dari detail invoice', async () => {
  const u = await loadUtils();
  const f = u.formFromInvoice({
    jenis: 'PENGAJUAN_DANA', bisnis: { id: 1, kode: 'MKG', nama: 'PT MKG' }, cabang: { id: 6, nama: 'TBM' }, faktur: { id: 14684, kdfb: 'X' },
    pd: { id: 10164, kode: 'PD-261102MKG00003', dpp: '8269000.00', gross: '9178590.00' }, pemasok: { id: 263, kode: 'SP251', nama: 'Canne' },
    pemasok_pajak: { jenis: 'PERSEORANGAN', npwp: null, nik: '1234567890123456' }, lines: [{ coa_id: 73, uraian: 'APD', satuan: 'UNIT', qty: '1', harga: '8269000' }],
  });
  assert.equal(f.faktur_id, '14684');
  assert.equal(f.pemasok_jenis, 'PERSEORANGAN');
  assert.equal(f.pemasok_nik, '1234567890123456');
  assert.equal(f.fund_info.pd.kode, 'PD-261102MKG00003');
  assert.equal(f.fund_info.bisnis_label, 'MKG — PT MKG');
  assert.equal(f.lines[0].coa_id, '73');
});
