// ODMON-001: logika slide per pit (fungsi murni). Pola dari FLEETMON-001 slides.js.
// Slide per pit hanya berisi orang berstatus; orang TANPA STATUS dikumpulkan di slide terakhir "BELUM ADA AKTIVITAS".

export const SLIDE_COLUMNS = 10;
export const SLIDE_INTERVAL_SECONDS = 15;
export const HEADER_COST = { category: 0.5, status: 0.38, kind: 0.38 };
export const NO_ACTIVITY_KEY = '__no_activity__';
export const NO_ACTIVITY_TITLE = 'BELUM ADA AKTIVITAS';

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });
const nameOf = (i) => String((i && (i.nama || i.nik)) || '');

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
 * Pecah satu pit menjadi halaman tanpa scroll. capacityRows = tinggi tersedia / tinggi satu baris kotak.
 * Orang dalam satu grup yang tidak muat dilanjutkan di halaman berikutnya (header ditampilkan ulang).
 */
export function paginatePit(pit, { cols = SLIDE_COLUMNS, capacityRows = 6 } = {}) {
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
      const hc = (showCategory ? HEADER_COST.category : 0) + (g.kind ? (showKind ? HEADER_COST.kind : 0) : (showStatus ? HEADER_COST.status : 0));
      let rows = Math.floor(capacity - used - hc + 1e-9);
      if (rows < 1) {
        if (cur.length) { flush(); continue; }
        rows = 1;
      }
      const take = remaining.slice(0, rows * cols);
      cur.push({ category: g.cat, status: g.status, kind: g.kind, units: take, showCategory, showStatus, showKind });
      used += hc + Math.ceil(take.length / cols);
      last = { cat: g.cat.key, status: g.status.key, kind: g.kind ? g.kind.key : null };
      remaining = remaining.slice(take.length);
    }
  });
  if (cur.length || !pages.length) pages.push({ sections: cur });
  return pages;
}

// Salinan pit hanya berisi status tertentu (filter), kategori kosong dibuang.
function filterPit(pit, keep) {
  const categories = pit.categories
    .map((c) => {
      const statuses = c.statuses.filter((s) => keep(s.key));
      return statuses.length ? { ...c, statuses, total: statuses.reduce((n, s) => n + s.total, 0) } : null;
    })
    .filter(Boolean);
  return { ...pit, categories, total: categories.reduce((n, c) => n + c.total, 0) };
}

/** Pit semu "BELUM ADA AKTIVITAS": semua orang tanpa status, OPERATOR atas, DRIVER bawah, urut nama. */
export function buildNoActivityPit(groups) {
  const byCat = new Map();
  (groups || []).forEach((pit) => pit.categories.forEach((c) => c.statuses.forEach((s) => {
    if (s.key !== 'nostatus') return;
    if (!byCat.has(c.key)) byCat.set(c.key, { cat: c, units: [] });
    byCat.get(c.key).units.push(...s.units);
  })));
  const order = ['OPERATOR', 'DRIVER', 'LAINNYA'];
  const categories = order.filter((k) => byCat.has(k)).map((k) => {
    const { cat, units } = byCat.get(k);
    units.sort((a, b) => collator.compare(nameOf(a), nameOf(b)));
    return {
      key: cat.key,
      label: cat.label,
      total: units.length,
      statuses: [{ key: 'nostatus', label: 'TANPA STATUS', total: units.length, units }]
    };
  });
  return { key: NO_ACTIVITY_KEY, name: NO_ACTIVITY_TITLE, total: categories.reduce((n, c) => n + c.total, 0), categories };
}

/** Daftar slide berurutan: per pit (yang punya orang berstatus), lalu slide terakhir BELUM ADA AKTIVITAS bila ada. */
export function buildSlides(groups, opts) {
  const slides = [];
  const push = (pit, extra = {}) => {
    const pages = paginatePit(pit, opts);
    const summary = summarizePit(pit);
    pages.forEach((page, i) => slides.push({
      key: `${pit.key}#${i + 1}`,
      pitKey: pit.key,
      pitName: pit.name,
      page: i + 1,
      pageCount: pages.length,
      summary,
      sections: page.sections,
      noActivity: false,
      ...extra
    }));
  };
  (groups || []).forEach((pit) => {
    const statused = filterPit(pit, (k) => k !== 'nostatus');
    if (statused.total > 0) push(statused);
  });
  const none = buildNoActivityPit(groups);
  if (none.total > 0) push(none, { noActivity: true });
  return slides;
}

/** Nomor pit (1-based) dan jumlah pit (tidak termasuk slide BELUM ADA AKTIVITAS) untuk sebuah slide. */
export function pitPosition(slides, index) {
  const keys = [];
  slides.forEach((s) => { if (!s.noActivity && !keys.includes(s.pitKey)) keys.push(s.pitKey); });
  const cur = slides[index];
  return { pitIndex: cur && !cur.noActivity ? keys.indexOf(cur.pitKey) + 1 : 0, pitCount: keys.length };
}

/** Indeks slide aktif setelah data berubah. active = {pitKey, page}. */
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
