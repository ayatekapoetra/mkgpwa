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
  await loadFile(`${V}/soundings/utils.js`);
  return loadFile(`${V}/reports/utils.js`);
}
async function loadMenu() {
  const src = fs.readFileSync(path.join(root, 'src/api/menu.js'), 'utf8');
  const start = src.indexOf('export const FUEL_TRANSAKSI_ID');
  const end = src.indexOf('const menuIconsCache');
  const { code } = await transform(src.slice(start, end), {
    filename: 'menu-pure.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  return mod.exports;
}
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const item = (id, title, url) => ({ id, title, type: 'item', url, icon: 'x' });
const fuel = (urls) => ({ id: 'fuel', title: 'Fuel Management', type: 'collapse', children: urls.map(([t, u]) => item(t, t, u)) });

test('menu: Fuel Management = Master | Transaksi | Laporan', async () => {
  const m = await loadMenu();
  const out = m.mergeFuelLaporanMenu(m.mergeFuelTransaksiMenu([fuel([
    ['Master', '/fuel-management/master'], ['Laporan', '/fuel-management/reports'],
    ['Stok Solar', '/fuel-management/stock'], ['Penerimaan', '/fuel-management/receipts']
  ])]));
  assert.deepEqual(out[0].children.map((k) => k.title), ['Master', 'Transaksi', 'Laporan']);
  const lap = out[0].children[2];
  assert.equal(lap.url, '/fuel-management/reports');
  assert.equal(m.isMenuItemActive(lap, '/fuel-management/reports'), true);
  assert.equal(m.isMenuItemActive(lap, '/fuel-management/reports?tab=pit'.split('?')[0]), true);
  assert.equal(m.isMenuItemActive(out[0].children[1], '/fuel-management/reports'), false);
});

test('menu: tanpa izin Laporan -> menu identik (referensi sama); menu non-fuel tak berubah', async () => {
  const m = await loadMenu();
  const input = [fuel([['Master', '/fuel-management/master']]), item('home', 'Home', '/home')];
  assert.equal(m.mergeFuelLaporanMenu(input), input);
});

test('menu: Laporan tanpa Transaksi tetap muncul di akhir', async () => {
  const m = await loadMenu();
  const out = m.mergeFuelLaporanMenu([fuel([['Laporan', '/fuel-management/reports'], ['Master', '/fuel-management/master']])]);
  assert.deepEqual(out[0].children.map((k) => k.title), ['Master', 'Laporan']);
});

test('8 tab sesuai PRD, rute dan resolve tab', async () => {
  const u = await load();
  assert.deepEqual(u.REPORT_TABS.map((t) => t.label), ['Pembelian', 'Penerimaan', 'Solar Keluar', 'Mutasi Stok', 'Utang/Piutang Mitra', 'Efisiensi Unit', 'Pemakaian per Pit', 'Rekonsiliasi Sonding']);
  assert.equal(u.REPORT_TABS.length, 8);
  assert.equal(u.resolveReportTab('pit'), 'pit');
  assert.equal(u.resolveReportTab('ngawur'), 'pembelian');
  assert.equal(u.resolveReportTab(null), 'pembelian');
  assert.deepEqual(u.REPORT_TABS.map((t) => t.endpoint), ['purchases', 'receipts', 'dispensing', 'stock-mutation', 'partners', 'efficiency', 'pit-usage', 'soundings']);
});

test('format angka Indonesia + tanda minus', async () => {
  const u = await load();
  assert.equal(u.fmtL(20711.2), '20.711,20');
  assert.equal(u.fmtL0(31840), '31.840');
  assert.equal(u.fmtRp(1596000000), 'Rp 1.596.000.000');
  assert.equal(u.fmtNeg(-525), '\u2212525,00');
  assert.equal(u.fmtSigned(95.84), '+95,84');
  assert.equal(u.fmtSigned(-4), '\u22124,00');
  assert.equal(u.fmtL(null), '\u2014');
  assert.equal(u.fmtTop(0), 'Cash');
  assert.equal(u.fmtTop(14), '14 hr');
});

test('rentang: default MTD, Sonding sampai kemarin, validasi 366 hari', async () => {
  const u = await load();
  const now = new Date('2026-12-06T09:00:00+08:00');
  assert.deepEqual(u.defaultReportRange('solar-keluar', now), { dari: '2026-12-01', sampai: '2026-12-06' });
  assert.deepEqual(u.defaultReportRange('sonding', now), { dari: '2026-12-01', sampai: '2026-12-05' });
  // jam < 07.00 masih hari operasional kemarin
  assert.equal(u.defaultReportRange('pembelian', new Date('2026-12-06T06:59:00+08:00')).sampai, '2026-12-05');
  assert.equal(u.validateReportFilter({ dari: '2026-12-01', sampai: '2026-12-06' }), '');
  assert.match(u.validateReportFilter({ dari: '2026-12-07', sampai: '2026-12-06' }), /tidak boleh/);
  assert.match(u.validateReportFilter({ dari: '2025-01-01', sampai: '2026-12-06' }), /366/);
  assert.equal(u.validateReportFilter({ dari: '2026-01-01', sampai: '2026-12-31' }), '');
  assert.match(u.validateReportFilter({ dari: '', sampai: '' }), /Isi tanggal/);
});

test('default filter tab: Pembelian=DISETUJUI, Penerimaan=TERVERIFIKASI; param kosong dibuang', async () => {
  const u = await load();
  const now = new Date('2026-12-06T09:00:00+08:00');
  assert.equal(u.defaultFilters('pembelian', now).status, 'DISETUJUI');
  assert.equal(u.defaultFilters('penerimaan', now).status, 'TERVERIFIKASI');
  assert.deepEqual(u.buildReportParams({ dari: 'a', sampai: 'b', tank_id: '', status: 'OK' }), { dari: 'a', sampai: 'b', status: 'OK' });
  assert.equal(u.reportFilename('pit', { dari: '2026-12-01', sampai: '2026-12-06' }, 'pdf'), 'laporan-fuel-pit-2026-12-01_2026-12-06.pdf');
  assert.equal(u.reportFilename('pit', { dari: '2026-12-01', sampai: '2026-12-06' }, 'xlsx').endsWith('.xlsx'), true);
});

test('Pembelian: kartu, total dihitung dari baris, tautan PO -> Detail PO, warna status', async () => {
  const u = await load();
  const tab = u.getReportTab('pembelian');
  const cards = tab.cards({ hari_ini: { tanggal: '2026-12-06', po: 0, nilai: 0, liter: 0 }, mtd: { po: 4, liter: 73000, nilai: 1596000000 }, ytd: { po: 186, liter: 3912000, nilai: 85420000000 }, rentang: { po: 4, liter: 73000, nilai: 1596000000, cash_nilai: 716000000, kredit_nilai: 880000000 } }, '2026');
  assert.equal(cards.length, 4);
  assert.equal(cards[0].label, 'Hari ini (06-12)');
  assert.equal(cards[1].value, '4 PO \u00b7 73.000 L');
  assert.equal(cards[3].sub, 'Cash Rp 716.000.000 \u00b7 Kredit Rp 880.000.000');
  const sup = u.normalizeTable(tab.tables[0], [{ supplier_nama: 'A', po: 2, cash_liter: 0, cash_nilai: 0, kredit_liter: 40000, kredit_nilai: 880000000, total_liter: 40000, total_nilai: 880000000 }, { supplier_nama: 'B', po: 1, cash_liter: 20000, cash_nilai: 430000000, kredit_liter: 0, kredit_nilai: 0, total_liter: 20000, total_nilai: 430000000 }]);
  assert.equal(sup.total.values.po, 3);
  assert.equal(u.formatTotalCell(sup.columns[0], sup.total, 0), 'Total');
  assert.equal(u.formatTotalCell(sup.columns[7], sup.total, 7), 'Rp 1.310.000.000');
  const daftar = u.normalizeTable(tab.tables[1], [{ po_id: 12, nomor: '5142-260183', tanggal: '2026-12-01', top: 14, qty_liter: 20000, harga: 22000, total: 440000000, persetujuan: 'Disetujui', status_terima: 'Sebagian' }]);
  const [nomor, , , top, , harga, , pers, terima] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => daftar.columns[i]);
  const row = daftar.rows[0];
  assert.equal(nomor.link(row, {}), '/fuel-management/purchase-orders/12');
  assert.equal(u.formatCell(top, row), '14 hr');
  assert.equal(u.formatCell(harga, row), 'Rp 22.000');
  assert.equal(u.cellTone(pers, row), 'success.main');
  assert.equal(u.cellTone(terima, row), 'info.main');
  assert.equal(daftar.total, null);
});

test('Penerimaan: selisih negatif oranye, tautan tangki -> Kartu Stok, kartu Menunggu', async () => {
  const u = await load();
  const tab = u.getReportTab('penerimaan');
  const cards = tab.cards({ hari_ini: { liter: 0, kedatangan: 0 }, mtd: { liter: 19990.32, kedatangan: 2, selisih: -9.68 }, ytd: { liter: 2104886.4, kedatangan: 211 }, menunggu: { po: 1, liter: 9986.4 } }, '2026');
  assert.equal(cards.length, 4);
  assert.equal(cards[1].sub, '2 kedatangan \u00b7 selisih \u22129,68 L');
  assert.equal(cards[3].value, '1 PO \u00b7 9.986,40 L');
  const t = u.normalizeTable(tab.tables[0], [{ tanggal: '2026-12-01', nomor: 'TR-1', po_nomor: 'P', po_id: 3, supplier_nama: 'S', transportir_nama: 'PT. Katana', plat: 'DW 8775 GY', tangki_kode: 'T01', tank_id: 1, surat_jalan: 10000, masuk: 9995.16, selisih: -4.84 }]);
  const r = t.rows[0];
  assert.equal(u.formatCell(t.columns[4], r), 'PT. Katana \u00b7 DW 8775 GY');
  assert.equal(u.cellTone(t.columns[8], r), 'warning.main');
  assert.equal(u.formatCell(t.columns[8], r), '\u22124,84');
  assert.match(t.columns[5].link(r, { dari: '2026-12-01', sampai: '2026-12-06' }), /^\/fuel-management\/stock\?tank_id=1/);
});

test('Solar Keluar: kolom harian per tangki dinamis, total, AB/DT', async () => {
  const u = await load();
  const tab = u.getReportTab('solar-keluar');
  const t = u.normalizeTable(tab.tables[1], { tanks: ['T01', 'FT02'], rows: [{ tanggal: '2026-12-01', tangki: { T01: 1210, FT02: 2840 }, total: 4050 }, { tanggal: '2026-12-02', tangki: { T01: 980, FT02: 0 }, total: 980 }] }, { kelompok: 'harian' });
  assert.deepEqual(t.columns.map((c) => c.label), ['Tgl operasional', 'T01', 'FT02', 'Total']);
  assert.equal(u.formatCell(t.columns[1], t.rows[0]), '1.210');
  assert.equal(t.total.values['tangki.T01'], 2190);
  assert.equal(u.formatTotalCell(t.columns[3], t.total, 3), '5.030');
  const bulanan = u.normalizeTable(tab.tables[1], { tanks: ['T01'], rows: [] }, { kelompok: 'bulanan' });
  assert.equal(bulanan.columns[0].label, 'Bulan');
  assert.equal(u.fmtDay('2026-12'), '12-2026');
  // total dari BE dipakai bila ada
  const given = u.normalizeTable(tab.tables[0], { rows: [{ pekerjaan: 'Mining', ab: 1, dt: 2, total: 3, persen: 100 }], total: { pekerjaan: 'Total', ab: 10, dt: 20, total: 30, persen: 100 } });
  assert.equal(given.total.values.total, 30);
  const cards = tab.cards({ hari_ini: { tanggal: '2026-12-06', liter: 5379, ab: 3112, dt: 2267, transaksi: 55 }, mtd: { liter: 31840, ab: 18071, dt: 13769 }, ytd: { liter: 412905, ab: 229380, dt: 183525 }, rentang: { liter: 31840, ab: 18071, dt: 13769, transaksi: 312, unit: 186 } }, '2026');
  assert.equal(cards[0].sub, 'AB 3.112 \u00b7 DT 2.267 \u00b7 55 transaksi');
  assert.equal(cards[3].sub, 'AB 18.071 \u00b7 DT 13.769 \u00b7 312 transaksi \u00b7 186 unit');
  const detail = u.filterDetailRows([{ tanggal: '2026-12-01', jumlah: 1 }, { tanggal: '2026-12-02', jumlah: 2 }], 'tanggal', '2026-12-02');
  assert.equal(detail.length, 1);
});

test('Mutasi Stok: merah untuk keluar & stok minus, hijau untuk masuk, tautan Kartu Stok, mode Harian menambah kolom tanggal', async () => {
  const u = await load();
  const tab = u.getReportTab('mutasi-stok');
  const t = u.normalizeTable(tab.tables[0], [{ tank_id: 9, tangki_kode: 'TDN01', awal: 976, penerimaan: 0, transfer_masuk: 0, terima_mitra: 0, solar_keluar: 1501, transfer_keluar: 0, supply_mitra: 0, akhir: -525 }], { kelompok: 'ringkasan' });
  const r = t.rows[0];
  assert.equal(u.formatCell(t.columns[8], r), '\u2212525,00');
  assert.equal(u.cellTone(t.columns[8], r), 'error.main');
  assert.equal(u.cellTone(t.columns[5], r), 'error.main');
  assert.equal(u.cellTone(t.columns[3], r), undefined);
  assert.equal(t.columns.length, 9);
  assert.equal(t.columns[0].link(r, { dari: 'a', sampai: 'b' }), '/fuel-management/stock?tank_id=9&dari=a&sampai=b');
  const harian = u.normalizeTable(tab.tables[0], [], { kelompok: 'harian' });
  assert.equal(harian.columns[0].label, 'Tgl operasional');
  assert.equal(harian.columns.length, 10);
  const cards = tab.cards({ rentang: { dari: '2026-12-01', sampai: '2026-12-06', awal: 7180.8, masuk: 45507.57, keluar: 38728.95, akhir: 13959.42 } });
  assert.deepEqual(cards.map((c) => c.value), ['7.180,80 L', '45.507,57 L', '38.728,95 L', '13.959,42 L']);
  assert.equal(cards[0].label, 'Stok awal (01-12 07.00)');
});

test('Utang/Piutang: posisi Utang/Piutang pada kartu dan warna status', async () => {
  const u = await load();
  const tab = u.getReportTab('mitra');
  const cards = tab.cards({ rentang: { terima: 8000, terima_transaksi: 1, supply: 500.5, supply_transaksi: 1, bersih: 7499.5 }, ytd: { bersih: 7499.5 } });
  assert.equal(cards[2].value, 'Utang 7.499,50 L');
  assert.equal(cards[3].value, 'Utang 7.499,50 L');
  const neg = tab.cards({ rentang: { bersih: -10 }, ytd: { bersih: 0 } });
  assert.equal(neg[2].value, 'Piutang 10,00 L');
  assert.equal(neg[3].value, 'Lunas 0,00 L');
  const rin = u.normalizeTable(tab.tables[1], [{ status: 'Utang' }, { status: 'Piutang' }]);
  assert.equal(u.cellTone(rin.columns[6], rin.rows[0]), 'error.main');
  assert.equal(u.cellTone(rin.columns[6], rin.rows[1]), 'success.main');
});

test('Efisiensi: unit tanpa standar tampil "— (belum ada)", efektivitas hijau/oranye, tidak efektif merah', async () => {
  const u = await load();
  const tab = u.getReportTab('efisiensi');
  const t = u.normalizeTable(tab.tables[0], [
    { unit: 'M 34', kategori: 'HE', solar: 1680, hm_km: 106.2, satuan_hm_km: 'HM', ritase: 412, aktual: 15.8, satuan_aktual: 'L/jam', standar: 14, satuan_standar: 'L/jam', efektivitas: 88.6, tidak_efektif: 193.2 },
    { unit: 'RIG 17', kategori: 'RIG', solar: 380, hm_km: 41, satuan_hm_km: 'HM', ritase: 0, aktual: 9.3, satuan_aktual: 'L/jam', standar: null, efektivitas: null, tidak_efektif: null }
  ]);
  const [a, b] = t.rows;
  const c = Object.fromEntries(t.columns.map((x) => [x.key, x]));
  assert.equal(u.formatCell(c.hm_km, a), '106,2 HM');
  assert.equal(u.formatCell(c.aktual, a), '15,8 L/jam');
  assert.equal(u.formatCell(c.standar, b), '\u2014 (belum ada)');
  assert.equal(u.formatCell(c.efektivitas, b), '\u2014');
  assert.equal(u.formatCell(c.efektivitas, a), '88,6%');
  assert.equal(u.cellTone(c.efektivitas, a), 'warning.main');
  assert.equal(u.cellTone(c.efektivitas, { efektivitas: 100 }), 'success.main');
  assert.equal(u.cellTone(c.tidak_efektif, a), 'error.main');
  assert.equal(u.cellTone(c.tidak_efektif, { tidak_efektif: 0 }), undefined);
  const cards = tab.cards({ rentang: { solar: 31840, unit: 186, sesuai_standar: 27112, sesuai_persen: 85.2, tidak_efektif: 4728, unit_tanpa_standar: 41 } });
  assert.equal(cards[1].sub, '85,2%');
  assert.equal(cards[3].value, '41 unit');
});

test('Pemakaian per Pit: total, baris Tanpa ritase, L/ritase tidak dijumlah', async () => {
  const u = await load();
  const tab = u.getReportTab('pit');
  const t = u.normalizeTable(tab.tables[0], [
    { material: 'OB', pit: '2C1', dt: 60, ab: 6269, total: 6329, ritase: 1240, l_per_ritase: 5.1 },
    { material: 'Tanpa ritase', pit: null, dt: null, ab: null, total: 9749.2, ritase: null, l_per_ritase: null }
  ]);
  assert.equal(u.formatCell(t.columns[1], t.rows[1]), '\u2014');
  assert.equal(u.formatTotalCell(t.columns[4], t.total, 4), '16.078,20');
  assert.equal(u.formatTotalCell(t.columns[5], t.total, 5), '1.240');
  assert.equal(u.formatTotalCell(t.columns[6], t.total, 6), '');
  const cards = tab.cards({ rentang: { solar: 20711.2, teralokasi: 10962, teralokasi_persen: 52.9, ritase: 1982, tanpa_ritase: 9749.2, l_per_ritase: 5.53 } });
  assert.equal(cards[0].value, '20.711,20 L');
  assert.equal(cards[1].sub, '52,9% \u00b7 1.982 ritase');
  assert.equal(cards[3].value, '5,53');
});

test('Rekonsiliasi Sonding: kartu, label wajib belum aktif, selisih terbesar, tautan Rekap Sonding', async () => {
  const u = await load();
  const tab = u.getReportTab('sonding');
  const cards = tab.cards({ hari_ini: { tanggal: '2026-12-05', ok: 4, selisih: 2, belum: 1, belum_tangki: ['TDN01'] }, mtd: { ok: 22, wajib: 35, persen_ok: 62.9, selisih_bersih: -301.16 }, ytd: { ok: 30, wajib: 49 }, rentang: { ok: 30, selisih: 11, belum: 8, wajib: 49 } }, '2026');
  assert.equal(cards[0].label, 'Hari ini (05-12 ditutup)');
  assert.equal(cards[0].value, '4 OK \u00b7 2 SELISIH');
  assert.equal(cards[0].sub, '1 belum sonding (TDN01)');
  assert.equal(cards[1].value, '22 OK dari 35');
  assert.equal(cards[1].sub, '62,9% \u00b7 bersih \u2212301,16 L');
  assert.equal(cards[3].value, '30 / 11 / 8');
  const t = u.normalizeTable(tab.tables[0], [{ tank_id: 3, tangki_kode: 'FT01', kapasitas: 5000, toleransi: 25, hari_wajib: 7, wajib_belum_aktif: true, ok: 4, selisih: 3, belum: 0, selisih_bersih: -218, selisih_terbesar: -85, selisih_terbesar_tanggal: '2026-12-02', persen_ok: 57.1 }]);
  const r = t.rows[0];
  const c = Object.fromEntries(t.columns.map((x) => [x.key, x]));
  assert.equal(u.formatCell(c.toleransi, r), '\u00b125');
  assert.equal(u.formatCell(c.hari_wajib, r), '7 (wajib belum aktif)');
  assert.equal(u.formatCell(c.selisih_terbesar, r), '\u221285,00 (02-12)');
  assert.equal(u.cellTone(c.selisih, r), 'error.main');
  assert.equal(u.cellTone(c.selisih_bersih, r), 'error.main');
  assert.equal(c.tangki_kode.link(r, { dari: '2026-11-29', sampai: '2026-12-05' }), '/fuel-management/soundings?view=rekap&tank_id=3&dari=2026-11-29&sampai=2026-12-05');
});

test('normalizeReport: bentuk langsung & dibungkus rows; kosong aman', async () => {
  const u = await load();
  assert.deepEqual(u.normalizeReport(null), { summary: {}, tables: {}, filters: {} });
  const body = { summary: { a: 1 }, tables: { t: [] }, filters: { f: 1 } };
  assert.deepEqual(u.normalizeReport(body), body);
  assert.deepEqual(u.normalizeReport({ diagnostic: {}, rows: body }), body);
  const e = u.normalizeTable(u.getReportTab('pit').tables[0], undefined);
  assert.equal(e.rows.length, 0);
  assert.equal(e.total, null);
});

test('API & halaman: endpoint laporan, unduh blob xlsx/pdf, rute, tab geser, tombol hijau/merah', () => {
  const api = read('src/api/fuel-management.js');
  assert.match(api, /REPORT_BASE = '\/fuel-management\/reports'/);
  assert.match(api, /downloadReport[\s\S]*format[\s\S]*responseType: 'blob'/);
  assert.match(api, /toQuery\(\{ \.\.\.params, format \}\)/);
  const page = read('src/app/(dashboard)/fuel-management/reports/page.js');
  assert.match(page, /views\/fuel-management\/reports/);
  const ui = read(`${V}/reports/index.js`);
  assert.match(ui, /variant="scrollable"/);
  assert.match(ui, /color="success"[\s\S]{0,200}Unduh Excel|Unduh Excel/);
  assert.match(ui, /color="error"/);
  assert.match(ui, /Cetak PDF/);
  assert.match(ui, /downloading/); // anti klik ganda
  assert.match(ui, /searchParams\.get\('tab'\)/);
  assert.match(ui, /xs=\{12\} sm=\{6\} md=\{3\}/); // kartu bertumpuk di HP
  assert.match(ui, /overflowX: 'auto'/); // tabel scroll di dalam kartu
});

test('halaman Transaksi/Master/Sonding tidak disentuh (cek dari git)', () => {
  const { execFileSync } = require('node:child_process');
  const base = '52d1628';
  const out = execFileSync('git', ['diff', '--name-only', base, '--', ...['receipts', 'dispensing', 'transfers', 'stock', 'purchase-orders', 'soundings', 'master'].map((d) => `${V}/${d}`)], { cwd: root, encoding: 'utf8' });
  assert.equal(out.trim(), '');
});
