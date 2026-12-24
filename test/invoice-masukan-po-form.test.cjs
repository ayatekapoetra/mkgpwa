// PRD-P2PAP-001 Tahap 1: helper form Invoice Masukan jenis PEMBELIAN_PO (utils invoice-eksternal).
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

const candidate = {
  po_id: 14187, kdpo: '51044-2605814', faktur_id: 15306, kdfb: '261202SUP063600001', ppn_rate: '11.00',
  items: [
    { poitem_id: 30480, nama: 'Zinc Chromate', kode_barang: 'C17', satuan: 'kaleng', qty_po: '3.000', qty_invoiceable: '3.000', harga_po: '310000.000000', harga_default: '310000.000' },
    { poitem_id: 30481, nama: 'Thinner', kode_barang: 'T01', satuan: 'liter', qty_po: '2.000', qty_invoiceable: '0.000', harga_po: '50000.000000', harga_default: '50000.000' },
  ],
};

test('pilih PO → baris dari item PO; item tanpa sisa qty tidak dipilih; PPN dari PO', async () => {
  const u = await loadUtils();
  const next = u.purchaseHeaderFromCandidate({ ppn_rate: '11.00', uraian: '' }, candidate);
  assert.equal(next.po_id, '14187');
  assert.equal(next.faktur_id, '15306');
  assert.equal(next.is_ppn, 'Y');
  assert.equal(next.uraian, 'Invoice PO 51044-2605814');
  assert.deepEqual(next.purchase_lines.map((l) => [l.poitem_id, l.selected, l.qty, l.harga]), [['30480', true, '3', '310000'], ['30481', false, '', '50000']]);
});

test('payload PEMBELIAN_PO: hanya field pemasok/PO, baris terpilih {poitem_id, qty, harga}', async () => {
  const u = await loadUtils();
  const values = {
    ...u.purchaseHeaderFromCandidate({ ppn_rate: '11.00' }, candidate),
    jenis: 'PEMBELIAN_PO', bisnis_id: '3', division_code: '', cabang_id: '', pemasok_id: '636', partner_id: '9', ap_coa_id: '7',
    no_invoice_vendor: 'INV-1', tgl_invoice: '2026-12-20', tgl_terima: '', top_hari: '30', due_date: '', variance_reason: '',
    no_faktur_pajak: '', tgl_faktur_pajak: '', ppn_rp_override: '', ppn_override_reason: '', pph_type: 'NONE', pph_rate: '', pph_none_reason: '', lines: [{}],
  };
  const body = u.payloadFromForm(values);
  assert.equal(body.pemasok_id, '636');
  assert.equal(body.top_hari, 30);
  assert.equal(body.variance_reason, null);
  assert.equal('partner_id' in body, false);
  assert.equal('ap_coa_id' in body, false);
  assert.deepEqual(body.lines, [{ poitem_id: '30480', qty: '3', harga: '310000' }]);
});

test('payload jenis mitra tidak membawa field PEMBELIAN_PO', async () => {
  const u = await loadUtils();
  const body = u.payloadFromForm({
    jenis: 'HUTANG_LAIN', bisnis_id: '3', division_code: '', cabang_id: '', partner_id: '9', partner_rekening_id: '2', top_hari: '', due_date: '', ap_coa_id: '7',
    ppn_rp_override: '', pph_rate: '', pemasok_id: '', po_id: '', faktur_id: '', po_label: '', variance_reason: '', purchase_lines: [],
    lines: [{ coa_id: '5', equipment_id: '', hm_awal: '', hm_akhir: '' }],
  });
  assert.equal(body.partner_id, '9');
  for (const key of ['pemasok_id', 'po_id', 'faktur_id', 'po_label', 'variance_reason', 'purchase_lines']) assert.equal(key in body, false, key);
});

test('edit draf PEMBELIAN_PO: form dari detail', async () => {
  const u = await loadUtils();
  const form = u.formFromInvoice({
    jenis: 'PEMBELIAN_PO', bisnis: { id: 3 }, pemasok: { id: 636 }, po: { id: 14187, kdpo: '51044-2605814' }, faktur: { id: 15306, kdfb: 'FB' },
    variance_reason: 'Harga naik', ppn_rate: '11.00', pph_type: 'NONE',
    lines: [{ poitem_id: 30480, qty: '3.000', harga: '310006.000', uraian: 'Zinc', satuan: 'kaleng', harga_po: '310000.000000', kode_barang: 'C17' }],
  });
  assert.equal(form.pemasok_id, '636');
  assert.equal(form.po_label, '51044-2605814 · faktur FB');
  assert.deepEqual(form.purchase_lines.map((l) => [l.poitem_id, l.qty, l.harga, l.selected]), [['30480', '3', '310006', true]]);
});
