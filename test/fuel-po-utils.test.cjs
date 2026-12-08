const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function compile(file) {
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  return code;
}

async function load() {
  const masterUtils = { exports: {} };
  new Function('module', 'exports', 'require', await compile('src/views/fuel-management/master/utils.js'))(masterUtils, masterUtils.exports, require);
  const mod = { exports: {} };
  const req = (p) => (p === '../master/utils' ? masterUtils.exports : require(p));
  new Function('module', 'exports', 'require', await compile('src/views/fuel-management/purchase-orders/utils.js'))(mod, mod.exports, req);
  return mod.exports;
}

test('format angka, Rp, tanggal DD-MM-YYYY dan waktu WITA', async () => {
  const u = await load();
  assert.equal(u.formatNumber(220000000, 0), '220.000.000');
  assert.equal(u.formatMoney2(22000), '22.000,00');
  assert.equal(u.formatMoney2(18518.52), '18.518,52');
  assert.equal(u.formatRp(220000000), 'Rp 220.000.000');
  assert.equal(u.formatDate('2026-12-04'), '04-12-2026');
  assert.equal(u.formatDate('2026-12-04T00:00:00'), '04-12-2026');
  assert.equal(u.formatDate(null), '-');
  // zona eksplisit UTC -> WITA (+8)
  assert.equal(u.formatDateTime('2026-12-04T02:30:00Z'), '04-12-2026 10.30');
  assert.equal(u.formatDateTime('2026-12-04T20:30:00Z'), '05-12-2026 04.30');
  // tanpa zona = waktu server (WITA), tidak digeser
  assert.equal(u.formatDateTime('2026-12-04 14:30:00'), '04-12-2026 14.30');
  assert.equal(u.todayWita(new Date('2026-12-04T17:00:00Z')), '2026-12-05');
  assert.equal(u.periodLabel({ tgl_mulai: '2026-12-01', tgl_akhir: '2026-12-15' }), '01-12-2026 s/d 15-12-2026');
  const m = u.monthOptions(3, new Date('2026-01-10T00:00:00Z'));
  assert.deepEqual(m.map((x) => x.value), ['2026-01', '2025-12', '2025-11']);
});

test('status -> chip', async () => {
  const u = await load();
  assert.deepEqual(u.statusChip('DRAFT'), { label: 'Draft', color: 'default' });
  assert.equal(u.statusChip('MENUNGGU', 0).color, 'warning');
  assert.equal(u.statusChip('MENUNGGU', 1).label, 'Revisi 1 · menunggu');
  assert.equal(u.statusChip('MENUNGGU', 1, { long: true }).label, 'Revisi 1 · Menunggu persetujuan');
  assert.equal(u.statusChip('DISETUJUI', 0).color, 'success');
  assert.equal(u.statusChip('DITOLAK').color, 'error');
  assert.equal(u.statusChip('XYZ').label, 'XYZ');
});

test('status/izin -> tombol detail dan aksi daftar', async () => {
  const u = await load();
  const none = u.detailActions({}, { status: 'DRAFT' });
  assert.equal(none.edit || none.approve || none.reject || none.pdf || none.submit, false);
  const approver = u.detailActions({ can_approve: true, can_reject: true, can_pdf: true, can_edit: true }, { status: 'MENUNGGU', approved_rev: 0 });
  assert.equal(approver.approve && approver.reject && approver.pdf && approver.edit, true);
  assert.equal(approver.pdfLabel, 'Unduh PDF (Rev. 0)');
  assert.equal(u.detailActions({ can_revise: true }, { status: 'DISETUJUI', approved_rev: 1 }).editLabel, 'Revisi');
  assert.equal(u.detailActions({ can_edit: true }, { status: 'DRAFT' }).editLabel, 'Edit');
  assert.equal(u.detailActions({ can_pdf: true }, { status: 'DISETUJUI', approved_rev: null }).pdfLabel, 'Unduh PDF');
  assert.equal(u.detailActions({ reason_if_disabled: 'Pembuat tidak boleh menyetujui' }, {}).reason, 'Pembuat tidak boleh menyetujui');
  assert.deepEqual(u.listRowActions({ can_pdf: true }), { view: true, pdf: true });
  assert.deepEqual(u.listRowActions({ can_pdf: false }), { view: true, pdf: false });
});

test('validasi form PO (R7) dan alasan revisi wajib', async () => {
  const u = await load();
  const ok = {
    tanggal_po: '2026-12-04', pemasok: { pemasok_id: 341, nama: 'X' }, nama_barang: 'Solar Industri', qty_liter: '10.000',
    tanggal_kirim: '2026-12-04', address: { id: 1 }, harga_dasar: '18.518,52', oat: '', catatan: '', alasan_revisi: ''
  };
  assert.deepEqual(u.validatePoForm(ok), {});
  assert.ok(u.validatePoForm({ ...ok, qty_liter: '0' }).qty_liter);
  assert.ok(u.validatePoForm({ ...ok, qty_liter: '' }).qty_liter);
  assert.ok(u.validatePoForm({ ...ok, harga_dasar: '0' }).harga_dasar);
  assert.ok(u.validatePoForm({ ...ok, oat: '-1' }).oat);
  assert.equal(u.validatePoForm({ ...ok, oat: '0,00' }).oat, undefined);
  assert.ok(u.validatePoForm({ ...ok, tanggal_kirim: '2026-12-03' }).tanggal_kirim);
  assert.ok(u.validatePoForm({ ...ok, pemasok: null }).pemasok);
  assert.ok(u.validatePoForm({ ...ok, address: null }).address);
  assert.equal(u.validatePoForm(ok, { revise: true }).alasan_revisi, 'Alasan revisi wajib diisi');
  assert.equal(u.validatePoForm({ ...ok, alasan_revisi: ' tambah volume ' }, { revise: true }).alasan_revisi, undefined);
});

test('payload PO: angka id-ID -> number, OAT kosong = 0, alasan hanya saat revisi', async () => {
  const u = await load();
  const v = {
    tanggal_po: '2026-12-04', pemasok: { pemasok_id: 341 }, nama_barang: ' Solar Industri ', qty_liter: '10.000',
    tanggal_kirim: '2026-12-05', address: { id: 7 }, price_period_id: 9, harga_dasar: '18.518,52', oat: '', catatan: ' ', alasan_revisi: 'tambah volume'
  };
  const p = u.toPoPayload(v);
  assert.deepEqual(p, {
    tanggal_po: '2026-12-04', pemasok_id: 341, nama_barang: 'Solar Industri', qty_liter: 10000, tanggal_kirim: '2026-12-05',
    address_id: 7, price_period_id: 9, harga_dasar: 18518.52, oat: 0, catatan: ''
  });
  assert.equal(u.toPoPayload(v, { revise: true }).alasan, 'tambah volume');
  assert.equal(u.numToInput(18518.52), '18518,52');
});

test('tanda "diubah dari harga periode"', async () => {
  const u = await load();
  const period = { harga_dasar: 18518.52, oat: 0 };
  assert.deepEqual(u.priceOverridden({ harga_dasar: '18.518,52', oat: '' }, period), { harga_dasar: false, oat: false });
  assert.deepEqual(u.priceOverridden({ harga_dasar: '19.000', oat: '150' }, period), { harga_dasar: true, oat: true });
  assert.deepEqual(u.priceOverridden({ harga_dasar: '1', oat: '1' }, null), { harga_dasar: false, oat: false });
});

test('rincian per liter memakai komponen price-preview', async () => {
  const u = await load();
  const rows = u.rincianRows({ harga_dasar: 18518.52, ppn: 2037.04, pbbkb: 1388.89, pph22: 55.56, oat: 0, ppn_jasa: 0, pph23: 0, iuran_migas: 0, rounding: -0.01 }, { ppn_pct: 11, pbbkb_pct: 7.5, pph22_pct: 0.3 });
  assert.equal(rows.length, 9);
  assert.equal(rows[1].label, 'PPN 11%');
  assert.equal(rows[2].label, 'PBBKB 7,5%');
  assert.equal(rows[3].label, 'PPh 22 0,3%');
  assert.equal(rows[8].value, -0.01);
  assert.equal(u.formatMoney2(rows[8].value), '-0,01');
  assert.equal(u.rincianRows(null, null)[0].value, null);
});

test('perbandingan revisi hanya menandai kolom yang berubah', async () => {
  const u = await load();
  const cur = { qty_liter: '20000.00', tanggal_kirim: '2026-12-05', harga_dasar: '19000.0000', oat: '0', total_per_liter: '22547.00', total: '450940000.00' };
  const old = { qty_liter: 15000, tanggal_kirim: '2026-12-05', harga_dasar: 19000, oat: 0, total_per_liter: 22547, total: 338205000 };
  const d = u.compareVersions(cur, old);
  assert.deepEqual(Object.keys(d).sort(), ['qty_liter', 'total']);
  assert.equal(d.qty_liter.old, '15.000 L');
  assert.equal(d.qty_liter.current, '20.000 L');
  assert.equal(d.total.old, 'Rp 338.205.000');
  assert.deepEqual(u.compareVersions(cur, null), {});
});

test('riwayat: terbaru di atas dan meta aksi', async () => {
  const u = await load();
  const ev = [{ aksi: 'DIBUAT', waktu: '2026-12-04 10:12:00' }, { aksi: 'REVISI_DIAJUKAN', waktu: '2026-12-04 14:30:00' }, { aksi: 'DISETUJUI', waktu: '2026-12-04 11:05:00' }];
  assert.deepEqual(u.sortEvents(ev).map((e) => e.aksi), ['REVISI_DIAJUKAN', 'DISETUJUI', 'DIBUAT']);
  assert.equal(u.eventMeta('DISETUJUI').color, 'success');
  assert.equal(u.eventMeta('ANEH').label, 'ANEH');
});

test('validasi & payload Harga Periode dan Alamat Kirim; status periode', async () => {
  const u = await load();
  const pp = { pemasok: { pemasok_id: 341 }, tgl_mulai: '2026-12-01', tgl_akhir: '2026-12-15', harga_dasar: '18.518,52', oat: '', catatan: '' };
  assert.deepEqual(u.validatePricePeriod(pp), {});
  assert.ok(u.validatePricePeriod({ ...pp, tgl_akhir: '2026-11-30' }).tgl_akhir);
  assert.ok(u.validatePricePeriod({ ...pp, pemasok: null }).pemasok);
  assert.ok(u.validatePricePeriod({ ...pp, harga_dasar: '0' }).harga_dasar);
  assert.deepEqual(u.pricePeriodToPayload(pp), { pemasok_id: 341, tgl_mulai: '2026-12-01', tgl_akhir: '2026-12-15', harga_dasar: 18518.52, oat: 0, catatan: '' });
  assert.ok(u.validateAddress({ nama_lokasi: ' ', alamat: 'x' }).nama_lokasi);
  assert.ok(u.validateAddress({ nama_lokasi: 'x', alamat: '' }).alamat);
  assert.equal(u.addressToPayload({ nama_lokasi: ' PT MTK ', alamat: 'Kolonodale', cabang: null }).cabang_id, null);
  assert.equal(u.addressToPayload({ nama_lokasi: 'a', alamat: 'b', cabang: { id: 3 } }).cabang_id, 3);
  assert.equal(u.periodStatus({ berlaku: true }).label, 'Berlaku');
  assert.equal(u.periodStatus({ berlaku: false, tgl_mulai: '2026-01-01' }, '2026-12-04').label, 'Lewat');
  assert.equal(u.periodStatus({ berlaku: false, tgl_mulai: '2027-01-01' }, '2026-12-04').label, 'Akan datang');
});

test('integrasi file: tab baru, API tambahan, route, PDF blob', () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const mu = read('src/views/fuel-management/master/utils.js');
  const keys = [...mu.slice(mu.indexOf('export const TABS'), mu.indexOf('];')).matchAll(/key: '([\w-]+)', label/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['supplier', 'transportir', 'tangki', 'fuel-rate', 'harga-periode', 'alamat-kirim', 'mitra-transfer', 'cabang']);
  const api = read('src/api/fuel-management.js');
  assert.match(api, /'harga-periode': 'price-periods'/);
  assert.match(api, /'alamat-kirim': 'delivery-addresses'/);
  assert.match(api, /responseType: 'blob'/);
  assert.match(api, /replace\(\/\[\^A-Za-z0-9\._-\]\+\/g, '_'\)\}\.pdf/);
  for (const f of ['purchase-orders/page.js', 'purchase-orders/new/page.js', 'purchase-orders/[id]/page.js', 'purchase-orders/[id]/edit/page.js']) {
    assert.ok(fs.existsSync(path.join(root, 'src/app/(dashboard)/fuel-management', f)), f);
  }
  const tab = read('src/views/fuel-management/master/master-tab.js');
  assert.match(tab, /position: 'sticky'/);
  assert.match(read('src/views/fuel-management/purchase-orders/index.js'), /FAB_SAFE_PX = 80/);
});

test('periode harga PO dibaca dari periode_mulai/periode_akhir (FIX-1 D-1)', async () => {
  const u = await load();
  assert.equal(u.poPeriodLabel({ periode_mulai: '2026-12-01', periode_akhir: '2026-12-15', price_period_id: 7 }), '01-12-2026 s/d 15-12-2026');
  assert.equal(u.poPeriod({ periode_mulai: '2026-12-01', periode_akhir: '2026-12-15', price_period_id: 7 }).id, 7);
  assert.equal(u.poPeriodLabel({ snapshot_periode: { tgl_mulai: '2026-11-01', tgl_akhir: '2026-11-30' } }), '01-11-2026 s/d 30-11-2026');
  assert.equal(u.poPeriodLabel({}), '-');
  assert.equal(u.poPeriodLabel(null), '-');
  assert.deepEqual(u.priceOverridden({ harga_dasar: '1', oat: '0' }, u.poPeriod({ periode_mulai: '2026-12-01' })), { harga_dasar: false, oat: false });
});
