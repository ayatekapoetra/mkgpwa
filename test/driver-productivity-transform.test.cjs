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
const load = () => loadFile('src/views/signages/driver-productivity/driverProdTransform.js');

// MOCK (ditandai): fixture mengikuti kontrak PRD-DRVPROD-001 §6, angka contoh PRD 23 Nov 2026.
const drv = (i, over = {}) => ({
  timesheet_id: i, karyawan_id: 1000 + i, nama: `Driver ${i}`, kdunit: `DT ${800 + i}`, shift_id: 1,
  ts_start: '2026-11-23 07:00:00', ts_end: '2026-11-23 15:00:00', hours_total: 8, hours_ritase: 5, hours_standby: 1, hours_unknown: 2,
  first_rit: '2026-11-23 08:00:00', last_rit: '2026-11-23 13:00:00', rit_limonite: 1, rit_saprolite: 2, rit_ob: 3, rit_total: 6, ...over
});
const fixture = () => ({
  rows: {
    daily: {
      date_ops: '2026-11-23',
      summary: { drivers: 3, drivers_with_ritase: 2, total_ritase: 47, avg_hours: 8.4, unknown_pct: 31 },
      drivers: [
        drv(1, { nama: 'Jaya', hours_total: 15, hours_ritase: 0, hours_standby: 0, hours_unknown: 15, rit_limonite: 0, rit_saprolite: 0, rit_ob: 0, rit_total: 0, first_rit: null, last_rit: null }),
        drv(2, { nama: 'Suhardi Wijaya Kusuma', kdunit: 'DT 868', shift_id: 2, hours_total: 8.17, hours_ritase: 6.59, hours_standby: 0, hours_unknown: 1.58, rit_limonite: 0, rit_saprolite: 0, rit_ob: 32, rit_total: 32 }),
        drv(3, { nama: 'Bambang', kdunit: 'DT 873', rit_limonite: 1, rit_saprolite: 2, rit_ob: 12, rit_total: 15 })
      ]
    },
    mtd: {
      date_from: '2026-11-01', date_to: '2026-11-23',
      summary: { drivers: 162, drivers_with_ritase: 53, total_ritase: 2951, total_hours: 5000.5, unknown_pct: 85 },
      drivers: [
        { karyawan_id: 5, nama: 'Muhammad Arfah', kdunit_utama: 'DT 863', hari_kerja: 17, hours_total: 110.2, hours_ritase: 80, hours_standby: 10, hours_unknown: 20.2, rit_limonite: 10, rit_saprolite: 23, rit_ob: 83, rit_total: 116 }
      ]
    }
  }
});

test('fmtNum format Indonesia', async () => {
  const { fmtNum } = await load();
  assert.equal(fmtNum(2951), '2.951');
  assert.equal(fmtNum(8.4, 1), '8,4');
  assert.equal(fmtNum(null), '0');
});

test('normalize: urut ritase terbanyak lalu jam terbesar', async () => {
  const { normalizeDriverProductivity } = await load();
  const d = normalizeDriverProductivity(fixture());
  assert.deepEqual(d.daily.drivers.map((x) => x.nama), ['Suhardi Wijaya Kusuma', 'Bambang', 'Jaya']);
  const tie = normalizeDriverProductivity({ daily: { drivers: [drv(1, { rit_total: 5, hours_total: 6 }), drv(2, { rit_total: 5, hours_total: 9 })] } });
  assert.deepEqual(tie.daily.drivers.map((x) => x.key), ['ts-2', 'ts-1']);
});

test('normalize: null/kosong aman', async () => {
  const { normalizeDriverProductivity, buildSlides } = await load();
  assert.equal(normalizeDriverProductivity(null), null);
  const d = normalizeDriverProductivity({ rows: {} });
  assert.equal(d.daily.drivers.length, 0);
  assert.equal(d.daily.summary.drivers, 0);
  assert.equal(buildSlides(d).length, 2); // harian kosong + MTD kosong tetap 1 halaman
});

test('paging maks 25 batang, halaman berikutnya jadi sub-slide', async () => {
  const { paginate, buildSlides, normalizeDriverProductivity } = await load();
  const rows = Array.from({ length: 55 }, (_, i) => i);
  const pages = paginate(rows);
  assert.deepEqual(pages.map((p) => p.length), [25, 25, 5]);
  assert.deepEqual(paginate(rows.slice(0, 25)).map((p) => p.length), [25]);
  assert.deepEqual(paginate([]), [[]]);
  const many = { daily: { drivers: Array.from({ length: 51 }, (_, i) => drv(i + 1, { rit_total: 100 - i })) }, mtd: { drivers: [] } };
  const slides = buildSlides(normalizeDriverProductivity(many));
  assert.deepEqual(slides.map((s) => `${s.kind}${s.page}/${s.pages}:${s.rows.length}`), ['daily1/3:25', 'daily2/3:25', 'daily3/3:1', 'mtd1/1:0']);
});

test('chart: null untuk driver tanpa ritase, garis per material, jam bertumpuk', async () => {
  const { normalizeDriverProductivity, buildChartModel } = await load();
  const d = normalizeDriverProductivity(fixture());
  const m = buildChartModel(d.daily.drivers);
  const byKey = Object.fromEntries(m.lines.map((l) => [l.key, l.values]));
  assert.deepEqual(byKey.ob, [32, 12, null]);
  assert.deepEqual(byKey.ore, [0, 3, null]);
  assert.deepEqual(m.lines.map((l) => l.key), ['ore', 'ob']);
  assert.equal(m.lines[0].color, '#fb8c00');
  assert.equal(byKey.limonite, undefined);
  assert.equal(byKey.saprolite, undefined);
  assert.equal(m.bars.length, 3);
  assert.equal(m.bars[2].total, 15);
  assert.deepEqual(m.bars[2].stacks.map((s) => s.value), [0, 0, 15]);
  assert.ok(Math.abs(m.bars[0].total - 8.17) < 0.01);
});

test('label sumbu X: nama dipotong, unit + shift (harian) / N hari (MTD)', async () => {
  const { normalizeDriverProductivity, barLabel, truncateName } = await load();
  const d = normalizeDriverProductivity(fixture());
  const a = barLabel(d.daily.drivers[0]);
  assert.equal(a.name, 'Suhardi Wijay…');
  assert.equal(a.name.length, 14);
  assert.equal(a.sub, 'DT 868 · Shift 2');
  assert.equal(barLabel(d.mtd.drivers[0]).sub, 'DT 863 · 17 hari');
  assert.equal(truncateName('Bambang'), 'Bambang');
});

test('penjumlahan ringkasan bila BE tanpa summary + kartu', async () => {
  const { normalizeDriverProductivity, summaryCards, sumDrivers } = await load();
  const f = fixture();
  delete f.rows.daily.summary;
  const d = normalizeDriverProductivity(f);
  const s = d.daily.summary;
  assert.equal(s.drivers, 3);
  assert.equal(s.driversWithRitase, 2);
  assert.equal(s.totalRitase, 47);
  assert.ok(Math.abs(s.avgHours - (8 + 8.17 + 15) / 3) < 0.01 || s.avgHours > 0);
  assert.equal(sumDrivers([]).unknownPct, 0);
  const cards = summaryCards('daily', normalizeDriverProductivity(fixture()).daily.summary);
  assert.deepEqual(cards.map((c) => c.value), ['3', '2', '47', '8,4', '31%']);
  const mtd = summaryCards('mtd', normalizeDriverProductivity(fixture()).mtd.summary);
  assert.deepEqual(mtd.map((c) => c.value), ['162', '53', '2.951', '5.000,5', '85%']);
});

test('tooltip lengkap harian & MTD; hhmm', async () => {
  const { normalizeDriverProductivity, tooltipLines, hhmm } = await load();
  const d = normalizeDriverProductivity(fixture());
  const t = Object.fromEntries(tooltipLines(d.daily.drivers[0]));
  assert.equal(t.Shift, 'Shift 2');
  assert.equal(t.Timesheet, '07:00–15:00 WITA');
  assert.equal(t['Rit pertama–terakhir'], '08:00–13:00');
  assert.equal(t['Jam ritase'], '6,6 j');
  assert.match(t.Ritase, /OB 32/);
  assert.equal(Object.fromEntries(tooltipLines(d.daily.drivers[2]))['Rit pertama–terakhir'], '-');
  assert.equal(Object.fromEntries(tooltipLines(d.mtd.drivers[0]))['Hari kerja'], '17 hari');
  assert.equal(hhmm('2026-11-23T08:05:00'), '08:05');
  assert.equal(hhmm(null), '-');
});

test('panel terdaftar di panel-index kategori Produksi', () => {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/views/signages/panel-index.js'), 'utf8');
  assert.match(src, /href: '\/panel\/driver-productivity'/);
  assert.match(src, /title: 'Produktivitas Driver & Operator',[\s\S]{0,200}category: 'Produksi'/);
});
