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

// REVISI owner (16 Des 2026, t_43a4b87c, screenshot MA & MTTR Slide 3):
// zona HIJAU (success, value >= good / <= good utk MTTR) tidak lagi clamp
// rata ke 100% — pakai skala GOODNESS: 0% persis di titik good (clamp min
// 4%), 100% di ceiling nilai terbaik per metrik (MA: literal 100; MTTFS/
// MTBS: 2x good; MTTR: floor 0 jam, arah terbalik).
test('metricBarPercent HIJAU: MA goodness 0% di titik good, 100% di ceiling literal 100', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('ma', 90, '%'), 4); // persis good -> goodness 0, clamp min 4%
  assert.equal(metricBarPercent('ma', 100, '%'), 100); // ceiling literal 100% -> goodness 100%
});

test('metricBarPercent HIJAU: contoh nyata owner MA — DT872 (99,47%) harus jauh lebih panjang dari DT885 (94,41%)', async () => {
  const { metricBarPercent } = await load();
  const dt885 = metricBarPercent('ma', 94.41, '%'); // good=90 -> goodness=(94.41-90)/10*100=44.1
  const dt872 = metricBarPercent('ma', 99.47, '%'); // goodness=(99.47-90)/10*100=94.7
  assert.ok(Math.abs(dt885 - 44.1) < 0.5, `DT885 goodness ~44.1%, dapat ${dt885}`);
  assert.ok(Math.abs(dt872 - 94.7) < 0.5, `DT872 goodness ~94.7%, dapat ${dt872}`);
  assert.ok(dt872 > dt885, 'DT872 (lebih baik) harus bar LEBIH PANJANG dari DT885');
});

test('metricBarPercent HIJAU: contoh nyata owner MTTR (arah terbalik) — DT882 (1,10jam) harus jauh lebih panjang dari DT8150 (2,77jam)', async () => {
  const { metricBarPercent } = await load();
  const dt8150 = metricBarPercent('mttr', 2.77, 'jam'); // good=5, floor=0 -> goodness=(5-2.77)/5*100=44.6
  const dt882 = metricBarPercent('mttr', 1.10, 'jam'); // goodness=(5-1.10)/5*100=78
  assert.ok(Math.abs(dt8150 - 44.6) < 0.5, `DT8150 goodness ~44.6%, dapat ${dt8150}`);
  assert.ok(Math.abs(dt882 - 78) < 0.5, `DT882 goodness ~78%, dapat ${dt882}`);
  assert.ok(dt882 > dt8150, 'DT882 (lebih baik, MTTR lebih rendah) harus bar LEBIH PANJANG dari DT8150');
});

test('metricBarPercent HIJAU: MTTFS/MTBS goodness pakai ceiling 2x good (simetris dgn skala non-hijau)', async () => {
  const { metricBarPercent } = await load();
  // mttfs jam: good=200, ceiling=400 -> v=300 -> (300-200)/200*100=50
  assert.equal(metricBarPercent('mttfs', 300, 'jam'), 50);
  // mtbs km: good=1000, ceiling=2000 -> v=1500 -> (1500-1000)/1000*100=50
  assert.equal(metricBarPercent('mtbs', 1500, 'km'), 50);
});

test('metricBarPercent HIJAU: MTTR persis di titik good(5) -> goodness 0, clamp ke 4% (BUKAN 100% spt skema lama)', async () => {
  const { metricBarPercent } = await load();
  assert.equal(metricBarPercent('mttr', 5, 'jam'), 4);
});

// KOREKSI owner (16 Des 2026, GANTIKAN severity |v-bad|/bad dari t_ed4fbb73):
// ditemukan zona WARNING & ERROR lama bisa INKONSISTEN satu sama lain — satu
// value warning yg hampir masuk merah bisa tampil LEBIH PANJANG drpd value
// error yg baru saja lebih buruk dari bad. Bukti owner (MTTR, good=5, bad=8):
// warning 7,9jam -> formula lama 96,7%; error 8,1jam (lebih buruk) -> formula
// lama cuma 1,25% — SALAH. Sekarang SELURUH rentang non-hijau (warna tetap
// ditentukan ambang bad via resolveMetricStatus, TIDAK berubah) pakai SATU
// formula badness kontinu dgn `good` SATU-SATUNYA referensi skala.
test('metricBarPercent NON-HIJAU: badness kontinu — error HARUS >= warning manapun di kartu yang sama (MTTR, bukti owner)', async () => {
  const { metricBarPercent, resolveMetricStatus } = await load();
  const warn = metricBarPercent('mttr', 7.9, 'jam'); // badness=(7.9-5)/5*100=58
  const err = metricBarPercent('mttr', 8.1, 'jam'); // badness=(8.1-5)/5*100=62
  assert.equal(resolveMetricStatus('mttr', 7.9, 'jam'), 'warning');
  assert.equal(resolveMetricStatus('mttr', 8.1, 'jam'), 'error');
  assert.ok(Math.abs(warn - 58) < 0.5, `warning badness ~58%, dapat ${warn}`);
  assert.ok(Math.abs(err - 62) < 0.5, `error badness ~62%, dapat ${err}`);
  assert.ok(err > warn, 'error (lebih buruk) harus bar >= panjang warning manapun di metrik sama');
});

test('metricBarPercent NON-HIJAU: badness monoton naik menjauhi good, lintas warning DAN error, utk ke-4 metrik', async () => {
  const { metricBarPercent } = await load();
  // MA: good=90, bad=80 — makin rendah value (makin jauh dari good) makin badness besar
  const maWarn = metricBarPercent('ma', 85, '%'); // (90-85)/90*100=5.56
  const maErr1 = metricBarPercent('ma', 70, '%'); // (90-70)/90*100=22.22 (error, dekat bad)
  const maErr2 = metricBarPercent('ma', 10, '%'); // (90-10)/90*100=88.89 (error, sangat parah)
  assert.ok(maWarn < maErr1 && maErr1 < maErr2, `MA badness harus naik monoton: ${maWarn} < ${maErr1} < ${maErr2}`);

  // MTTFS jam: good=200, bad=150
  const mttfsWarn = metricBarPercent('mttfs', 170, 'jam'); // (200-170)/200*100=15
  const mttfsErr = metricBarPercent('mttfs', 50, 'jam'); // (200-50)/200*100=75
  assert.ok(mttfsErr > mttfsWarn, `MTTFS error harus > warning: ${mttfsErr} vs ${mttfsWarn}`);

  // MTBS km: good=1000, bad=750
  const mtbsWarn = metricBarPercent('mtbs', 900, 'km'); // (1000-900)/1000*100=10
  const mtbsErr = metricBarPercent('mtbs', 200, 'km'); // (1000-200)/1000*100=80
  assert.ok(mtbsErr > mtbsWarn, `MTBS error harus > warning: ${mtbsErr} vs ${mtbsWarn}`);

  // MTTR (arah terbalik): good=5, bad=8
  const mttrWarn = metricBarPercent('mttr', 6, 'jam'); // (6-5)/5*100=20
  const mttrErr = metricBarPercent('mttr', 9, 'jam'); // (9-5)/5*100=80
  assert.ok(mttrErr > mttrWarn, `MTTR error harus > warning: ${mttrErr} vs ${mttrWarn}`);
});

test('metricBarPercent NON-HIJAU: clamp min 4% dekat good, clamp max 100% jauh dari good', async () => {
  const { metricBarPercent } = await load();
  const nearGood = metricBarPercent('ma', 89.9, '%'); // (90-89.9)/90*100=0.11 -> clamp ke 4%
  assert.equal(nearGood, 4);
  const extreme = metricBarPercent('ma', 0, '%'); // (90-0)/90*100=100
  assert.equal(extreme, 100);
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

// REVISI owner (16 Des 2026, t_43a4b87c): zona HIJAU (success) anchor KANAN
// & gradasi DIBALIK (to left: samar di kanan/anchor -> pekat di kiri/ujung).
// Kuning/merah TIDAK BERUBAH (tetap anchor kiri, to right).
test('BreakdownSlides.js Top10Column: baris HIJAU anchor dari KANAN (right:0), bukan kiri', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/views/signages/breakdown/BreakdownSlides.js'), 'utf8');
  assert.match(content, /isGreenRow\s*\?\s*\{\s*right:\s*0,\s*left:\s*'auto'\s*\}\s*:\s*\{\s*left:\s*0,\s*right:\s*'auto'\s*\}/, 'baris hijau harus anchor right:0 (bukan left:0 spt warning/error)');
});

test('BreakdownSlides.js Top10Column: gradient baris HIJAU dibalik (to left), warning/error tetap to right', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/views/signages/breakdown/BreakdownSlides.js'), 'utf8');
  assert.match(
    content,
    /isGreenRow\s*\n?\s*\?\s*`linear-gradient\(to left,\s*rgba\(\$\{statusRgb\},0\.25\),\s*rgba\(\$\{statusRgb\},0\.85\)\)`/,
    'baris hijau harus pakai gradient to-left (samar di anchor kanan -> pekat di ujung kiri)'
  );
  assert.match(
    content,
    /:\s*`linear-gradient\(to right,\s*rgba\(\$\{statusRgb\},0\.25\),\s*rgba\(\$\{statusRgb\},0\.85\)\)`/,
    'baris warning/error harus TETAP pakai gradient to-right seperti sebelumnya (TIDAK berubah)'
  );
});

test('BreakdownSlides.js Top10Column: rowStatus === success menentukan isGreenRow (bukan metric.key atau warna hardcode)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const content = fs.readFileSync(path.resolve(__dirname, '..', 'src/views/signages/breakdown/BreakdownSlides.js'), 'utf8');
  assert.match(content, /const isGreenRow = rowStatus === 'success';/, "isGreenRow harus diturunkan dari resolveMetricStatus (rowStatus === 'success'), per-baris");
});
