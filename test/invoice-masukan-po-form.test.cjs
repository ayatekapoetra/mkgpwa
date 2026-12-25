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

test('cari PO tanpa pemasok: memilih PO mengisi pemasok + TOP default; detail item ikut ke baris', async () => {
  const u = await loadUtils();
  const withPemasok = {
    ...candidate,
    pemasok: { id: 676, kode: 'SP660', nama: 'PT Shell', top_hari: 14, aktif: 'Y' },
    items: [{ ...candidate.items[0], jenis_item: 'BARANG', keterangan: 'stok habis', num_part: '15W-40', unit: 'DT-01', qty_dispatched: '3.000', qty_invoiced: '0.000', matched: true }],
  };
  const next = u.purchaseHeaderFromCandidate({ pemasok_id: '', top_hari: '', ppn_rate: '11.00' }, withPemasok);
  assert.equal(next.pemasok_id, '676');
  assert.equal(next.top_hari, '14');
  const line = next.purchase_lines[0];
  assert.deepEqual([line.keterangan, line.num_part, line.unit, line.matched, line.qty_dispatched], ['stok habis', '15W-40', 'DT-01', true, '3.000']);
  // Pemasok sama dengan yang sudah dipilih → TOP yang sudah diisi user tidak ditimpa.
  assert.equal(u.purchaseHeaderFromCandidate({ pemasok_id: '676', top_hari: '30' }, withPemasok).top_hari, '30');
  // PT & cabang ikut PO; divisi dikosongkan (invoice PO tanpa jurnal); faktur tunai → TOP kosong (server: 0).
  const full = u.purchaseHeaderFromCandidate({ bisnis_id: '', cabang_id: '', division_code: 'RENTAL', top_hari: '' },
    { ...withPemasok, bisnis: { id: 1, kode: 'MKG', nama: 'CV' }, cabang: { id: 7, nama: 'Torete' } });
  assert.deepEqual([full.bisnis_id, full.cabang_id, full.division_code, full.po_label], ['1', '7', '', '51044-2605814 · faktur 261202SUP063600001']);
  assert.equal(u.purchaseHeaderFromCandidate({ top_hari: '' }, { ...withPemasok, metode: 'tunai' }).top_hari, '');
  const body = u.payloadFromForm({ ...full, jenis: 'PEMBELIAN_PO', lines: [] });
  assert.equal('division_code' in body, false);
});

test('filter item & ringkasan barang di opsi PO', async () => {
  const u = await loadUtils();
  const line = { nama: 'Zinc Chromate', kode_barang: 'C17', num_part: 'ZC-5', keterangan: 'untuk DT-12', unit: '' };
  assert.equal(u.purchaseLineMatches(line, 'zc-5'), true);
  assert.equal(u.purchaseLineMatches(line, 'dt-12'), true);
  assert.equal(u.purchaseLineMatches(line, 'thinner'), false);
  assert.equal(u.purchaseLineMatches(line, '  '), true);
  const summary = u.candidateItemsSummary({ items: [
    { nama: 'A', qty_po: '1.000', satuan: 'pcs' }, { nama: 'B', qty_po: '2.000', satuan: 'kg', matched: true },
    { nama: 'C', qty_po: '3.000', satuan: '' }, { nama: 'D', qty_po: '4.000', satuan: 'pcs' },
  ] });
  assert.equal(summary, 'B (2 kg), A (1 pcs), C (3) +1 item lain');
});

test('kartu info PO: pembayaran, DPP/PPN, progres DO, jatuh tempo, nomor SPH dari catatan', async () => {
  const u = await loadUtils();
  const po = {
    kdpo: '65042-2606022', kdfb: '261223SUP067600003', metode: 'kredit', top_type: 'CREDIT', ppn_rate: '11.00',
    po_date: '2026-12-20', close_date: '2026-12-23', faktur_due_date: '2027-01-22',
    faktur_grandtotal: '9869010.00', faktur_sisa: '4869010.00',
    catatan: 'kebutuhan oli rimula TGL 23/12/2026 (02/102/SPH/CPA/XII/2026 )',
    items: [
      { jenis_item: 'BARANG', satuan: 'drum', qty_po: '2.000', qty_dispatched: '2.000', dpp_po: '8000000.00', ppn_po: '880000.00' },
      { jenis_item: 'JASA', satuan: 'drum', qty_po: '1.000', qty_dispatched: '0.000', dpp_po: '891000.00', ppn_po: '98010.00' },
    ],
  };
  const info = u.poInfoSummary(po, '2026-12-25');
  assert.deepEqual(
    [info.metode, info.isCash, info.total, info.paid, info.sisa, info.paidPct, info.dpp, info.ppn],
    ['Kredit', false, 9869010, 5000000, 4869010, 51, 8891000, 978010]);
  assert.deepEqual([info.itemCount, info.jasaCount, info.qtyLabel, info.doItems, info.doPct], [2, 1, '3 drum', 1, 67]);
  assert.deepEqual([info.closeAfterDays, info.dueInDays, info.dueStatus], [3, 28, 'OK']);
  assert.deepEqual(info.references, [{ ref: '02/102/SPH/CPA/XII/2026', label: 'SPH 02/102/SPH/CPA/XII/2026' }]);
  assert.equal(u.poInfoSummary({ ...po, faktur_due_date: '2026-12-20' }, '2026-12-25').dueStatus, 'OVERDUE');
  assert.equal(u.poInfoSummary({ ...po, top_type: 'CASH', metode: 'tunai' }, '2026-12-25').metode, 'Tunai');
  assert.equal(u.poInfoSummary(null), null);
});

test('sel tabel: input angka format Indonesia dinormalisasi, tampilan id-ID', async () => {
  const u = await loadUtils();
  const cases = [['8.891.000', '8891000'], ['1.250,5', '1250.5'], ['1,5', '1.5'], ['2.5', '2.5'], ['1.500', '1500'], ['Rp 310.000', '310000'], [' 12 ', '12'], ['', ''], ['abc', 'abc'], ['310006.000', '310006']];
  for (const [input, expected] of cases) assert.equal(u.normalizeNumberInput(input), expected, input);
  assert.equal(u.formatNumberCell('8891000'), '8.891.000');
  assert.equal(u.formatNumberCell('1.5'), '1,5');
  assert.equal(u.formatNumberCell(''), '—');
});

test('lampiran: jenis file untuk thumbnail', async () => {
  const u = await loadUtils();
  assert.equal(u.attachmentFileType({ datatype: 'jpg', url: '/x/a.jpg' }), 'image');
  assert.equal(u.attachmentFileType({ datatype: '', url: 'https://s3/x/faktur_pajak-1.PDF?sig=1' }), 'pdf');
  assert.equal(u.attachmentFileType({ datatype: 'png' }), 'image');
  assert.equal(u.attachmentFileType({ url: '/x/file.docx' }), 'other');
});
