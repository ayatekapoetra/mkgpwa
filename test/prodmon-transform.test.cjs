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
const load = () => loadFile('src/views/signages/production-monitoring/prodmonTransform.js');

// Fixture mengikuti kontrak T1 (MORUT 2026-11-23, angka PRD).
const fixture = () => ({
  rows: {
    constants: { target_per_hour: 375, plan_weekly: 50000 },
    daily: {
      materials: [
        { key: 'SAPROLITE', label: 'Saprolite', tonnage: 2812, ritase: 103 },
        { key: 'LIMONITE', label: 'Limonite', tonnage: 2356, ritase: 62 },
        { key: 'OB', label: 'Overburden (OB)', tonnage: 3002, ritase: 79 }
      ],
      pits: [
        { pit_id: 1, pit_name: 'PIT C1 ITAMATRA', total: 1064, SAPROLITE: 1064, LIMONITE: 0, OB: 0 },
        { pit_id: 2, pit_name: 'PIT 2C1', total: 3686, SAPROLITE: 1178, LIMONITE: 1444, OB: 1064 },
        { pit_id: 3, pit_name: 'PIT E ITAMATRA', total: 3420, SAPROLITE: 570, LIMONITE: 912, OB: 1938 },
        { pit_id: 4, pit_name: 'PIT KOSONG', total: 0, SAPROLITE: 0, LIMONITE: 0, OB: 0 }
      ]
    },
    mtd: {
      month: '2026-11',
      totals: { SAPROLITE: 46436, LIMONITE: 35416, ORE: 81852 },
      plan_mtd: 250000,
      achievement_pct: 32.74,
      weeks: [
        { iso_week: 44, label: 'W44', start: '2026-11-01', end: '2026-11-01', current: false, SAPROLITE: 2736, LIMONITE: 0, ORE: 2736, plan: 50000 },
        { iso_week: 45, label: 'W45', current: false, SAPROLITE: 10450, LIMONITE: 7410, ORE: 17860, plan: 50000 },
        { iso_week: 46, label: 'W46', current: false, SAPROLITE: 18848, LIMONITE: 10146, ORE: 28994, plan: 50000 },
        { iso_week: 47, label: 'W47', current: false, SAPROLITE: 11590, LIMONITE: 15504, ORE: 27094, plan: 50000 },
        { iso_week: 48, label: 'W48', current: true, SAPROLITE: 2812, LIMONITE: 2356, ORE: 5168, plan: 50000 }
      ],
      pits: [{ pit_id: 1, pit_name: '2C2', ore: 380 }, { pit_id: 2, pit_name: 'PIT 2C1', ore: 59242 }],
      today_shift: { ds_ore: 3876, ns_ore: 988 }
    },
    hourly: {
      ore: [{ hour: '07', tonnage: 228 }, { hour: '08', tonnage: 228 }, { hour: '14', tonnage: 722 }, { hour: '01', tonnage: 100 }],
      ob: [],
      elapsed_slots: 16
    },
    loading: [
      { shift_id: 1, pit_id: 3, pit_name: 'PIT E ITAMATRA', first_load: '2026-11-23 07:28:00', last_load: '2026-11-23 13:46:00', start_delay_min: 28, end_early_min: 254 },
      { shift_id: 2, pit_id: 3, pit_name: 'PIT E ITAMATRA', first_load: '2026-11-23 19:20:00', last_load: '2026-11-24 01:56:00', start_delay_min: 20, end_early_min: 244 },
      { shift_id: 1, pit_id: 2, pit_name: 'PIT 2C1', first_load: '2026-11-23 07:57:00', last_load: '2026-11-23 17:00:00', start_delay_min: 57, end_early_min: 60 }
    ]
  }
});

test('slot jam: 24 slot urut 07..23,00..06, shift 1 = 12 slot pertama, slot kosong 0', async () => {
  const { buildHourSlots, SLOT_HOURS } = await load();
  assert.deepEqual(SLOT_HOURS.slice(0, 3), [7, 8, 9]);
  assert.deepEqual(SLOT_HOURS.slice(16, 20), [23, 0, 1, 2]);
  const slots = buildHourSlots([{ hour: '01', tonnage: 100 }, { hour: '07', tonnage: 228 }], { elapsedSlots: 24 });
  assert.equal(slots.length, 24);
  assert.equal(slots[0].tonnage, 228);
  assert.equal(slots[18].hour, 1);
  assert.equal(slots[18].tonnage, 100);
  assert.equal(slots[17].tonnage, 0);
  assert.equal(slots[11].shift, 1);
  assert.equal(slots[12].shift, 2);
});

test('kumulatif aktual hanya sampai slot berjalan; target kumulatif = 375 x slot; penanda jam berjalan', async () => {
  const { buildHourSlots, summarizeHourly } = await load();
  const slots = buildHourSlots([{ hour: '07', tonnage: 200 }, { hour: '08', tonnage: 300 }, { hour: '09', tonnage: 100 }], { elapsedSlots: 3 });
  assert.equal(slots[0].cumulative, 200);
  assert.equal(slots[1].cumulative, 500);
  assert.equal(slots[2].cumulative, 600);
  assert.equal(slots[3].cumulative, null);
  assert.equal(slots[0].target_cumulative, 375);
  assert.equal(slots[23].target_cumulative, 9000);
  assert.equal(slots.filter((s) => s.current).length, 1);
  assert.equal(slots[2].current, true);
  const sum = summarizeHourly(slots, { elapsedSlots: 3 });
  assert.equal(sum.actual, 600);
  assert.equal(sum.targetToNow, 1125);
  assert.ok(Math.abs(sum.achievementPct - (600 / 1125) * 100) < 1e-9);
  assert.deepEqual(sum.peak, { label: '08', tonnage: 300 });
  // hari lampau: 24 slot, tanpa penanda
  const past = buildHourSlots([], { elapsedSlots: 24 });
  assert.equal(past.filter((s) => s.current).length, 0);
  assert.equal(summarizeHourly(past, { elapsedSlots: 24 }).targetToNow, 9000);
  assert.equal(summarizeHourly(past, { elapsedSlots: 24 }).peak, null);
});

test('warna deviasi: <=15 hijau, 16-30 kuning, >30 merah', async () => {
  const { deviationLevel } = await load();
  assert.equal(deviationLevel(0), 'success');
  assert.equal(deviationLevel(15), 'success');
  assert.equal(deviationLevel(16), 'warning');
  assert.equal(deviationLevel(30), 'warning');
  assert.equal(deviationLevel(31), 'error');
  assert.equal(deviationLevel(409), 'error');
  assert.equal(deviationLevel(-5), 'success');
});

test('sumbu waktu = jendela shift (D6), shift 2 lintas tengah malam', async () => {
  const { windowPosition, shiftTicks, describeDeviation } = await load();
  assert.equal(windowPosition('2026-11-23 07:00:00', 1), 0);
  assert.equal(windowPosition('2026-11-23 18:00:00', 1), 1);
  assert.ok(Math.abs(windowPosition('2026-11-23 12:30:00', 1) - 5.5 / 11) < 1e-9);
  assert.equal(windowPosition('2026-11-23 19:00:00', 2), 0);
  assert.equal(windowPosition('2026-11-24 06:00:00', 2), 1);
  assert.ok(Math.abs(windowPosition('2026-11-24 01:00:00', 2) - 6 / 11) < 1e-9);
  assert.equal(shiftTicks(1).length, 12);
  assert.equal(shiftTicks(2)[6].label, '01');
  assert.equal(describeDeviation('start', 28), 'terlambat 28 mnt');
  assert.equal(describeDeviation('end', 60), 'selesai lebih awal 60 mnt');
});

test('minggu: label * untuk minggu berjalan, kumulatif = penjumlahan, plan 50.000, pencapaian', async () => {
  const { buildWeeks, achievementPct } = await load();
  const weeks = buildWeeks(fixture().rows.mtd.weeks);
  assert.deepEqual(weeks.map((w) => w.label), ['W44', 'W45', 'W46', 'W47', 'W48*']);
  assert.deepEqual(weeks.map((w) => w.cumulative), [2736, 20596, 49590, 76684, 81852]);
  assert.ok(weeks.every((w) => w.plan === 50000));
  assert.equal(weeks[1].ORE, 17860);
  assert.equal(Math.round(achievementPct(81852, 250000)), 33);
  assert.equal(achievementPct(10, 0), 0);
});

test('loading: 4 panel (Start/End x DS/NS), pit tanpa ritase di shift tsb = empty, warna sesuai ambang', async () => {
  const { buildLoadingPanels } = await load();
  const panels = buildLoadingPanels(fixture().rows.loading);
  assert.deepEqual(panels.map((p) => p.title), ['Start Day Shift', 'End Day Shift', 'Start Night Shift', 'End Night Shift']);
  assert.deepEqual(panels.map((p) => p.planLabel), ['07:00', '18:00', '19:00', '06:00']);
  const startDs = panels[0].rows;
  assert.equal(startDs.find((r) => r.name === 'PIT E ITAMATRA').time, '07:28');
  assert.equal(startDs.find((r) => r.name === 'PIT E ITAMATRA').level, 'warning');
  assert.equal(startDs.find((r) => r.name === 'PIT 2C1').level, 'error');
  const startNs = panels[2].rows;
  assert.equal(startNs.find((r) => r.name === 'PIT 2C1').empty, true);
  const endNs = panels[3].rows.find((r) => r.name === 'PIT E ITAMATRA');
  assert.equal(endNs.time, '01:56');
  assert.equal(endNs.level, 'error');
});

test('normalizeSummary: daily per material & pit (pit total 0 dibuang, urut besar->kecil), jumlah konsisten', async () => {
  const { normalizeSummary, fmtNum } = await load();
  const d = normalizeSummary(fixture());
  assert.equal(d.daily.total, 8170);
  assert.equal(d.daily.ore, 5168);
  assert.deepEqual(d.daily.pits.map((p) => p.name), ['PIT 2C1', 'PIT E ITAMATRA', 'PIT C1 ITAMATRA']);
  d.daily.pits.forEach((p) => assert.equal(p.SAPROLITE + p.LIMONITE + p.OB, p.total));
  assert.equal(d.mtd.ore, 81852);
  assert.equal(d.mtd.planMtd, 250000);
  assert.equal(d.mtd.ds + d.mtd.ns, 4864);
  assert.deepEqual(d.mtd.pits.map((p) => p.name), ['PIT 2C1', '2C2']);
  assert.equal(d.hourly.elapsed, 16);
  assert.equal(d.hourly.ore.slots.length, 24);
  assert.equal(d.hourly.ob.slots.length, 24);
  assert.equal(fmtNum(2812), '2.812');
  assert.equal(fmtNum(81852), '81.852');
  assert.equal(fmtNum(86.4, 0), '86');
  assert.equal(normalizeSummary(null), null);
  // respons kosong tidak melempar error
  assert.ok(normalizeSummary({ rows: {} }));
});

test('niceScale: sumbu bagus kelipatan, tidak nol', async () => {
  const { niceScale } = await load();
  assert.deepEqual(niceScale(3686, 4), { max: 4000, step: 1000, ticks: 4 });
  assert.equal(niceScale(0, 4).max, 4);
  assert.ok(niceScale(722, 4).max >= 722);
});
