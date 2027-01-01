// EVALMINING-001: transformasi murni (tanpa React) untuk panel Dashboard Evaluasi Mining.
// Kontrak data target: GET /panel/evaluasi-mining/summary?area&pit&start_date&stop_date (BE kartu
// t_6e5862ed). FE memakai fixture (lihat fixtures.js) sampai endpoint tsb selesai — lihat
// api/evaluasi-mining.js untuk titik wire-up.

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Format angka Indonesia: 2812 -> "2.812" (pemisah ribuan titik), 2 desimal opsional. */
export function fmtNum(value, digits = 0) {
  if (value === null || value === undefined) return '-';
  const n = num(value);
  const fixed = Math.abs(n).toFixed(digits);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 && Number(fixed) !== 0 ? '-' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}

/** Rupiah penuh: "Rp 933.383.364" (tanpa desimal) / "-Rp 492.028.521" bila negatif. */
export function fmtRp(value, digits = 0) {
  if (value === null || value === undefined) return '-';
  const n = num(value);
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp ${fmtNum(Math.abs(n), digits)}`;
}

/** Rupiah ringkas untuk kartu KPI besar: "Rp 14,62 M" / "Rp 441 Jt" / "-Rp 492 Jt". */
export function fmtRpShort(value) {
  if (value === null || value === undefined) return '-';
  const n = num(value);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}Rp ${fmtNum(abs / 1e9, 2)} M`;
  if (abs >= 1e6) return `${sign}Rp ${fmtNum(abs / 1e6, 0)} Jt`;
  return fmtRp(n);
}

/** R10: pembagi 0 / data kosong -> "-", 2 desimal format Indonesia. */
export function fmtRatio(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '-';
  return fmtNum(value, 3).replace(/0+$/, '').replace(/,$/, '') || '0';
}

export function fmtPct(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '-';
  return `${fmtNum(value, digits)}%`;
}

/** Tanggal WITA (Asia/Makassar) format YYYY-MM-DD, dipakai utk default filter (R11). */
export function todayWita() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function firstDayOfMonthWita() {
  return `${todayWita().slice(0, 7)}-01`;
}

export function defaultEvaluasiMiningFilters() {
  return { area: '', pit: '', start_date: firstDayOfMonthWita(), stop_date: todayWita() };
}

/** Rentang tanggal [start,stop] inklusif -> daftar string YYYY-MM-DD. Dibatasi 366 hari (guard). */
export function dateRange(start, stop) {
  const out = [];
  const from = new Date(`${start}T00:00:00Z`);
  const to = new Date(`${stop}T00:00:00Z`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return out;
  for (let d = new Date(from); d <= to && out.length < 366; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function fmtDateShort(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getUTCMonth()];
  return `${dd} ${bulan}`;
}

// EVALMINING-001-FE-11 (owner review Page 6 mobile, 31 Des 2026): sumbu X mobile HANYA
// angka tanggal, tanpa nama bulan & tanpa leading zero (mis. "1", "15", "31"). Dipakai
// HANYA saat DailyComboChart compactAxis=true; Desktop/TV TETAP pakai fmtDateShort asli.
export function fmtDateNumberOnly(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return String(d.getUTCDate());
}

// EVALMINING-001-FE-8: label kategori chart vertikal mobile (MobileProfitLossVerticalChart.js,
// Page 3 & 4) tumpang tindih utk nama Pit ASLI dari mas_lokasikerja (sampai 23 char, cth
// "[Kodal] PIT C1 ITAMATRA") krn jauh lebih panjang dr kode mockup/fixture ("MORUT-1"). AC2(d):
// (1) buang noise prefix berulang "[Tag] " dan "PIT " SEBELUM render (shortenCategoryLabel),
// (2) kalau MASIH panjang stlh dipendekkan, pecah jadi maks 2 baris di spasi terdekat tengah
// string (wrapCategoryLabel) utk dirender via <tspan dy=...>, bukan 1 baris horizontal penuh.
// Ditaruh di sini (bukan di komponen chart) spy testable & reusable, dan AMAN utk label pendek
// (grade spt "Ore High"/"Limonit" tidak punya prefix "[...] "/"PIT " jadi tidak berubah -> AC4).

/** Buang prefix noise berulang "[Tag] " dan "PIT " (case-insensitive) dr label kategori mentah.
 * Tidak mengubah string yg tidak match pola ini (mis. grade "Ore High", "Limonit") -> aman utk
 * dipakai universal di komponen chart kategori manapun tanpa regresi (AC4). */
export function shortenCategoryLabel(label) {
  if (label === null || label === undefined) return label;
  const raw = String(label).trim();
  if (!raw) return raw;
  let s = raw.replace(/^\[[^\]]*\]\s*/, ''); // buang "[Kodal] " / "[Apapun] " dr depan
  s = s.replace(/^PIT\s+/i, ''); // buang "PIT " berulang (sdh jelas dr konteks chart)
  return s.trim() || raw; // jangan pernah balikin string kosong
}

/** Pecah label jadi maks 2 baris, dibelah di SPASI terdekat ke tengah string (bukan di tengah
 * kata). Dipakai sbg fallback kalau label (setelah shortenCategoryLabel) masih > maxLineLen char
 * shg berisiko tumpang tindih di slot sempit (AC2 opsi a+b = kombinasi d). Tanpa spasi -> tidak
 * bisa dipecah aman, balikin 1 baris apa adanya (biar tidak motong kata). */
export function wrapCategoryLabel(label, maxLineLen = 9) {
  const s = label === null || label === undefined ? '' : String(label);
  if (s.length <= maxLineLen) return [s];
  const mid = Math.floor(s.length / 2);
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === ' ') {
      const d = Math.abs(i - mid);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
  }
  if (bestIdx === -1) return [s]; // tanpa spasi, tidak ada titik potong aman
  return [s.slice(0, bestIdx), s.slice(bestIdx + 1)];
}

// EVALMINING-001-FE-18 (owner 1 Jan 2027, mockup "evalmining-nonlinear-scale-v3.png" disetujui):
// sumbu Y jadi skala POWER non-linear -- nilai kecil dapat ruang visual lebih besar (mudah
// dibedakan), nilai besar/outlier dimampatkan. fwd(v) = sign(v)*|v|^P, P<1 (default 0.58, dipakai
// di mockup yg disetujui owner). HARUS dipakai KONSISTEN di semua elemen yg posisinya bergantung
// pada y(v) (bar stack, garis Pemasukan/Profit-Loss, garis nol, grid & label) supaya data TETAP
// akurat diplot -- yang berubah cuma SKALA PIKSEL, bukan nilai datanya (AC1/AC5).
// EVALMINING-001-FE-20: dipindah dari DailyComboChart.js ke sini supaya bisa di-REUSE persis
// (satu sumber kebenaran) oleh OverheadBreakdownChart.js (Page 8 Mobile, stacked bar tunggal
// Overhead) -- bukan duplikat/hardcode ulang. DailyComboChart.js sekarang import dari sini.
export const SCALE_POWER = 0.58;
export function fwd(v) {
  const n = Number(v) || 0;
  return Math.sign(n) * Math.pow(Math.abs(n), SCALE_POWER);
}

/** Skala sumbu "bagus" dgn dukungan rentang negatif (R9: ymin = min(data,0)*margin, jangan clip di 0). */
export function niceAxisRange(values, { ticks = 5, margin = 1.15 } = {}) {
  const nums = (values || []).filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
  const rawMax = nums.length ? Math.max(...nums) : 0;
  const rawMin = nums.length ? Math.min(...nums) : 0;
  const max = Math.max(rawMax, 0) * margin || 1;
  const min = Math.min(rawMin, 0) * margin;
  return { min, max };
}

// EVALMINING-001-FE-18 (owner 1 Jan 2027, mockup "evalmining-nonlinear-scale-v3.png" disetujui):
// skala sumbu Y jadi NON-LINEAR (power scale) -- lihat fwd(v) di DailyComboChart.js. niceAxisRange
// di atas TIDAK dipakai lagi utk generate ticks (hanya linear), diganti buildVariableTicks di bawah
// yang generate ticks non-uniform (step kecil di rentang rendah, step besar di rentang tinggi),
// dihitung OTOMATIS dari rawMin/rawMax data aktual tiap render (BUKAN hardcode nilai bulan tertentu).

/** Bulatkan ke angka "enak dibaca" terdekat (1/1.5/2/2.5/3/4/5/7.5/10 x 10^n), jaga tanda. */
function roundNice(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  const sign = Math.sign(v);
  const abs = Math.abs(v);
  const mag = Math.pow(10, Math.floor(Math.log10(abs)));
  const norm = abs / mag;
  let niceNorm;
  if (norm <= 1) niceNorm = 1;
  else if (norm <= 1.5) niceNorm = 1.5;
  else if (norm <= 2) niceNorm = 2;
  else if (norm <= 2.5) niceNorm = 2.5;
  else if (norm <= 3) niceNorm = 3;
  else if (norm <= 4) niceNorm = 4;
  else if (norm <= 5) niceNorm = 5;
  else if (norm <= 7.5) niceNorm = 7.5;
  else niceNorm = 10;
  return sign * niceNorm * mag;
}

/**
 * Bangun ticks non-uniform utk skala power (AC2): step BERTAMBAH dari 0 menuju rawMax/rawMin --
 * step kecil dulu (detail di rentang rendah, nilai kecil lebih sering muncul/penting dibedakan),
 * lalu step membesar progresif (rentang tinggi dimampatkan scr visual lewat fwd(), jadi ticks boleh
 * lebih jarang scr NILAI di sana). Bekerja generik utk sembarang rawMin/rawMax (tidak hardcode
 * array), dipanggil ulang tiap render dgn rentang data filter aktif. Hasil BELUM final -- pemanggil
 * (DailyComboChart.js) WAJIB collision-check via posisi piksel fwd() (AC4) sebelum dirender.
 */
export function buildVariableTicks(rawMin, rawMax) {
  const max = Math.max(Number(rawMax) || 0, 0);
  const min = Math.min(Number(rawMin) || 0, 0);
  if (max <= 0 && min >= 0) return [0]; // semua data 0/kosong -> 1 tick saja, hindari noise
  const posTicks = [];
  const negTicks = [];

  if (max > 0) {
    const unit = Math.pow(10, Math.floor(Math.log10(max)));
    // step progresif dlm kelipatan unit: kecil(1/5) dulu utk detail rendah, lalu membesar.
    const stepMultipliers = [1 / 5, 1 / 5, 1 / 10, 1 / 4, 1 / 4, 1 / 3, 1 / 3, 1 / 2, 1 / 2, 1, 1, 1, 1, 1];
    let cur = 0;
    let idx = 0;
    while (cur < max && idx < stepMultipliers.length + 20 && posTicks.length < 24) {
      cur += unit * stepMultipliers[Math.min(idx, stepMultipliers.length - 1)];
      posTicks.push(cur);
      idx += 1;
    }
    // pastikan tick terakhir melewati rawMax (puncak data tetap kebagian ruang/headroom).
    if (!posTicks.length || posTicks[posTicks.length - 1] < max) {
      const candidate = roundNice(max * 1.08);
      if (!posTicks.length || candidate > posTicks[posTicks.length - 1]) posTicks.push(candidate);
    }
    // clamp tick terakhir ke max persis -- step generik bisa overshoot tipis melewati max,
    // yg kalau dibiarkan bikin tick dirender DI LUAR area plot (y < pad.t) krn fwd(range)
    // dipakai sbg batas atas skala. max di sini SUDAH termasuk margin headroom pemanggil.
    if (posTicks.length) posTicks[posTicks.length - 1] = Math.min(posTicks[posTicks.length - 1], max);
  }

  if (min < 0) {
    const absMin = Math.abs(min);
    const unit = Math.pow(10, Math.floor(Math.log10(absMin)));
    // sisi negatif: step lebih kecil/rapat krn rentang negatif biasanya lebih sempit dari positif.
    const stepMultipliers = [1 / 5, 1 / 5, 1 / 4, 1 / 3, 1 / 2, 1, 1, 1];
    let cur = 0;
    let idx = 0;
    while (cur > min && idx < stepMultipliers.length + 20 && negTicks.length < 24) {
      cur -= unit * stepMultipliers[Math.min(idx, stepMultipliers.length - 1)];
      negTicks.push(cur);
      idx += 1;
    }
    if (!negTicks.length || negTicks[negTicks.length - 1] > min) {
      const candidate = -roundNice(absMin * 1.08);
      if (!negTicks.length || candidate < negTicks[negTicks.length - 1]) negTicks.push(candidate);
    }
    // clamp simetris sisi negatif (lihat komentar clamp sisi positif di atas).
    if (negTicks.length) negTicks[negTicks.length - 1] = Math.max(negTicks[negTicks.length - 1], min);
  }

  return [...negTicks.reverse(), 0, ...posTicks];
}

/**
 * Saring ticks (AC4) berdasar jarak piksel NYATA (hasil yFn, yg sudah lewat power-transform fwd())
 * supaya tidak overlap (min 24px, ruang label rotated -90deg font 11px hasil FE-17). Jalan dari 0
 * ke luar scr terpisah tiap sisi (positif/negatif) supaya tick yg dibuang konsisten yg PALING DEKAT
 * dgn tetangga yg sudah dipertahankan, bukan penghapusan acak.
 */
export function filterTicksByPixelDistance(ticks, yFn, minDist = 24) {
  const unique = Array.from(new Set((ticks || []).filter((v) => Number.isFinite(v)))).sort((a, b) => a - b);
  const pos = unique.filter((v) => v > 0);
  const neg = unique.filter((v) => v < 0).sort((a, b) => b - a); // terdekat ke 0 duluan
  const y0 = yFn(0);

  const keptPos = [];
  let lastY = y0;
  pos.forEach((v) => {
    const py = yFn(v);
    if (Math.abs(py - lastY) >= minDist) {
      keptPos.push(v);
      lastY = py;
    }
  });

  const keptNeg = [];
  lastY = y0;
  neg.forEach((v) => {
    const py = yFn(v);
    if (Math.abs(py - lastY) >= minDist) {
      keptNeg.push(v);
      lastY = py;
    }
  });

  let result = [...keptNeg.reverse(), 0, ...keptPos];
  // AC5/target 6-9 ticks: kalau masih kelebihan (data sangat landai), buang tiap tick kedua dari
  // yang BUKAN 0/ujung (pertahankan sebaran, bukan cuma ujung) sampai <=9.
  while (result.length > 9) {
    const zeroIdx = result.indexOf(0);
    let removed = false;
    for (let i = result.length - 2; i > 0; i -= 1) {
      if (i === zeroIdx) continue;
      result = result.slice(0, i).concat(result.slice(i + 1));
      removed = true;
      break;
    }
    if (!removed) break;
  }
  return result;
}
