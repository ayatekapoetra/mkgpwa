// ODMON-001: pengelompokan Operator & Driver Monitoring (fungsi murni, tanpa efek samping).
// Hirarki: Lokasi Pit -> OPERATOR / DRIVER -> Status -> (Standby: jenis standby = kegiatan_name) -> orang.
// Key data API tetap (beroperasi/breakdown); hanya label tampilan yang berubah.

export const NO_PIT_LABEL = 'Tanpa Lokasi';
export const NO_STANDBY_KIND_LABEL = 'Standby (tanpa jenis)';
export const STATUS_ORDER = ['beroperasi', 'standby', 'breakdown', 'nostatus'];
export const STATUS_LABELS = { beroperasi: 'BEKERJA', standby: 'STANDBY', breakdown: 'MENUNGGU PERBAIKAN', nostatus: 'TANPA STATUS' };
// Label berhuruf kecil-awal besar untuk kotak ringkasan.
export const SUMMARY_LABELS = { beroperasi: 'Bekerja', standby: 'Standby', breakdown: 'Menunggu Perbaikan', nostatus: 'Tanpa Status' };
export const CATEGORY_ORDER = ['OPERATOR', 'DRIVER', 'LAINNYA'];
export const CATEGORY_LABELS = { OPERATOR: 'OPERATOR', DRIVER: 'DRIVER', LAINNYA: 'LAINNYA' };

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });

export const normalizeText = (v) => String(v ?? '').replace(/[\u00a0\s]+/g, ' ').trim();

export function personName(item) {
  return normalizeText(item.nama) || normalizeText(item.nik) || `Karyawan ${item.id ?? ''}`.trim();
}

/** R1: section diawali operator/driver (case-insensitive); fallback field kategori dari BE. */
export function categoryKey(item) {
  const section = normalizeText(item.section).toLowerCase();
  if (section.startsWith('operator')) return 'OPERATOR';
  if (section.startsWith('driver')) return 'DRIVER';
  const kat = normalizeText(item.kategori).toLowerCase();
  if (kat.startsWith('operator')) return 'OPERATOR';
  if (kat.startsWith('driver')) return 'DRIVER';
  return 'LAINNYA';
}

export function statusKey(item) {
  const raw = normalizeText(item.status).toLowerCase();
  return STATUS_ORDER.includes(raw) && raw !== 'nostatus' ? raw : 'nostatus';
}

const compareByName = (a, b) => collator.compare(personName(a), personName(b));

function pitInfo(item, idByName) {
  const name = normalizeText(item.lokasi_pit_nama);
  const id = normalizeText(item.lokasi_pit_id);
  if (!id && !name) return { key: '__none__', name: NO_PIT_LABEL, none: true };
  const lower = name.toLowerCase();
  const key = id ? `id:${id}` : (idByName.has(lower) ? `id:${idByName.get(lower)}` : `name:${lower}`);
  return { key, name: name || `Pit ${id}`, none: false };
}

/** Hitung kotak per status (ringkasan global/per pit = jumlah kotak). */
export function countStatuses(rows) {
  const s = { beroperasi: 0, standby: 0, breakdown: 0, nostatus: 0, total: 0 };
  (Array.isArray(rows) ? rows : []).filter(Boolean).forEach((r) => {
    s[statusKey(r)] += 1;
    s.total += 1;
  });
  return s;
}

/** Kelompokkan baris orang menjadi grup status (dengan sub-grup standby) untuk satu kategori. */
export function buildStatusGroups(items) {
  return STATUS_ORDER.map((skey) => {
    const sItems = items.filter((i) => statusKey(i) === skey).sort(compareByName);
    if (!sItems.length) return null;
    const group = { key: skey, label: STATUS_LABELS[skey], total: sItems.length, units: sItems };
    if (skey === 'standby') {
      const kinds = new Map();
      sItems.forEach((i) => {
        const name = normalizeText(i.kegiatan_name) || NO_STANDBY_KIND_LABEL;
        if (!kinds.has(name)) kinds.set(name, []);
        kinds.get(name).push(i);
      });
      group.kinds = [...kinds.entries()]
        .map(([label, units]) => ({ key: label, label, total: units.length, units }))
        .sort((a, b) => b.total - a.total
          || (a.label === NO_STANDBY_KIND_LABEL) - (b.label === NO_STANDBY_KIND_LABEL)
          || collator.compare(a.label, b.label));
      group.units = undefined;
    }
    return group;
  }).filter(Boolean);
}

/**
 * @param {Array<object>} rows baris monitoring operator/driver
 * @returns {Array<{key,name,total,categories:[{key,label,total,statuses:[{key,label,total,units,kinds?}]}]}>}
 */
export function groupOdmonBoard(rows) {
  const list = (Array.isArray(rows) ? rows : []).filter(Boolean);
  const idByName = new Map();
  list.forEach((i) => {
    const n = normalizeText(i.lokasi_pit_nama).toLowerCase();
    const id = normalizeText(i.lokasi_pit_id);
    if (n && id && !idByName.has(n)) idByName.set(n, id);
  });
  const pits = new Map();
  list.forEach((item) => {
    const pit = pitInfo(item, idByName);
    if (!pits.has(pit.key)) pits.set(pit.key, { ...pit, items: [] });
    pits.get(pit.key).items.push(item);
  });

  const pitList = [...pits.values()].sort((a, b) => {
    if (a.none !== b.none) return a.none ? 1 : -1;
    return collator.compare(a.name, b.name) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  });

  return pitList.map((pit) => {
    const categories = CATEGORY_ORDER.map((ckey) => {
      const catItems = pit.items.filter((i) => categoryKey(i) === ckey);
      if (!catItems.length) return null;
      return { key: ckey, label: CATEGORY_LABELS[ckey], total: catItems.length, statuses: buildStatusGroups(catItems) };
    }).filter(Boolean);
    return { key: pit.key, name: pit.name, total: pit.items.length, categories };
  });
}

// ---- Teks kotak ----

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n) => String(n).padStart(2, '0');

function parseDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatShortDate(v) {
  const d = parseDate(v);
  return d ? `${pad(d.getDate())} ${MONTHS[d.getMonth()]}` : '';
}

function formatSince(v) {
  const d = parseDate(v);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '';
}

/** Baris kedua kotak: "kdunit · kegiatan"; standby = kdunit saja; menunggu perbaikan dari Daily Breakdown = bd_kode_unit · keluhan. */
export function getSubLine(item) {
  const status = statusKey(item);
  const kdunit = normalizeText(item.kdunit);
  if (status === 'standby') return kdunit || '-';
  if (status === 'breakdown') {
    const unit = normalizeText(item.bd_kode_unit) || kdunit;
    const issue = normalizeText(item.bd_issue);
    const text = [unit, issue || normalizeText(item.kegiatan_name)].filter(Boolean).join(' · ');
    return text || '-';
  }
  if (status === 'nostatus') return 'Belum ada aktivitas';
  return [kdunit, normalizeText(item.kegiatan_name)].filter(Boolean).join(' · ') || '-';
}

/** Tooltip: nama, section, unit, kegiatan, lokasi, jam, dan info bd_* bila ada. Dipisah baris baru. */
export function buildPersonTooltip(item, formatTime = (v) => String(v || '').slice(0, 5)) {
  const status = statusKey(item);
  const unit = normalizeText(item.bd_kode_unit) || normalizeText(item.kdunit);
  const lines = [
    [personName(item), normalizeText(item.section).toUpperCase()].filter(Boolean).join(' · '),
    `Status: ${STATUS_LABELS[status]}`,
    unit ? `Unit: ${unit}` : null,
    normalizeText(item.kegiatan_name) ? `Kegiatan: ${normalizeText(item.kegiatan_name)}` : null,
    `Lokasi: ${normalizeText(item.lokasi_pit_nama) || NO_PIT_LABEL}`,
    item.start_time ? `Jam: ${formatTime(item.start_time)}-${formatTime(item.finish_time)}` : null
  ];
  const since = formatSince(item.bd_since);
  if (since) lines.push(`Menunggu perbaikan sejak ${since}`);
  if (normalizeText(item.bd_issue)) lines.push(`Keluhan: ${normalizeText(item.bd_issue)}`);
  const last = formatShortDate(item.last_activity_date);
  if (last && (item.bd_source || status === 'breakdown')) lines.push(`Aktivitas terakhir ${last}`);
  return lines.filter(Boolean).join('\n');
}
