const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const cache = {};
async function loadFile(file) {
  if (cache[file]) return cache[file];
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  const dir = path.dirname(path.resolve(__dirname, '..', file));
  const req = (n) => {
    if (n.startsWith('./')) {
      const f = path.relative(path.resolve(__dirname, '..'), path.resolve(dir, n)) + '.js';
      return cache[f] || (() => { throw new Error(`preload ${f}`); })();
    }
    return require(n);
  };
  new Function('module', 'exports', 'require', code)(module, module.exports, req);
  cache[file] = module.exports;
  return module.exports;
}
const BASE = 'src/views/signages/driver-productivity/';
const load = async () => {
  await loadFile(`${BASE}driverProdTransform.js`);
  return loadFile(`${BASE}operatorProdTransform.js`);
};

// MOCK (ditandai): fixture mengikuti kontrak PRD-OPRPROD-001 §6.
const op = (i, over = {}) => ({
  timesheet_id: i, karyawan_id: 2000 + i, nama: `Operator ${i}`, kdunit: `M ${i}`, tipe_alat: 'excavator', is_excavator: true, shift_id: 1,
  ts_start: '2026-11-23 07:00:00', ts_end: '2026-11-23 18:00:00', hours_total: 11, hours_ritase: 0, hours_standby: 0, hours_stripping: 0,
  hours_getting: 11, hours_unloading: 0, hours_lain: 0, hours_unknown: 0, first_rit: null, last_rit: null,
  rit_limonite: 0, rit_saprolite: 0, rit_ob: 0, rit_total: 0, ...over
});
const rit = (i, n, over = {}) => op(i, { hours_ritase: 6.6, hours_getting: 0, hours_lain: 4.4, rit_ob: n, rit_total: n, first_rit: '2026-11-23 08:00:00', last_rit: '2026-11-23 14:36:00', ...over });
const raw = (daily, mtd = []) => ({ rows: { daily: { date_ops: '2026-11-23', summary: null, operators: daily }, mtd: { date_from: '2026-11-01', date_to: '2026-11-23', summary: null, operators: mtd } } });

test('warna & urutan tumpukan sesuai PRD R9', async () => {
  const t = await load();
  assert.deepEqual(t.OP_STACK_ORDER.map((s) => s.key), ['ritase', 'getting', 'stripping', 'unloading', 'lain', 'standby', 'unknown']);
  assert.deepEqual(t.OP_HOUR_COLORS, {
    ritase: '#22C55E', getting: '#D2B48C', stripping: '#FACC15', unloading: '#7E22CE', lain: '#3B82F6', standby: '#F59E0B', unknown: '#64748B'
  });
  assert.equal(t.OP_MATERIAL_COLORS.ob, '#C084FC');
  const d = t.normalizeOperatorProductivity(raw([rit(1, 5)]));
  const m = t.buildOperatorChartModel(d.daily.operators);
  assert.deepEqual(m.bars[0].stacks.map((s) => s.key), ['ritase', 'getting', 'stripping', 'unloading', 'lain', 'standby', 'unknown']);
  assert.equal(m.bars[0].stacks[0].color, '#22C55E');
});

test('urutan baris dari API tidak diurutkan ulang (excavator dulu, lalu alat lain)', async () => {
  const t = await load();
  const rows = [op(1), rit(2, 9), op(3, { is_excavator: false, tipe_alat: 'dozer' })];
  const d = t.normalizeOperatorProductivity(raw(rows));
  assert.deepEqual(d.daily.operators.map((r) => r.karyawanId), [2001, 2002, 2003]);
});

test('paging 25 batang per slide; Harian lalu MTD; kind op-*', async () => {
  const t = await load();
  const rows = Array.from({ length: 60 }, (_, i) => op(i + 1));
  const mtd = Array.from({ length: 26 }, (_, i) => ({ karyawan_id: i + 1, nama: `M${i}`, kdunit_utama: 'M 1', is_excavator: true, hari_kerja: 3, hours_total: 10 }));
  const slides = t.buildOperatorSlides(t.normalizeOperatorProductivity(raw(rows, mtd)));
  assert.deepEqual(slides.map((s) => [s.kind, s.page, s.pages, s.rows.length]), [
    ['op-daily', 1, 3, 25], ['op-daily', 2, 3, 25], ['op-daily', 3, 3, 10], ['op-mtd', 1, 2, 25], ['op-mtd', 2, 2, 1]
  ]);
  assert.ok(slides.every((s) => s.group === 'operator'));
});

test('pemisah kelompok hanya di halaman dengan perpindahan excavator -> alat lain', async () => {
  const t = await load();
  const rows = [op(1), op(2), op(3, { is_excavator: false }), op(4, { is_excavator: false })];
  const m = t.buildOperatorChartModel(t.normalizeOperatorProductivity(raw(rows)).daily.operators);
  assert.equal(m.breakIndex, 2);
  assert.deepEqual(m.groups, [{ label: 'EXCAVATOR', start: 0 }, { label: 'ALAT BERAT LAIN', start: 2 }]);
  const onlyExc = t.buildOperatorChartModel(t.normalizeOperatorProductivity(raw([op(1), op(2)])).daily.operators);
  assert.equal(onlyExc.breakIndex, -1);
  assert.deepEqual(onlyExc.groups, [{ label: 'EXCAVATOR', start: 0 }]);
  const onlyOther = t.buildOperatorChartModel(t.normalizeOperatorProductivity(raw([op(1, { is_excavator: false })])).daily.operators);
  assert.equal(onlyOther.breakIndex, -1);
  assert.deepEqual(onlyOther.groups, [{ label: 'ALAT BERAT LAIN', start: 0 }]);
});

test('garis ritase hanya untuk baris dengan ritase; label sumbu-X dipotong >15 huruf', async () => {
  const t = await load();
  const rows = [rit(1, 51, { nama: 'Agus Prawira Wijaya', shift_id: 2 }), op(2)];
  const d = t.normalizeOperatorProductivity(raw(rows));
  const m = t.buildOperatorChartModel(d.daily.operators);
  assert.deepEqual(m.lines.find((l) => l.key === 'ob').values, [51, null]);
  assert.deepEqual(m.lines.map((l) => l.name), ['Rit Limonite', 'Rit Saprolite', 'Rit OB']);
  assert.equal(m.bars[0].name, 'Agus Prawira W…');
  assert.equal(m.bars[0].sub, 'M 1 · Shift 2');
  assert.equal(d.daily.operators[0].nama, 'Agus Prawira Wijaya');
  const mt = t.operatorBarLabel(t.normalizeOperatorProductivity(raw([], [{ karyawan_id: 1, nama: 'Zulfikar', kdunit_utama: 'M 102', hari_kerja: 20, hours_total: 195.5 }])).mtd.operators[0]);
  assert.deepEqual(mt, { name: 'Zulfikar', sub: 'M 102 · 20 hari' });
});

test('kartu: 5 kartu; ringkasan dihitung dari baris bila BE tanpa summary; summary BE dipakai bila ada', async () => {
  const t = await load();
  const rows = [rit(1, 10, { hours_getting: 2, hours_stripping: 1, hours_total: 10 }), op(2, { hours_total: 10, hours_getting: 8, hours_stripping: 0 })];
  const d = t.normalizeOperatorProductivity(raw(rows));
  const cards = t.operatorSummaryCards('op-daily', d.daily.summary);
  assert.deepEqual(cards.map((c) => c.label), ['Operator bertimesheet', 'Operator dengan ritase', 'Total ritase', 'Porsi getting', 'Porsi stripping']);
  assert.deepEqual(cards.map((c) => c.value), ['2', '1', '10', '50%', '5%']);
  const r2 = raw(rows);
  r2.rows.daily.summary = { operators: 103, operators_with_ritase: 8, total_ritase: 187, getting_pct: 17.8, stripping_pct: 19.8 };
  const c2 = t.operatorSummaryCards('op-daily', t.normalizeOperatorProductivity(r2).daily.summary);
  assert.deepEqual(c2.map((c) => c.value), ['103', '8', '187', '18%', '20%']);
});

test('tooltip memuat tipe alat, semua bagian jam, dan ritase per material', async () => {
  const t = await load();
  const row = t.normalizeOperatorProductivity(raw([rit(1, 7, { tipe_alat: 'excavator' })])).daily.operators[0];
  const keys = t.operatorTooltipLines(row).map(([k]) => k);
  ['Tipe alat', 'Jam ritase', 'Jam getting', 'Jam stripping', 'Jam unloading', 'Jam kegiatan lain', 'Jam standby', 'Jam unknown', 'Ritase'].forEach((k) => assert.ok(keys.includes(k), k));
});

test('respons kosong / tidak valid -> null / tanpa slide; slide error terpisah', async () => {
  const t = await load();
  assert.equal(t.normalizeOperatorProductivity(null), null);
  assert.deepEqual(t.buildOperatorSlides(null), []);
  assert.equal(t.buildOperatorErrorSlide('x').kind, 'op-error');
});

test('FIX-1 D-1: driver kosong + operator ada -> 1 slide driver kosong + n operator; driver ada -> tetap sama', async () => {
  const t = await load();
  const d = t.normalizeOperatorProductivity(raw([rit(1, 5)], [rit(1, 9)]));
  const opN = t.buildOperatorSlides(d).length;
  const empty = t.composeSlides([], true, d, null);
  assert.equal(empty.length, 1 + opN);
  assert.deepEqual(empty[0], { kind: 'daily', page: 1, pages: 1, rows: [], offset: 0 });
  assert.ok(empty.slice(1).every((s) => s.group === 'operator'));
  const drv = [{ kind: 'daily', page: 1, pages: 1, rows: [{}], offset: 0 }];
  assert.deepEqual(t.composeSlides(drv, true, d, null), [...drv, ...t.buildOperatorSlides(d)]);
  assert.equal(t.composeSlides([], true, null, 'err')[1].kind, 'op-error');
  assert.deepEqual(t.composeSlides(drv, true, null, null), drv);
  assert.deepEqual(t.composeSlides([], false, d, null), []);
});
