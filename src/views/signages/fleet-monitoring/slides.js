// FLEETMON-001 v2: logika slide per pit (fungsi murni, tanpa efek samping).
// Input = keluaran groupFleetBoard. Satu slide = satu halaman satu pit.

export const SLIDE_COLUMNS = 10;
export const SLIDE_INTERVAL_SECONDS = 15;
// Biaya tinggi header dalam satuan "baris kotak" (1 baris = tinggi kotak + gap).
// SITEMON-001 FIX R39: `headerCost.section` (opsional, baru) — biaya TETAP yang ditambahkan ke
// SETIAP section yang dipush (regardless header kategori/status/kind ditampilkan ulang atau tidak),
// mewakili margin-bottom trailing SlideSection.js (`mb: sizing.rowGap`, lihat
// FleetStatusBoardCard.js) yang SEBELUMNYA tidak pernah dihitung sebagai biaya tinggi sama sekali.
// HEADER_COST default di bawah (TV/Desktop, dipakai apa adanya oleh semua caller lama termasuk
// fleet-monitoring/SlideBoard.js) TIDAK punya field `section` -> `headerCost.section || 0` di hc
// formula bernilai 0 persis seperti sebelum R39, JADI TV/Desktop NOL perubahan perilaku.
export const HEADER_COST = { category: 0.5, status: 0.38, kind: 0.38 };

export function summarizePit(pit) {
  const s = { beroperasi: 0, standby: 0, breakdown: 0, nostatus: 0, total: 0 };
  ((pit && pit.categories) || []).forEach((c) => c.statuses.forEach((st) => {
    s[st.key] += st.total;
    s.total += st.total;
  }));
  return s;
}

function flattenGroups(pit) {
  const out = [];
  pit.categories.forEach((c) => c.statuses.forEach((st) => {
    if (st.kinds) st.kinds.forEach((k) => out.push({ cat: c, status: st, kind: k, units: k.units }));
    else out.push({ cat: c, status: st, kind: null, units: st.units });
  }));
  return out;
}

/**
 * Pecah satu pit menjadi halaman tanpa scroll.
 * capacityRows = tinggi tersedia / tinggi satu baris kotak (boleh pecahan).
 * Unit dalam satu grup yang tidak muat dilanjutkan di halaman berikutnya (header ditampilkan ulang).
 */
// SITEMON-001 FIX R36: `headerCost` kini bisa di-override per pemanggil (opsional, default TETAP
// module HEADER_COST di atas — fleet-monitoring/SlideBoard.js & semua caller lama yang tidak
// mengirim opsi ini TIDAK berubah perilakunya sedikit pun). Dibutuhkan karena FleetStatusBoardCard.js
// mode MOBILE kini mengukur tinggi header grouping (kategori/lokasi/HE-DT) yang SEBENARNYA dirender
// (font 12px literal px sejak R35, baris kode unit per-baris) lalu mengirim biaya header akurat dalam
// satuan "baris kotak" — lihat root cause lengkap di komentar FleetStatusBoardCard.js.
export function paginatePit(pit, { cols = SLIDE_COLUMNS, capacityRows = 6, isTall = null, tallExtra = 0, headerCost = HEADER_COST } = {}) {
  const capacity = Math.max(1, Number(capacityRows) || 1);
  const pages = [];
  let cur = [];
  let used = 0;
  let last = { cat: null, status: null, kind: null };
  const flush = () => {
    pages.push({ sections: cur });
    cur = [];
    used = 0;
    last = { cat: null, status: null, kind: null };
  };

  flattenGroups(pit || { categories: [] }).forEach((g) => {
    let remaining = g.units.slice();
    while (remaining.length) {
      const showCategory = last.cat !== g.cat.key;
      const showStatus = showCategory || last.status !== g.status.key;
      const showKind = Boolean(g.kind) && (showStatus || last.kind !== g.kind.key);
      // FIX R39 (Bagian 1, root cause UTAMA): formula `hc` default di bawah ini mengasumsikan
      // "status" dan "kind" SALING LEPAS (hanya salah satu dibayar — kalau `g.kind` ada, biaya
      // "status" TIDAK PERNAH dihitung sama sekali, HANYA biaya "kind"). Ini valid untuk kontrak
      // lama fleet-monitoring/SlideBoard.js (TV/Desktop, HEADER_COST default) KARENA `kind` opsional
      // di sana. TAPI di Site Monitoring (groupFleetBoardByCategory.js, R28), `kind` SELALU ada
      // ("kind=HE/DT, selalu ada, tidak lagi opsional" — lihat komentar R28/SlideSection di
      // FleetStatusBoardCard.js) — showKind SELALU true setiap kali showStatus true (OR di baris di
      // atas), artinya baris LABEL STATUS *dan* baris LABEL KIND SAMA-SAMA dirender bersamaan di
      // SlideSection TAPI formula lama HANYA membayar `kind`, baris `status` (±25px/0.54 baris mobile)
      // TIDAK PERNAH dibudget — undercount ini JAUH lebih besar & lebih sering terjadi daripada
      // margin trailing section (lihat `headerCost.section` di atas) — inilah yang membuat baris
      // TERAKHIR DT(27) overflow pada skenario nyata owner (4 section x 1 baris status tak terbudget
      // = ~100px, >2x lipat dari margin section). FIX: `headerCost.additive` (opsional, baru) ->
      // ketika true, `status` DAN `kind` dihitung INDEPENDEN (masing2 saat benar2 ditampilkan),
      // bukan XOR. HEADER_COST default (TV/Desktop) TIDAK punya field `additive` ->
      // `headerCost.additive` undefined/falsy -> cabang XOR lama TETAP dipakai, NOL perubahan
      // perilaku TV/Desktop (ikut semua caller lama: fleet-monitoring/SlideBoard.js dst).
      const hc = headerCost.additive
        ? (showCategory ? headerCost.category : 0) +
          (showStatus ? headerCost.status : 0) +
          (g.kind && showKind ? headerCost.kind : 0) +
          (headerCost.section || 0)
        : (showCategory ? headerCost.category : 0) +
          (g.kind ? (showKind ? headerCost.kind : 0) : (showStatus ? headerCost.status : 0)) +
          (headerCost.section || 0);
      let rows = Math.floor(capacity - used - hc + 1e-9);
      if (rows < 1) {
        if (cur.length) { flush(); continue; }
        rows = 1;
      }
      let take;
      let rowsCost;
      if (typeof isTall === 'function' && tallExtra > 0) {
        // FLEETMON-002: baris yang memuat kotak breakdown berinfo lebih tinggi (1 + tallExtra baris).
        const budget = capacity - used - hc + 1e-9;
        let n = 0;
        rowsCost = 0;
        while (n < remaining.length) {
          const chunk = remaining.slice(n, n + cols);
          const c = chunk.some(isTall) ? 1 + tallExtra : 1;
          if (n > 0 && rowsCost + c > budget) break;
          rowsCost += c;
          n += chunk.length;
        }
        take = remaining.slice(0, n);
      } else {
        take = remaining.slice(0, rows * cols);
        rowsCost = Math.ceil(take.length / cols);
      }
      cur.push({ category: g.cat, status: g.status, kind: g.kind, units: take, showCategory, showStatus, showKind });
      used += hc + rowsCost;
      last = { cat: g.cat.key, status: g.status.key, kind: g.kind ? g.kind.key : null };
      remaining = remaining.slice(take.length);
    }
  });
  if (cur.length || !pages.length) pages.push({ sections: cur });
  return pages;
}

/** Daftar slide berurutan: satu entri per halaman per pit, urutan pit = urutan groupFleetBoard. */
export function buildSlides(groups, opts) {
  const slides = [];
  (groups || []).forEach((pit) => {
    const pages = paginatePit(pit, opts);
    const summary = summarizePit(pit);
    pages.forEach((page, i) => slides.push({
      key: `${pit.key}#${i + 1}`,
      pitKey: pit.key,
      pitName: pit.name,
      page: i + 1,
      pageCount: pages.length,
      summary,
      sections: page.sections
    }));
  });
  return slides;
}

/** Nomor pit (1-based) dan jumlah pit untuk sebuah slide. */
export function pitPosition(slides, index) {
  const keys = [];
  slides.forEach((s) => { if (!keys.includes(s.pitKey)) keys.push(s.pitKey); });
  const cur = slides[index];
  return { pitIndex: cur ? keys.indexOf(cur.pitKey) + 1 : 0, pitCount: keys.length };
}

/**
 * Indeks slide aktif setelah data berubah. active = {pitKey, page}.
 * Pit masih ada -> tetap di pit itu (halaman sama, atau terakhir bila halaman berkurang).
 * Pit hilang -> lanjut ke slide pada posisi lama (= pit berikutnya), dibatasi ke awal bila lewat akhir.
 */
export function resolveActiveIndex(slides, active, lastIndex = 0) {
  if (!slides.length) return 0;
  if (active) {
    const exact = slides.findIndex((s) => s.pitKey === active.pitKey && s.page === active.page);
    if (exact >= 0) return exact;
    let lastOfPit = -1;
    slides.forEach((s, i) => { if (s.pitKey === active.pitKey) lastOfPit = i; });
    if (lastOfPit >= 0) return lastOfPit;
  }
  return lastIndex >= 0 && lastIndex < slides.length ? lastIndex : 0;
}
