// FLEETMON-001: pengelompokan Fleet Status Board (fungsi murni, tanpa efek samping).
// Hirarki: Lokasi Pit -> Kategori (HE, DT, Lainnya) -> Status -> (Standby: jenis standby) -> unit.

export const NO_PIT_LABEL = 'Tanpa Lokasi';
export const NO_STANDBY_KIND_LABEL = 'Standby (tanpa jenis)';
export const STATUS_ORDER = ['beroperasi', 'standby', 'breakdown', 'nostatus'];
export const STATUS_LABELS = { beroperasi: 'Beroperasi', standby: 'Standby', breakdown: 'Breakdown', nostatus: 'Tanpa Status' };
const CATEGORY_ORDER = ['HE', 'DT', 'LAINNYA'];
const CATEGORY_LABELS = { HE: 'HE', DT: 'DT', LAINNYA: 'Lainnya' };

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });

// R-KODE: label kotak = equipment_kode tanpa bagian dalam kurung ("M 48 (CAT 26)" -> "M 48"); fallback abbr.
export function getUnitLabel(item) {
  const kode = String(item.equipment_kode || item.kode || item.code || item.kdunit || '');
  const cleaned = kode.replace(/\([^)]*\)?/g, '').replace(/[\u00a0\s]+/g, ' ').trim();
  return cleaned || String(item.equipment_abbr || '').trim();
}

// Kode lengkap (untuk tooltip).
export function getUnitFullCode(item) {
  return String(item.equipment_kode || item.kode || item.code || item.kdunit || item.equipment_abbr || '').trim();
}

export const getUnitCode = getUnitLabel;

const compareUnits = (a, b) => collator.compare(getUnitCode(a), getUnitCode(b));

function categoryKey(item) {
  const raw = String(item.ctgunit || item.equipment_kategori || '').trim().toUpperCase();
  return raw === 'HE' || raw === 'DT' ? raw : 'LAINNYA';
}

function statusKey(item) {
  const raw = String(item.status || '').trim().toLowerCase();
  return STATUS_ORDER.includes(raw) && raw !== 'nostatus' ? raw : 'nostatus';
}

export const normalizeText = (v) => String(v ?? '').replace(/[\u00a0\s]+/g, ' ').trim();

function pitInfo(item, idByName) {
  const name = normalizeText(item.lokasi_pit_nama);
  const id = normalizeText(item.lokasi_pit_id);
  if (!id && !name) return { key: '__none__', name: NO_PIT_LABEL, none: true };
  const lower = name.toLowerCase();
  const key = id ? `id:${id}` : (idByName.has(lower) ? `id:${idByName.get(lower)}` : `name:${lower}`);
  return { key, name: name || `Pit ${id}`, none: false };
}

/**
 * @param {Array<object>} rows baris matrix fleet
 * @returns {Array<{key,name,total,categories:[{key,label,total,statuses:[{key,label,total,units,kinds?:[{key,label,total,units}]}]}]}>}
 */
export function groupFleetBoard(rows) {
  const pits = new Map();
  const list = (Array.isArray(rows) ? rows : []).filter(Boolean);
  const idByName = new Map();
  list.forEach((i) => {
    const n = normalizeText(i.lokasi_pit_nama).toLowerCase();
    const id = normalizeText(i.lokasi_pit_id);
    if (n && id && !idByName.has(n)) idByName.set(n, id);
  });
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
      const statuses = STATUS_ORDER.map((skey) => {
        const sItems = catItems.filter((i) => statusKey(i) === skey).sort(compareUnits);
        if (!sItems.length) return null;
        const group = { key: skey, label: STATUS_LABELS[skey], total: sItems.length, units: sItems };
        if (skey === 'standby') {
          const kinds = new Map();
          sItems.forEach((i) => {
            const name = String(i.kegiatan_name || '').trim() || NO_STANDBY_KIND_LABEL;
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
      if (!statuses.length) return null;
      return { key: ckey, label: CATEGORY_LABELS[ckey], total: catItems.length, statuses };
    }).filter(Boolean);
    return { key: pit.key, name: pit.name, total: pit.items.length, categories };
  });
}
