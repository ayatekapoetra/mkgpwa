const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (n) => require(n));
  return module.exports;
}
const dir = 'src/views/signages/operator-driver-monitoring/';
async function load() {
  const g = await loadFile(`${dir}groupOdmonBoard.js`);
  const s = await loadFile(`${dir}odmonSlides.js`);
  return { ...g, ...s };
}

let seq = 0;
const mk = (nama, section, pit, status, kegiatan, extra = {}) => ({
  id: ++seq, nama, section, lokasi_pit_id: pit, lokasi_pit_nama: pit ? `Pit ${pit}` : null, status, kegiatan_name: kegiatan, kdunit: `U ${seq}`, ...extra
});
const many = (n, section, pit, status, kegiatan) => Array.from({ length: n }, (_, i) => mk(`Nama ${String(i).padStart(3, '0')}`, section, pit, status, kegiatan));

test('kategori: operator/driver case-insensitive + varian driver, fallback kategori', async () => {
  const { categoryKey } = await load();
  assert.equal(categoryKey({ section: 'Operator' }), 'OPERATOR');
  assert.equal(categoryKey({ section: 'OPERATOR ALAT' }), 'OPERATOR');
  assert.equal(categoryKey({ section: 'driver' }), 'DRIVER');
  assert.equal(categoryKey({ section: 'DRIVER TRONTON' }), 'DRIVER');
  assert.equal(categoryKey({ section: 'driver bu dt' }), 'DRIVER');
  assert.equal(categoryKey({ section: 'Mekanik' }), 'LAINNYA');
  assert.equal(categoryKey({ section: 'Mekanik', kategori: 'DRIVER' }), 'DRIVER');
  assert.equal(categoryKey({}), 'LAINNYA');
});

test('grouping: Pit -> Operator atas Driver bawah -> status urut -> sub-standby', async () => {
  const { groupOdmonBoard } = await load();
  const rows = [
    mk('Zed', 'driver', 2, 'beroperasi', 'HAULING'),
    mk('Abe', 'Operator', 2, 'breakdown', 'BOCOR'),
    mk('Bob', 'Operator', 2, 'standby', 'STANDBY AB SOLAR'),
    mk('Cid', 'Operator', 2, 'standby', 'STANDBY ARAHAN'),
    mk('Dan', 'Operator', 2, 'standby', 'STANDBY ARAHAN'),
    mk('Eli', 'Operator', 2, 'beroperasi', 'LOADING'),
    mk('Fur', 'Operator', 2, 'beroperasi', 'GETTING'),
    mk('Gus', 'Operator', 1, 'beroperasi', 'GETTING'),
    mk('Hal', 'Operator', null, null, null)
  ];
  const g = groupOdmonBoard(rows);
  assert.deepEqual(g.map((p) => p.name), ['Pit 1', 'Pit 2', 'Tanpa Lokasi']);
  const pit2 = g[1];
  assert.deepEqual(pit2.categories.map((c) => c.key), ['OPERATOR', 'DRIVER']);
  const op = pit2.categories[0];
  assert.deepEqual(op.statuses.map((s) => s.key), ['beroperasi', 'standby', 'breakdown']);
  assert.deepEqual(op.statuses[0].units.map((u) => u.nama), ['Eli', 'Fur']);
  const standby = op.statuses[1];
  assert.deepEqual(standby.kinds.map((k) => [k.label, k.total]), [['STANDBY ARAHAN', 2], ['STANDBY AB SOLAR', 1]]);
  assert.equal(pit2.total, 7);
});

test('grouping: lokasi_pit_id dipakai, nama dinormalisasi (nbsp)', async () => {
  const { groupOdmonBoard } = await load();
  const rows = [
    { id: 1, nama: 'A', section: 'driver', status: 'beroperasi', lokasi_pit_id: 5, lokasi_pit_nama: 'PIT\u00a02C1' },
    { id: 2, nama: 'B', section: 'driver', status: 'beroperasi', lokasi_pit_id: 5, lokasi_pit_nama: 'PIT 2C1' },
    { id: 3, nama: 'C', section: 'driver', status: 'beroperasi', lokasi_pit_nama: 'PIT\u00a02C1' }
  ];
  const g = groupOdmonBoard(rows);
  assert.equal(g.length, 1);
  assert.equal(g[0].total, 3);
});

test('grouping: field baru tidak ada tidak membuat error; status tak dikenal = nostatus', async () => {
  const { groupOdmonBoard, countStatuses, getSubLine } = await load();
  const rows = [{ id: 1, nama: 'A', section: 'Operator', status: 'aneh' }, { id: 2, nama: 'B', section: 'driver', status: null }];
  const g = groupOdmonBoard(rows);
  assert.equal(g[0].categories[0].statuses[0].key, 'nostatus');
  assert.deepEqual(countStatuses(rows), { beroperasi: 0, standby: 0, breakdown: 0, nostatus: 2, total: 2 });
  assert.equal(typeof getSubLine(rows[0]), 'string');
});

test('ringkasan = jumlah kotak per status; per pit = jumlah kotak pit', async () => {
  const { groupOdmonBoard, countStatuses, summarizePit } = await load();
  const rows = [...many(3, 'Operator', 1, 'beroperasi', 'X'), ...many(2, 'driver', 1, 'standby', 'Y'), ...many(1, 'driver', 1, 'breakdown', 'Z'), ...many(2, 'driver', 2, null, null)];
  assert.deepEqual(countStatuses(rows), { beroperasi: 3, standby: 2, breakdown: 1, nostatus: 2, total: 8 });
  const g = groupOdmonBoard(rows);
  assert.deepEqual(summarizePit(g[0]), { beroperasi: 3, standby: 2, breakdown: 1, nostatus: 0, total: 6 });
});

test('label istilah: BEKERJA / MENUNGGU PERBAIKAN, tanpa Beroperasi/Breakdown', async () => {
  const { STATUS_LABELS, SUMMARY_LABELS, groupOdmonBoard, buildPersonTooltip } = await load();
  assert.equal(STATUS_LABELS.beroperasi, 'BEKERJA');
  assert.equal(STATUS_LABELS.breakdown, 'MENUNGGU PERBAIKAN');
  assert.equal(SUMMARY_LABELS.beroperasi, 'Bekerja');
  assert.equal(SUMMARY_LABELS.breakdown, 'Menunggu Perbaikan');
  const all = [...Object.values(STATUS_LABELS), ...Object.values(SUMMARY_LABELS)].join('|');
  assert.ok(!/beroperasi|breakdown/i.test(all));
  const g = groupOdmonBoard([mk('A', 'Operator', 1, 'breakdown', 'BOCOR')]);
  assert.equal(g[0].categories[0].statuses[0].label, 'MENUNGGU PERBAIKAN');
  assert.ok(!/beroperasi|breakdown/i.test(buildPersonTooltip(g[0].categories[0].statuses[0].units[0])));
  // file UI tidak memuat teks tampilan lama
  for (const f of ['index.js', 'components/SlideBoard.js']) {
    const src = fs.readFileSync(path.resolve(__dirname, '..', dir + f), 'utf8');
    assert.ok(!/label: 'Beroperasi'|label: 'Breakdown'|>Beroperasi<|>Breakdown</.test(src), f);
  }
});

test('kotak: baris kedua & tooltip', async () => {
  const { getSubLine, buildPersonTooltip } = await load();
  assert.equal(getSubLine({ status: 'beroperasi', kdunit: 'M 98', kegiatan_name: 'GETTING' }), 'M 98 · GETTING');
  assert.equal(getSubLine({ status: 'standby', kdunit: 'M 505', kegiatan_name: 'STANDBY AB SOLAR' }), 'M 505');
  assert.equal(getSubLine({ status: 'breakdown', kdunit: 'M 504', bd_kode_unit: 'M 504', bd_issue: 'Bocor hose' }), 'M 504 · Bocor hose');
  assert.equal(getSubLine({ status: 'breakdown', kdunit: 'M 504', kegiatan_name: 'BOCOR HOSE' }), 'M 504 · BOCOR HOSE');
  const tip = buildPersonTooltip({
    nama: 'Rahman Hadi', section: 'Operator', status: 'breakdown', lokasi_pit_nama: 'PIT 2C1', bd_source: 'daily_breakdown',
    bd_kode_unit: 'M 504', bd_since: '2026-11-18T08:30:00', bd_issue: 'Bocor hose', last_activity_date: '2026-11-17'
  });
  for (const part of ['Rahman Hadi · OPERATOR', 'Unit: M 504', 'Lokasi: PIT 2C1', 'sejak 18/11/2026 08:30', 'Keluhan: Bocor hose', 'Aktivitas terakhir 17 Nov']) assert.ok(tip.includes(part), part);
});

test('slide: per pit 10 kolom, pemecahan halaman (1/n), orang tanpa status tidak di slide pit', async () => {
  const { groupOdmonBoard, buildSlides, SLIDE_COLUMNS } = await load();
  assert.equal(SLIDE_COLUMNS, 10);
  const rows = [...many(5, 'Operator', 1, 'beroperasi', 'A'), ...many(45, 'driver', 1, 'beroperasi', 'B'), ...many(3, 'driver', 1, null, null), ...many(4, 'Operator', 2, 'standby', 'S')];
  const slides = buildSlides(groupOdmonBoard(rows), { cols: 10, capacityRows: 4 });
  const pit1 = slides.filter((s) => s.pitKey === 'id:1');
  assert.ok(pit1.length > 1);
  assert.ok(pit1.every((s) => s.pageCount === pit1.length));
  pit1.forEach((s) => s.sections.forEach((sec) => assert.ok(sec.units.length <= 40)));
  const shown = pit1.reduce((n, s) => n + s.sections.reduce((m, x) => m + x.units.length, 0), 0);
  assert.equal(shown, 50);
  assert.equal(pit1[0].summary.nostatus, 0);
  assert.equal(pit1[0].summary.total, 50);
  // semua halaman pit memuat Operator sebelum Driver
  assert.equal(pit1[0].sections[0].category.key, 'OPERATOR');
  const pit2 = slides.filter((s) => s.pitKey === 'id:2');
  assert.equal(pit2.length, 1);
  assert.equal(pit2[0].sections[0].kind.label, 'S');
});

test('slide terakhir BELUM ADA AKTIVITAS: operator atas, driver bawah, dipecah halaman', async () => {
  const { groupOdmonBoard, buildSlides, NO_ACTIVITY_TITLE, pitPosition } = await load();
  const rows = [
    ...many(2, 'driver', 1, 'beroperasi', 'A'),
    ...many(25, 'driver', null, null, null),
    ...many(14, 'Operator', 3, null, null),
    mk('Solo', 'Operator', 2, 'beroperasi', 'G')
  ];
  const slides = buildSlides(groupOdmonBoard(rows), { cols: 10, capacityRows: 3 });
  const none = slides.filter((s) => s.noActivity);
  assert.ok(none.length >= 2);
  assert.ok(none.every((s) => s.pitName === NO_ACTIVITY_TITLE && s.pageCount === none.length));
  // slide terakhir
  assert.deepEqual(slides.slice(-none.length), none);
  // total orang tanpa status
  const count = none.reduce((n, s) => n + s.sections.reduce((m, x) => m + x.units.length, 0), 0);
  assert.equal(count, 39);
  // Operator dulu, baru Driver
  const cats = none.flatMap((s) => s.sections.map((x) => x.category.key));
  assert.equal(cats[0], 'OPERATOR');
  assert.ok(cats.lastIndexOf('OPERATOR') < cats.indexOf('DRIVER'));
  // slide pit tidak memuat nostatus; pit yang hanya berisi nostatus tidak punya slide sendiri
  slides.filter((s) => !s.noActivity).forEach((s) => s.sections.forEach((x) => assert.notEqual(x.status.key, 'nostatus')));
  assert.deepEqual([...new Set(slides.filter((s) => !s.noActivity).map((s) => s.pitName))], ['Pit 1', 'Pit 2']);
  assert.deepEqual(pitPosition(slides, 0), { pitIndex: 1, pitCount: 2 });
});

test('tidak ada tanpa-status -> tidak ada slide BELUM ADA AKTIVITAS; data kosong -> tanpa slide', async () => {
  const { groupOdmonBoard, buildSlides } = await load();
  const s1 = buildSlides(groupOdmonBoard(many(3, 'driver', 1, 'beroperasi', 'A')), { capacityRows: 5 });
  assert.equal(s1.length, 1);
  assert.ok(!s1[0].noActivity);
  assert.equal(buildSlides(groupOdmonBoard([]), {}).length, 0);
});

test('resolveActiveIndex tetap di pit/halaman yang sama setelah refresh', async () => {
  const { resolveActiveIndex } = await load();
  const slides = [{ pitKey: 'a', page: 1 }, { pitKey: 'b', page: 1 }, { pitKey: 'b', page: 2 }, { pitKey: '__no_activity__', page: 1 }];
  assert.equal(resolveActiveIndex(slides, { pitKey: 'b', page: 2 }), 2);
  assert.equal(resolveActiveIndex(slides, { pitKey: 'b', page: 5 }), 2);
  assert.equal(resolveActiveIndex(slides, { pitKey: 'zz', page: 1 }, 1), 1);
});

test('SlideBoard: ukuran nama cukup kecil agar nama 30 karakter muat 2 baris (FIX-1 D-1)', () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', dir + 'components/SlideBoard.js'), 'utf8');
  const nameFont = Number(/const NAME_FONT_VW = ([\d.]+)/.exec(src)[1]);
  const boxPx = Number(/const BOX_PX_VW = ([\d.]+)/.exec(src)[1]);
  assert.ok(nameFont <= 0.82 && nameFont >= 0.7, `NAME_FONT_VW ${nameFont}`);
  assert.ok(boxPx <= 0.3, `BOX_PX_VW ${boxPx}`);
});
