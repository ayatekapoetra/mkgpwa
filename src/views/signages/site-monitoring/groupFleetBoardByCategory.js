// SITEMON-001 FIX R28: pengelompokan Fleet Status Board KHUSUS Site Monitoring (fungsi murni).
// Hirarki BARU (owner, 23 Des 2026): Kategori Pekerjaan -> Penyewa -> Lokasi -> HE/DT -> unit.
// Level Status (beroperasi/standby/breakdown) DIHILANGKAN dari struktur data & tampilan — warna box
// tetap per-unit (unitCardStyle.js, TIDAK disentuh di sini).
//
// DUPLIKAT SENGAJA dari ../fleet-monitoring/groupFleetBoard.js (BUKAN modifikasi file itu): file
// tsb di-import juga oleh panel `fleet-monitoring` asli (index.js baris 42, SlideBoard.js baris 13)
// yang TIDAK boleh terdampak oleh perubahan grouping Site Monitoring ini (instruksi owner kartu
// R28 poin 1). groupFleetBoard.js ASLI tidak diubah sama sekali.
//
// Shape keluaran SENGAJA dibuat identik dengan groupFleetBoard() asli
// ({key,name,total,categories:[{key,label,total,statuses:[{key,label,total,kinds:[{key,label,total,units}]}]}]})
// supaya fungsi generik di fleet-monitoring/slides.js (paginatePit/buildSlides/resolveActiveIndex/
// pitPosition) bisa DIREUSE APA ADANYA untuk auto-rotate & pagination, hanya makna tiap level yang
// berubah:
//   pit (top, dipakai utk rotasi/pagination "Pit 1/N")  -> Kategori Pekerjaan (category_id/label)
//   category                                            -> Penyewa (lokasi_site_nama)
//   status                                               -> Lokasi (lokasi_pit_nama)
//   kind (SELALU ada, tidak lagi opsional spt standby)   -> HE/DT (ctgunit/equipment_kategori)
// `kind.units` di level HE/DT berisi SEMUA unit digabung lintas status (tidak dipisah lagi per
// status) — inilah penghapusan level grouping status yang diminta owner.
//
// PENTING: summarizePit() di slides.js TIDAK dipakai untuk badge ringkasan status card (lihat
// getCategorySummary di bawah) karena `status.key` di sini bukan lagi operasional status
// (beroperasi/standby/breakdown) melainkan Lokasi — summarizePit akan salah hitung kalau dipakai
// untuk itu. getCategorySummary() menghitung ulang dari status asli tiap unit (item.status).

import { NO_PIT_LABEL, normalizeText } from './../fleet-monitoring/groupFleetBoard';

export const NO_CATEGORY_LABEL = 'Tanpa Kategori';
export const NO_TENANT_LABEL = 'Tanpa Penyewa';
const CATEGORY_PEKERJAAN_ORDER = ['mining', 'rental', 'explorasi'];
const UNIT_KIND_ORDER = ['HE', 'DT', 'LAINNYA'];
const UNIT_KIND_LABELS = { HE: 'HE', DT: 'DT', LAINNYA: 'Lainnya' };
export const STATUS_ORDER = ['beroperasi', 'standby', 'breakdown', 'nostatus'];

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });

function unitKindKey(item) {
  const raw = String(item.ctgunit || item.equipment_kategori || '').trim().toUpperCase();
  return raw === 'HE' || raw === 'DT' ? raw : 'LAINNYA';
}

function statusKey(item) {
  const raw = String(item.status || '').trim().toLowerCase();
  return STATUS_ORDER.includes(raw) ? raw : 'nostatus';
}

function compareUnits(a, b) {
  const ka = String(a.equipment_kode || a.kode || a.code || a.kdunit || a.equipment_abbr || '').trim();
  const kb = String(b.equipment_kode || b.kode || b.code || b.kdunit || b.equipment_abbr || '').trim();
  return collator.compare(ka, kb);
}

// Level 1: Kategori Pekerjaan (mining/rental/explorasi), fallback "Tanpa Kategori".
function categoryPekerjaanInfo(item) {
  const id = normalizeText(item.category_id).toLowerCase();
  const label = normalizeText(item.category_label);
  if (!id && !label) return { key: '__none__', name: NO_CATEGORY_LABEL, none: true, order: Infinity };
  const order = CATEGORY_PEKERJAAN_ORDER.indexOf(id);
  return { key: id || `label:${label.toLowerCase()}`, name: label || id.toUpperCase(), none: false, order: order < 0 ? CATEGORY_PEKERJAAN_ORDER.length : order };
}

// Level 2: Penyewa — field lokasi_site_nama/lokasi_site_id (penamaan field membingungkan tapi
// isinya memang nama Penyewa, dikonfirmasi BA — lihat catatan kartu R28).
function tenantInfo(item, idByName) {
  const name = normalizeText(item.lokasi_site_nama);
  const id = normalizeText(item.lokasi_site_id);
  if (!id && !name) return { key: '__none__', name: NO_TENANT_LABEL, none: true };
  const lower = name.toLowerCase();
  const key = id ? `id:${id}` : (idByName.has(lower) ? `id:${idByName.get(lower)}` : `name:${lower}`);
  return { key, name: name || NO_TENANT_LABEL, none: false };
}

// Level 3: Lokasi — field lokasi_pit_nama/lokasi_pit_id (sama seperti groupFleetBoard.js asli).
function locationInfo(item, idByName) {
  const name = normalizeText(item.lokasi_pit_nama);
  const id = normalizeText(item.lokasi_pit_id);
  if (!id && !name) return { key: '__none__', name: NO_PIT_LABEL, none: true };
  const lower = name.toLowerCase();
  const key = id ? `id:${id}` : (idByName.has(lower) ? `id:${idByName.get(lower)}` : `name:${lower}`);
  return { key, name: name || `Pit ${id}`, none: false };
}

function buildIdByName(list, nameField, idField) {
  const idByName = new Map();
  list.forEach((i) => {
    const n = normalizeText(i[nameField]).toLowerCase();
    const id = normalizeText(i[idField]);
    if (n && id && !idByName.has(n)) idByName.set(n, id);
  });
  return idByName;
}

function groupByInfoFn(items, infoFn) {
  const map = new Map();
  items.forEach((item) => {
    const info = infoFn(item);
    if (!map.has(info.key)) map.set(info.key, { ...info, items: [] });
    map.get(info.key).items.push(item);
  });
  return [...map.values()];
}

/**
 * @param {Array<object>} rows baris matrix fleet (dari useGetSiteMonitoringFleetStatus)
 * @returns {Array<{key,name,total,categories:[{key,label,total,statuses:[{key,label,total,kinds:[{key,label,total,units}]}]}]}>}
 *   (shape identik groupFleetBoard() asli supaya kompatibel dgn fleet-monitoring/slides.js)
 */
export function groupFleetBoardByCategory(rows) {
  const list = (Array.isArray(rows) ? rows : []).filter(Boolean);
  const tenantIdByName = buildIdByName(list, 'lokasi_site_nama', 'lokasi_site_id');
  const locationIdByName = buildIdByName(list, 'lokasi_pit_nama', 'lokasi_pit_id');

  const categoryGroups = groupByInfoFn(list, categoryPekerjaanInfo).sort((a, b) => {
    if (a.none !== b.none) return a.none ? 1 : -1;
    return a.order - b.order || collator.compare(a.name, b.name);
  });

  return categoryGroups.map((catPekerjaan) => {
    const tenantGroups = groupByInfoFn(catPekerjaan.items, (item) => tenantInfo(item, tenantIdByName)).sort((a, b) => {
      if (a.none !== b.none) return a.none ? 1 : -1;
      return collator.compare(a.name, b.name);
    });

    const categories = tenantGroups.map((tenant) => {
      const locationGroups = groupByInfoFn(tenant.items, (item) => locationInfo(item, locationIdByName)).sort((a, b) => {
        if (a.none !== b.none) return a.none ? 1 : -1;
        return collator.compare(a.name, b.name);
      });

      const statuses = locationGroups.map((location) => {
        const kindGroups = UNIT_KIND_ORDER.map((kkey) => {
          const kItems = location.items.filter((i) => unitKindKey(i) === kkey).sort(compareUnits);
          if (!kItems.length) return null;
          return { key: kkey, label: UNIT_KIND_LABELS[kkey], total: kItems.length, units: kItems };
        }).filter(Boolean);
        if (!kindGroups.length) return null;
        return { key: location.key, label: location.name, total: location.items.length, kinds: kindGroups };
      }).filter(Boolean);
      if (!statuses.length) return null;
      return { key: tenant.key, label: tenant.name, total: tenant.items.length, statuses };
    }).filter(Boolean);

    return { key: catPekerjaan.key, name: catPekerjaan.name, total: catPekerjaan.items.length, categories };
  });
}

// Ringkasan status OPERASIONAL (beroperasi/standby/breakdown/nostatus) untuk badge header card —
// dihitung langsung dari status asli tiap unit di bawah satu Kategori Pekerjaan (slide.pitKey),
// BUKAN dari summarizePit() milik slides.js (yang mengasumsikan status.key = operasional status;
// di hierarki baru ini status.key = Lokasi, jadi summarizePit akan salah hitung kalau dipakai).
export function summarizeCategoryPekerjaan(pit) {
  const s = { beroperasi: 0, standby: 0, breakdown: 0, nostatus: 0, total: 0 };
  (pit?.categories || []).forEach((tenant) => (tenant.statuses || []).forEach((location) => (location.kinds || []).forEach((kind) => (kind.units || []).forEach((item) => {
    const k = statusKey(item);
    s[k] += 1;
    s.total += 1;
  }))));
  return s;
}
