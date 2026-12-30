// FUEL-ACC-001: helper form Invoice Masukan jenis PEMBELIAN_BBM (utils invoice-eksternal).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
async function loadUtils() {
  const file = 'src/views/accounting/invoice-eksternal/utils.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (n) => (n === 'moment' ? require(path.join(root, 'node_modules/moment')) : require(n)));
  return mod.exports;
}

// Bentuk respons GET /ap-ext/invoices/fuel-candidates.
const receipt = (id, over = {}) => ({
  id, nomor: `TR-2702-000${id}`, tanggal: `2027-02-0${id}`, po: { id: 4, nomor: '5142-270201' }, tank_kode: 'T01', cabang: 'Kolonodale', verify_seq: 1,
  liter_surat_jalan: '5000.00', liter_masuk: '4975.68', liter_tagih: '4990.68', total_per_liter: '23600.00', total: '117780048.00',
  dpp: '106900465.42', ppn: '10975403.64', pph22: '0.00', pph23: '95821.06', accrual: '106900465.41', ...over
});
const group = { key: '3|343', bisnis_id: 3, pemasok: { id: 343, kode: 'SP1', nama: 'PT Pemasok BBM' }, pemasok_pajak: { jenis: 'BADAN', npwp: '0123456789012345', nik: null }, top_hari: 7, receipts: [receipt(1), receipt(2)] };
const blank = { jenis: 'PEMBELIAN_BBM', uraian: '', top_hari: '', due_date: '', receipts: [], fuel_info: null, tagihan: '', ppn_rp_override: '', pph22_rp_override: '', pph_rp_override: '', variance_reason: '', no_invoice_vendor: 'INV-9', tgl_invoice: '2027-02-05', tgl_terima: '', no_faktur_pajak: '', tgl_faktur_pajak: '' };

test('pilih penerimaan: tempo dan data pajak dari kelompok pemasok, uraian dari nomor PO', async () => {
  const u = await loadUtils();
  assert.equal(u.JENIS_LABELS.PEMBELIAN_BBM, 'Pembelian BBM');
  const v = u.fuelHeaderFromPick(blank, group, group.receipts, 'MTK');
  assert.deepEqual([v.bisnis_id, v.top_hari, v.pemasok_jenis, v.pemasok_npwp, v.uraian], ['3', '7', 'BADAN', '0123456789012345', 'Pembelian solar PO 5142-270201']);
  assert.equal(v.fuel_info.bisnis_label, 'MTK');
});

test('ubah pilihan: angka tagihan dikosongkan; isian lain tetap bila pemasok sama', async () => {
  const u = await loadUtils();
  const v = { ...u.fuelHeaderFromPick(blank, group, group.receipts), top_hari: '14', pemasok_npwp: '999', uraian: 'Tagihan Februari', tagihan: '100', variance_reason: 'beda harga ongkos' };
  const same = u.fuelHeaderFromPick(v, group, [group.receipts[0]]);
  assert.deepEqual([same.top_hari, same.pemasok_npwp, same.uraian, same.tagihan, same.variance_reason], ['14', '999', 'Tagihan Februari', '', '']);
  const other = u.fuelHeaderFromPick(v, { ...group, key: '3|704', pemasok: { id: 704, nama: 'Lain' }, pemasok_pajak: {}, top_hari: 0 }, [receipt(3)]);
  assert.deepEqual([other.top_hari, other.pemasok_npwp], ['0', '']);
});

test('payload: hanya id penerimaan dan angka yang diketik; PT, pemasok, baris tidak dikirim', async () => {
  const u = await loadUtils();
  const v = { ...u.fuelHeaderFromPick(blank, group, group.receipts), tagihan: '235560000', ppn_rp_override: '' };
  const body = u.payloadFromForm(v);
  assert.deepEqual(body.receipt_ids, [1, 2]);
  assert.equal(body.tagihan, '235560000');
  assert.equal(body.ppn_rp_override, null);
  assert.equal(body.top_hari, 7);
  for (const key of ['receipts', 'fuel_info', 'lines', 'bisnis_id', 'pemasok_id', 'ap_coa_id', 'partner_id', 'pph_type']) assert.equal(key in body, false, key);
});

test('jenis lain tidak ikut mengirim isian BBM', async () => {
  const u = await loadUtils();
  const body = u.payloadFromForm({ ...u.fuelHeaderFromPick(blank, group, group.receipts), jenis: 'SEWA_DT', lines: [u.emptyLine()] });
  for (const key of ['receipts', 'fuel_info', 'tagihan', 'pph22_rp_override', 'pph_rp_override']) assert.equal(key in body, false, key);
});

test('edit draf: angka sama dengan hitungan PO dikosongkan, yang beda tetap terisi', async () => {
  const u = await loadUtils();
  const f = u.formFromInvoice({
    jenis: 'PEMBELIAN_BBM', bisnis: { id: 3, kode: 'MTK', nama: 'PT MTK' }, pemasok: group.pemasok, pemasok_pajak: { jenis: 'BADAN', npwp: '0123456789012345', nik: null },
    netto_bayar: '117790048.00', ppn_rp: '10975403.64', ppn_calculated: '10975403.64', pph22_rp: '0.00', pph_rp: '95821.06', pph_type: 'PPH23', variance_reason: 'beda pembulatan pemasok',
    calculated: { dpp: '106900465.42', ppn: '10975403.64', pph22: '0.00', pph23: '95821.06', total: '117780048.00' },
    lines: [{ id: 1, coa_id: 9, fuel_receipt: receipt(1) }],
  });
  assert.deepEqual([f.tagihan, f.ppn_rp_override, f.pph22_rp_override, f.pph_rp_override], ['117790048', '', '', '']);
  assert.equal(f.variance_reason, 'beda pembulatan pemasok');
  assert.deepEqual(f.receipts.map((r) => r.id), [1]);
  assert.equal(u.fuelGroupKey(f.fuel_info), '3|343');
});

test('pemilih saat edit: penerimaan milik draf ikut tampil tanpa dobel; total per sen', async () => {
  const u = await loadUtils();
  const own = [receipt(1)];
  const info = { bisnis_id: 3, pemasok: group.pemasok };
  const groups = u.fuelGroupsForPicker([{ ...group, receipts: [receipt(2)] }, { ...group, key: '3|704', pemasok: { id: 704 } }], own, info);
  assert.deepEqual(groups.map((g) => g.key), ['3|343', '3|704']);
  assert.deepEqual(groups[0].receipts.map((r) => r.id), [1, 2]);
  assert.deepEqual(u.fuelGroupsForPicker([], own, info)[0].receipts.map((r) => r.id), [1]);
  assert.equal(u.fuelGroupsForPicker([group]).length, 1);
  assert.deepEqual(u.fuelTotals([receipt(1, { total: '0.10' }), receipt(2, { total: '0.20' })]), { liter: 9981.36, total: 0.3 });
});
