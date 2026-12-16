const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file, deps = {}) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (n) => deps[n] || require(n));
  return module.exports;
}

async function load() {
  const mining = await loadFile('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  return loadFile('src/views/signages/breakdown/breakdownPanelTransform.js', {
    '../mining-dashboard/miningDashboardTransform': mining
  });
}

test('AC-04: statusSeriesFor menghasilkan 2 batang HE vs DT berdampingan dari rows.he/rows.dt', async () => {
  const { statusSeriesFor } = await load();
  const series = statusSeriesFor({ labels: ['Menunggu Teknisi', 'Menunggu Part', 'Sedang Dikerjakan', 'Maintenance'], he: [3, 1, 2, 0], dt: [5, 0, 1, 2] });
  assert.deepEqual(series.map((s) => s.name), ['HE', 'DT']);
  assert.deepEqual(series[0].data, [3, 1, 2, 0]);
  assert.deepEqual(series[1].data, [5, 0, 1, 2]);
});

test('statusSeriesFor fail closed: tanpa data mengembalikan array kosong (bukan nol palsu)', async () => {
  const { statusSeriesFor } = await load();
  assert.deepEqual(statusSeriesFor(null), []);
  assert.deepEqual(statusSeriesFor(undefined), []);
});

test('decodeStatusByCategory (AC-03/AC-04): menolak payload tanpa rows.labels/he/dt (fail closed)', async () => {
  const { decodeStatusByCategory } = await load();
  assert.throws(() => decodeStatusByCategory({ diagnostic: { error: false }, rows: { he: [1] } }));
  assert.throws(() => decodeStatusByCategory({ diagnostic: { error: true, message: 'boom' } }));
  const rows = decodeStatusByCategory({ diagnostic: { error: false }, rows: { labels: ['Menunggu Teknisi'], he: [1], dt: [2] } });
  assert.deepEqual(rows.he, [1]);
  assert.deepEqual(rows.dt, [2]);
});

test('decodeTop10Metrics (AC-05): butuh keempat metrik MA/MTTFS/MTTR/MTBS sebagai array', async () => {
  const { decodeTop10Metrics } = await load();
  assert.throws(() => decodeTop10Metrics({ diagnostic: { error: false }, rows: { ma: [] } }));
  const rows = decodeTop10Metrics({ diagnostic: { error: false }, rows: { ma: [], mttfs: [], mttr: [], mtbs: [] } });
  assert.deepEqual(Object.keys(rows).sort(), ['ma', 'mtbs', 'mttfs', 'mttr']);
});

test('decodeTop10Metrics: MTTFS boleh lebih pendek dari 10 (unit tanpa event servis dikecualikan, bukan 0)', async () => {
  const { decodeTop10Metrics } = await load();
  const rows = decodeTop10Metrics({
    diagnostic: { error: false },
    rows: {
      ma: Array.from({ length: 10 }, (_, i) => ({ equipment_id: i, kode: `HE${i}`, value: i })),
      mttfs: [{ equipment_id: 3, kode: 'HE3', value: 48 }],
      mttr: [],
      mtbs: []
    }
  });
  assert.equal(rows.mttfs.length, 1);
  assert.equal(rows.ma.length, 10);
});

// KOREKSI owner (16 Des 2026, GANTIKAN conditional formatting t_c076fbd5):
// "data bar gradient fill" — resolveMetricStatus & metricBarPercent BACA
// field `unit` PER-ROW (t_598ff343, commit 474be39e), bukan isDt statis.
test('resolveMetricStatus: MA merah<80, kuning<90, hijau>=90 (unit % selalu, HE & DT sama)', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('ma', 79.9, '%'), 'error');
  assert.equal(resolveMetricStatus('ma', 85, '%'), 'warning');
  assert.equal(resolveMetricStatus('ma', 90, '%'), 'success');
  assert.equal(resolveMetricStatus('ma', 99, '%'), 'success');
});

test('resolveMetricStatus: MTTFS unit=jam merah<150, kuning<200, hijau>=200 (HE ATAU DT fallback)', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('mttfs', 100, 'jam'), 'error');
  assert.equal(resolveMetricStatus('mttfs', 180, 'jam'), 'warning');
  assert.equal(resolveMetricStatus('mttfs', 200, 'jam'), 'success');
});

test('resolveMetricStatus: MTTFS unit=km merah<1500, kuning<2000, hijau>=2000 (DT data km valid)', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('mttfs', 1000, 'km'), 'error');
  assert.equal(resolveMetricStatus('mttfs', 1800, 'km'), 'warning');
  assert.equal(resolveMetricStatus('mttfs', 2000, 'km'), 'success');
});

test('resolveMetricStatus: MTTR arah TERBALIK — merah>8, kuning>5 (<=8), hijau<=5 (unit jam selalu, HE & DT sama)', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('mttr', 8.1, 'jam'), 'error');
  assert.equal(resolveMetricStatus('mttr', 8, 'jam'), 'warning');
  assert.equal(resolveMetricStatus('mttr', 6, 'jam'), 'warning');
  assert.equal(resolveMetricStatus('mttr', 5, 'jam'), 'success');
  assert.equal(resolveMetricStatus('mttr', 0, 'jam'), 'success');
});

test('resolveMetricStatus: MTBS unit=jam merah<75, kuning<100, hijau>=100', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('mtbs', 74.9, 'jam'), 'error');
  assert.equal(resolveMetricStatus('mtbs', 90, 'jam'), 'warning');
  assert.equal(resolveMetricStatus('mtbs', 100, 'jam'), 'success');
});

test('resolveMetricStatus: MTBS unit=km merah<750, kuning<1000, hijau>=1000 (DT data km valid)', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('mtbs', 500, 'km'), 'error');
  assert.equal(resolveMetricStatus('mtbs', 900, 'km'), 'warning');
  assert.equal(resolveMetricStatus('mtbs', 1000, 'km'), 'success');
});

test('resolveMetricStatus: fail closed — value non-finite/null -> null (tidak terlihat "baik")', async () => {
  const { resolveMetricStatus } = await load();
  assert.equal(resolveMetricStatus('ma', null, '%'), null);
  assert.equal(resolveMetricStatus('ma', undefined, '%'), null);
  assert.equal(resolveMetricStatus('ma', NaN, '%'), null);
  assert.equal(resolveMetricStatus('unknown-metric', 50, 'jam'), null);
});

// KOREKSI owner (16 Des 2026): data bar gradient fill — metricBarPercent
// menormalisasi value jadi 0-100% antara titik "merah" (bad, 0%) dan "hijau"
// (good, 100%), dipakai sbg width bar gradient di Top10Column.
test('metricBarPercent: normalisasi linear antara bad(0%) dan good(100%), clamp 0-100 (zona warning/success TIDAK berubah)', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('ma', 85, '%'), 50); // (85-80)/(90-80)*100
  assert.equal(metricBarPercent('ma', 100, '%'), 100); // clamp atas
  assert.equal(metricBarPercent('ma', 80, '%'), 4); // persis di titik bad -> raw=0, bukan zona error, clamp ke min 4%
});

test('metricBarPercent: arah terbalik MTTR (value tinggi = buruk) tetap ternormalisasi benar (zona warning/success TIDAK berubah)', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('mttr', 8, 'jam'), 4); // di titik bad -> dekat 0%, clamp ke min 4%
  assert.equal(metricBarPercent('mttr', 5, 'jam'), 100); // di titik good -> 100%
  assert.equal(metricBarPercent('mttr', 6.5, 'jam'), 50); // (6.5-8)/(5-8)*100 = 50
});

// BUGFIX owner (16 Des 2026, kartu t_ed4fbb73, screenshot Slide 3/DT): zona
// ERROR (value LEBIH BURUK dari bad) sebelumnya SEMUA di-clamp rata ke
// minimum 4% — bug ini membuat unit sangat parah (mis. DT 863 MTBS=1,58 jam)
// tampil SAMA PENDEK dgn unit yg cuma sedikit lebih buruk dari bad (mis.
// DT 881 MTBS=48,82 jam). Sekarang zona error pakai skala severitas sendiri:
// severity = |value-bad|/bad*100, makin jauh dari bad (makin parah) makin
// panjang bar, TIDAK LAGI clamp seragam ke 4%.
test('metricBarPercent BUGFIX: zona error MTBS — value jauh di bawah bad mendekati 100%, bukan clamp 4%', async () => {
  const { metricBarPercent } = await load();
  // Skenario nyata owner: DT 863 (1,58 jam) harus JAUH lebih panjang dari DT 881 (48,82 jam)
  const dt863 = metricBarPercent('mtbs', 1.58, 'jam'); // bad=75, good=100
  const dt881 = metricBarPercent('mtbs', 48.82, 'jam');
  assert.ok(dt863 > 90, `DT863 severity harus mendekati 100%, dapat ${dt863}`);
  assert.ok(Math.abs(dt881 - 34.9) < 1, `DT881 severity ~34.9%, dapat ${dt881}`);
  assert.ok(dt863 > dt881, 'unit lebih parah (nilai lebih rendah) harus punya bar LEBIH PANJANG');
});

test('metricBarPercent BUGFIX: zona error — value sedikit di bawah bad mendekati 0-4% (baru masuk merah)', async () => {
  const { metricBarPercent } = await load();
  const barPct = metricBarPercent('mtbs', 74.9, 'jam'); // bad=75, baru 0.1 di bawah ambang
  assert.ok(barPct >= 4 && barPct < 5, `value baru lewat bad harus dekat minimum 4%, dapat ${barPct}`);
});

test('metricBarPercent BUGFIX: beberapa severitas berbeda di zona error -> barPct berbeda & urutan sesuai severitas', async () => {
  const { metricBarPercent } = await load();
  // MA: bad=80, good=90 — makin rendah value makin parah
  const low = metricBarPercent('ma', 70, '%'); // sedikit di bawah bad
  const mid = metricBarPercent('ma', 40, '%'); // cukup parah
  const extreme = metricBarPercent('ma', 10, '%'); // sangat parah
  assert.ok(low < mid && mid < extreme, `urutan severitas harus naik: ${low} < ${mid} < ${extreme}`);
  assert.ok(extreme <= 100, 'tidak boleh melebihi 100%');
});

test('metricBarPercent BUGFIX: zona error MTTR (arah terbalik, value tinggi = buruk) -> makin tinggi makin panjang', async () => {
  const { metricBarPercent } = await load();
  // MTTR: bad=8, good=5 — makin tinggi value makin parah
  const slight = metricBarPercent('mttr', 8.1, 'jam'); // baru sedikit melebihi bad
  const extreme = metricBarPercent('mttr', 16, 'jam'); // 2x bad, sangat parah
  assert.ok(slight >= 4 && slight < 5, `baru lewat bad harus dekat minimum 4%, dapat ${slight}`);
  assert.equal(extreme, 100); // 2x bad -> skala severity penuh 100%
  assert.ok(extreme > slight, 'value lebih ekstrem harus punya bar lebih panjang');
});

test('metricBarPercent: unit km vs jam pakai threshold berbeda utk MTTFS/MTBS', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('mttfs', 1750, 'km'), 50); // (1750-1500)/(2000-1500)*100
  assert.equal(metricBarPercent('mttfs', 175, 'jam'), 50); // (175-150)/(200-150)*100
  assert.equal(metricBarPercent('mtbs', 875, 'km'), 50);
  assert.equal(metricBarPercent('mtbs', 87.5, 'jam'), 50);
});

test('metricBarPercent: fail closed — value non-finite/metric tak dikenal -> 0 (tanpa bar)', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('ma', null, '%'), 0);
  assert.equal(metricBarPercent('ma', NaN, '%'), 0);
  assert.equal(metricBarPercent('unknown-metric', 50, 'jam'), 0);
});

// resolveRowUnit: satuan tampil PER-BARIS (t_b1b4fc7e) — MA='%' statis,
// MTTR='jam' statis, MTTFS/MTBS baca field `unit` dari row BE (HE tidak
// kirim field unit -> default 'jam').
test('resolveRowUnit: MA selalu %, MTTR selalu jam, terlepas dari field unit row', async () => {
  const { resolveRowUnit } = await load();
  assert.equal(resolveRowUnit({ key: 'ma', unit: '%' }, { unit: 'km' }), '%');
  assert.equal(resolveRowUnit({ key: 'mttr', unit: 'jam' }, { unit: 'km' }), 'jam');
});

test('resolveRowUnit: MTTFS/MTBS baca field unit row BE — km kalau data km valid, jam kalau fallback/HE', async () => {
  const { resolveRowUnit } = await load();
  assert.equal(resolveRowUnit({ key: 'mttfs', unit: 'jam' }, { unit: 'km', value: 1800 }), 'km');
  assert.equal(resolveRowUnit({ key: 'mttfs', unit: 'jam' }, { unit: 'jam', value: 180 }), 'jam');
  assert.equal(resolveRowUnit({ key: 'mttfs', unit: 'jam' }, { value: 180 }), 'jam'); // HE: field unit absen -> default jam
  assert.equal(resolveRowUnit({ key: 'mtbs', unit: 'jam' }, { unit: 'km', value: 900 }), 'km');
});

test('decodeRootCauseDaily (AC-09): butuh rows.categories + rows.series array (jumlah series tidak di-hardcode)', async () => {
  const { decodeRootCauseDaily } = await load();
  assert.throws(() => decodeRootCauseDaily({ diagnostic: { error: false }, rows: { series: [] } }));
  const rc = decodeRootCauseDaily({
    diagnostic: { error: false },
    rows: { categories: ['2026-12-01'], series: [{ name: 'Menunggu Teknisi (WT)', data: [1] }] }
  });
  assert.deepEqual(rc.categories, ['2026-12-01']);
  assert.equal(rc.series.length, 1);
});

test('decodeDtReadiness (AC-10): butuh rows.categories/series/readiness_pct/unknown', async () => {
  const { decodeDtReadiness } = await load();
  assert.throws(() => decodeDtReadiness({ diagnostic: { error: false }, rows: { categories: ['01'] } }));
  const rd = decodeDtReadiness({
    diagnostic: { error: false },
    rows: {
      categories: ['2026-12-01'],
      series: [{ name: 'Running', data: [1] }, { name: 'Breakdown', data: [1] }],
      unknown: [1],
      readiness_pct: [50]
    }
  });
  assert.deepEqual(rd.categories, ['2026-12-01']);
  assert.deepEqual(rd.unknown, [1]);
  assert.deepEqual(rd.readiness_pct, [50]);
});

test('presentationReducer: go/tick membungkus modulo 7 slide (bukan 3 seperti MINEDASH)', async () => {
  const { presentationReducer, INITIAL_PRESENTATION, SLIDE_COUNT } = await load();
  assert.equal(SLIDE_COUNT, 7);
  let state = presentationReducer(INITIAL_PRESENTATION, { type: 'go', delta: -1 });
  assert.equal(state.index, 6);
  state = presentationReducer({ ...state, index: 6 }, { type: 'go', delta: 1 });
  assert.equal(state.index, 0);
  state = presentationReducer({ running: true, paused: false, countdown: 1, index: 6 }, { type: 'tick' });
  assert.equal(state.index, 0);
  assert.equal(state.countdown, 15);
});

test('firstOfMonthWita/todayWita: format YYYY-MM-DD, firstOfMonth selalu tanggal 01', async () => {
  const { todayWita, firstOfMonthWita } = await load();
  assert.match(todayWita(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(firstOfMonthWita(), /^\d{4}-\d{2}-01$/);
});

// Revisi owner 16 Des 2026 (t_533fce42): dropdown "Jenis Alat" 6+1 pilihan
// Slide 6 & 7, kontrak query param dari BE (t_bb2dd6ea, commit b6e868bb).
test('JENIS_ALAT_OPTIONS: 6 pilihan + "Semua Jenis", label "Compactor" (BUKAN "Vibro")', async () => {
  const { JENIS_ALAT_OPTIONS, JENIS_ALAT_DEFAULT } = await load();
  assert.equal(JENIS_ALAT_OPTIONS.length, 7);
  assert.deepEqual(JENIS_ALAT_OPTIONS.map((o) => o.label), [
    'DT 12 Roda', 'DT 10 Roda', 'Excavator', 'Dozer', 'Motor Grader', 'Compactor', 'Semua Jenis'
  ]);
  assert.equal(JENIS_ALAT_OPTIONS.some((o) => o.label === 'Vibro'), false);
  assert.equal(JENIS_ALAT_DEFAULT, 'tiretype:12');
});

test('resolveJenisAlatParams: setiap pilihan mengirim HANYA SALAH SATU param (tiretype XOR equipment_type)', async () => {
  const { resolveJenisAlatParams } = await load();
  assert.deepEqual(resolveJenisAlatParams('tiretype:12'), { tiretype: '12', equipmentType: undefined });
  assert.deepEqual(resolveJenisAlatParams('tiretype:10'), { tiretype: '10', equipmentType: undefined });
  assert.deepEqual(resolveJenisAlatParams('equipment_type:excavator'), { tiretype: undefined, equipmentType: 'excavator' });
  assert.deepEqual(resolveJenisAlatParams('equipment_type:dozer'), { tiretype: undefined, equipmentType: 'dozer' });
  assert.deepEqual(resolveJenisAlatParams('equipment_type:motorgrader'), { tiretype: undefined, equipmentType: 'motorgrader' });
  assert.deepEqual(resolveJenisAlatParams('equipment_type:compactor'), { tiretype: undefined, equipmentType: 'compactor' });
});

test('resolveJenisAlatParams: "Semua Jenis" (value kosong) dan input tak dikenal -> keduanya undefined (BE fallback DT 12 Roda)', async () => {
  const { resolveJenisAlatParams } = await load();
  assert.deepEqual(resolveJenisAlatParams(''), { tiretype: undefined, equipmentType: undefined });
  assert.deepEqual(resolveJenisAlatParams(undefined), { tiretype: undefined, equipmentType: undefined });
  assert.deepEqual(resolveJenisAlatParams('garbage'), { tiretype: undefined, equipmentType: undefined });
});

test('api/breakdown-panel.js: hook Slide 6 & 7 kirim tiretype/equipment_type mutually exclusive, TIDAK kirim ctg lagi', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/api/breakdown-panel.js'), 'utf8');
  assert.match(content, /equipment_type:\s*equipmentType/, 'harus mengirim equipment_type dari param equipmentType');
  assert.match(content, /tiretype:\s*equipmentType\s*\?\s*undefined\s*:\s*tiretype/, 'tiretype harus diabaikan saat equipmentType terisi (mutually exclusive)');
  assert.doesNotMatch(content, /ctg,/, 'param ctg tidak boleh dikirim lagi (BE tentukan otomatis)');
});

// BUGFIX owner (16 Des 2026, t_be040de5): data bar HARUS pakai SATU warna
// status per-baris (bukan gradient 3-warna statis merah->kuning->hijau yang
// membuat value SANGAT BAIK tetap kelihatan merah di sepertiga kiri bar).
test('BreakdownSlides.js Top10Column: TIDAK ADA lagi gradient 3-warna statis (error,warning,success dicampur dalam satu bar)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/views/signages/breakdown/BreakdownSlides.js'), 'utf8');
  assert.doesNotMatch(
    content,
    /linear-gradient\(to right,\s*\$\{theme\.palette\.error\.main\},\s*\$\{theme\.palette\.warning\.main\},\s*\$\{theme\.palette\.success\.main\}\}?\)/,
    'bar TIDAK BOLEH lagi pakai gradient 3-warna tetap (error+warning+success dalam satu bar)'
  );
});

test('BreakdownSlides.js Top10Column: bar PER-BARIS dihitung dari resolveMetricStatus (SATU warna status, bukan 3-warna campur)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/views/signages/breakdown/BreakdownSlides.js'), 'utf8');
  assert.match(content, /resolveMetricStatus\(metric\.key,\s*item\.value,\s*unit\)/, 'harus menghitung status PER-BARIS via resolveMetricStatus');
  assert.match(content, /rowStatus === 'error'[\s\S]{0,40}theme\.palette\.error\.main/, 'status error harus map ke theme.palette.error.main');
  assert.match(content, /rowStatus === 'warning'[\s\S]{0,60}theme\.palette\.warning\.main/, 'status warning harus map ke theme.palette.warning.main');
  assert.match(content, /rowStatus === 'success'[\s\S]{0,60}theme\.palette\.success\.main/, 'status success harus map ke theme.palette.success.main');
  assert.match(content, /theme\.palette\.grey\[500\]/, 'status null/unknown harus fallback abu-abu netral, BUKAN warna status palsu');
  assert.match(content, /toRgb\(statusColor\)/, 'harus reuse helper toRgb utk konversi warna status ke rgba gradient');
  assert.match(
    content,
    /linear-gradient\(to right,\s*rgba\(\$\{statusRgb\},0\.25\),\s*rgba\(\$\{statusRgb\},0\.85\)\)/,
    'gradient bar per-baris harus dari SATU warna status saja (terang->solid), bukan 3 warna beda dicampur'
  );
});
