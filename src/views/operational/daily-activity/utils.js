import moment from 'moment';

export const STATUSES = [
  { id: 'beroperasi', label: 'Beroperasi', color: 'success' },
  { id: 'standby', label: 'Standby', color: 'warning' },
  { id: 'breakdown', label: 'Breakdown', color: 'error' }
];

export const PLAN_STATUS_LABELS = {
  PLANNING: 'Planning',
  REALIZED: 'Terealisasi'
};

export const REQUIRED_EQUIPMENT_ACTIVITY_IDS = new Set([
  '77', '40', '41', '42', '43', '47', '66', '78', '79', '80', '81', '45', '68', '46', '65', '74', '1', '48', '67'
]);

/** Format nilai input datetime-local (jam lokal perangkat = WITA). */
export const INPUT_DATETIME_FORMAT = 'YYYY-MM-DDTHH:mm';
/** Format jam yang dikirim ke API (jam lokal, tanpa zona). */
export const API_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

export const getLocalDate = (date = new Date()) => moment(date).format('YYYY-MM-DD');

/**
 * Jam dari API/form → nilai input datetime-local jam lokal. Menerima ISO UTC (`2026-12-27T23:00:00.000Z`, bentuk
 * yang dikirim LIST_BY_HEADER), `YYYY-MM-DD HH:mm:ss`, `YYYY-MM-DDTHH:mm`, Date, atau moment. Jangan memotong teks
 * (`slice(0, 16)`): pada ISO UTC itu menghasilkan jam UTC (07:00 WITA terbaca 23:00).
 */
/** String diparse eksplisit sebagai ISO 8601 (termasuk `YYYY-MM-DD HH:mm:ss`) agar tidak jatuh ke Date() bebas. */
const parseDateTime = (value) => (typeof value === 'string' ? moment(value, moment.ISO_8601) : moment(value));

export const toInputDateTime = (value) => {
  if (!value) return '';
  const parsed = parseDateTime(value);
  return parsed.isValid() ? parsed.format(INPUT_DATETIME_FORMAT) : '';
};

const toApiDateTime = (value) => {
  if (!value) return '';
  const parsed = parseDateTime(value);
  return parsed.isValid() ? parsed.format(API_DATETIME_FORMAT) : '';
};

const clockOf = (value) => {
  if (!value) return '';
  const parsed = parseDateTime(value);
  return parsed.isValid() ? parsed.format('HH:mm') : '';
};

const atClock = (date, clock) => moment(`${date} ${clock}`, 'YYYY-MM-DD HH:mm');

const addDays = (date, days) => moment(date, 'YYYY-MM-DD').add(days, 'day').format('YYYY-MM-DD');

export const emptyHeader = () => ({
  date_ops: getLocalDate(),
  shift_id: '1',
  area: '',
  cabang_id: '',
  lokasi_site_id: '',
  lokasi_site_nama: '',
  lokasi_pit_id: '',
  lokasi_pit_nama: '',
  kontraktor: '',
  cuaca: '',
  category_id: '',
  ctgunit: '',
  notes: '',
  budget_fuel: '0.00'
});

export const emptyBatch = (status, date = getLocalDate(), shift = '1') => ({
  client_id: `${status}-${Date.now()}-${Math.random()}`,
  status,
  sequence: '',
  start_time: `${date}T${shift === '1' ? '07:00' : '18:00'}`,
  finish_time: `${shift === '1' ? date : addDays(date, 1)}T${shift === '1' ? '18:00' : '06:00'}`,
  kegiatan_id: '',
  kegiatan_name: '',
  material_id: '',
  material_name: '',
  pengawas_id: '',
  pengawas_name: '',
  issue_breakdown: '',
  note: '',
  equipment_ids: [],
  equipment_assignments: {}
});

export function nextBatch(source, status = source.status, preserveTimes = false) {
  const start = parseDateTime(source.finish_time);
  const sourceStart = parseDateTime(source.start_time);
  const sourceFinish = parseDateTime(source.finish_time);
  const duration = sourceFinish.isAfter(sourceStart) ? sourceFinish.diff(sourceStart) : 60 * 60 * 1000;
  const finish = start.clone().add(duration, 'ms');

  return {
    ...source,
    item_ids: {},
    client_id: `${status}-${Date.now()}-${Math.random()}`,
    status,
    start_time: preserveTimes || !start.isValid() ? source.start_time : start.format(INPUT_DATETIME_FORMAT),
    finish_time: preserveTimes || !finish.isValid() ? source.finish_time : finish.format(INPUT_DATETIME_FORMAT),
    equipment_ids: [...source.equipment_ids],
    equipment_assignments: Object.fromEntries(
      Object.entries(source.equipment_assignments).map(([id, assignment]) => [id, { ...assignment }])
    )
  };
}

export function alignBatchToOperation(batch, date, shift) {
  const startClock = clockOf(batch.start_time);
  const finishClock = clockOf(batch.finish_time);
  if (!date || !startClock || !finishClock) return batch;

  const isNightShift = String(shift) === '2';
  const startHour = Number(startClock.slice(0, 2));
  const startDate = isNightShift && startHour < 7 ? addDays(date, 1) : date;
  const start = atClock(startDate, startClock);
  const finish = atClock(startDate, finishClock);
  if (!finish.isAfter(start)) finish.add(1, 'day');

  return { ...batch, start_time: start.format(INPUT_DATETIME_FORMAT), finish_time: finish.format(INPUT_DATETIME_FORMAT) };
}

export function moveBatchToSchedule(batch, date, previousShift, nextShift) {
  const aligned = alignBatchToOperation(batch, date, previousShift);
  if (String(previousShift) === String(nextShift)) return aligned;

  const start = parseDateTime(aligned.start_time);
  const finish = parseDateTime(aligned.finish_time);
  if (!start.isValid() || !finish.isValid()) return emptyBatch(batch.status, date, nextShift);

  const previousAnchor = atClock(date, String(previousShift) === '2' ? '18:00' : '07:00');
  const nextAnchor = atClock(date, String(nextShift) === '2' ? '18:00' : '07:00');
  const offset = start.diff(previousAnchor);
  const duration = finish.diff(start);
  const nextStart = nextAnchor.clone().add(offset, 'ms');
  const nextFinish = nextStart.clone().add(duration, 'ms');

  return { ...batch, start_time: nextStart.format(INPUT_DATETIME_FORMAT), finish_time: nextFinish.format(INPUT_DATETIME_FORMAT) };
}

export const optionLabel = (option) => option?.nama || option?.name || option?.kode || option?.teks || '';

/** Nomor KTP hanya angka; kurang dari 6 digit ('-', '0', kosong) dianggap tidak ada. */
const normalizeKtp = (ktp) => {
  const digits = String(ktp ?? '').replace(/\D/g, '');
  return digits.length >= 6 ? digits : '';
};

/**
 * Pilihan Operator/Driver: hanya karyawan aktif (aktif = 'Y'), satu per nomor KTP.
 * Satu orang bisa tercatat di lebih dari satu bisnis (mis. MTK & MKG) dengan KTP sama; yang ditampilkan:
 * 1. catatan yang sudah dipakai di form (`keepIds`, mis. saat edit) agar pilihan tersimpan tetap tampil;
 * 2. selain itu catatan terbaru (id terbesar).
 * Karyawan tanpa KTP tidak bisa dicocokkan, jadi tetap tampil semua. Urutan asal dipertahankan.
 */
export function uniqueOperatorsByKtp(operators = [], keepIds = []) {
  const keep = new Set(keepIds.filter(Boolean).map(String));
  const active = operators.filter((item) => keep.has(String(item?.id)) || !item?.aktif || item.aktif === 'Y');
  const chosen = new Map();
  for (const item of active) {
    const ktp = normalizeKtp(item?.ktp);
    if (!ktp) continue;
    const current = chosen.get(ktp);
    const kept = keep.has(String(item.id));
    const currentKept = current && keep.has(String(current.id));
    if (!current || (kept && !currentKept) || (kept === currentKept && Number(item.id) > Number(current.id))) {
      chosen.set(ktp, item);
    }
  }
  return active.filter((item) => {
    const ktp = normalizeKtp(item?.ktp);
    if (!ktp) return true;
    // Dua catatan KTP sama yang sama-sama sudah dipakai (data lama) tetap tampil keduanya.
    return chosen.get(ktp) === item || keep.has(String(item.id));
  });
}

export function fuelEstimateError(value) {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) return '';
  const text = String(value).trim();
  if (!['string', 'number'].includes(typeof value) || !/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text) || !Number.isFinite(Number(text)) || Number(text) > 99999999.99) {
    return 'Isi angka 0–99999999.99, maksimal 2 angka desimal';
  }
  return '';
}

export const formatFuelEstimate = value => value === null || value === undefined || !Number.isFinite(Number(value))
  ? '-'
  : Number(value).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const sumFuelEstimates = batches => batches.reduce((total, batch) => total + batch.equipment_ids.reduce((sum, id) => sum + Math.round(Number(batch.equipment_assignments[id]?.fuel_est || 0) * 100), 0), 0);

export const getHeaderId = (row) => row?.first_header_id || row?.header_id || row?.header?.id || row?.id;

export function normalizeDetail(payload) {
  const source = payload?.data && payload.data.header ? payload.data : payload;
  return { header: source?.header || {}, items: Array.isArray(source?.items) ? source.items : [] };
}

export function groupItemsIntoBatches(items = []) {
  const groups = new Map();
  items.forEach((item) => {
    const key = [item.status, item.sequence, item.start_time, item.finish_time, item.kegiatan_id, item.material_id, item.pengawas_id, item.issue_breakdown, item.note].join('|');
    if (!groups.has(key)) {
      groups.set(key, {
        ...emptyBatch(String(item.status || '').toLowerCase()),
        sequence: item.sequence || '',
        start_time: toInputDateTime(item.start_time),
        finish_time: toInputDateTime(item.finish_time),
        kegiatan_id: String(item.kegiatan_id || ''),
        kegiatan_name: item.kegiatan_name || '',
        material_id: String(item.material_id || ''),
        material_name: item.material_name || '',
        pengawas_id: String(item.pengawas_id || ''),
        pengawas_name: item.pengawas_name || '',
        issue_breakdown: item.issue_breakdown || '',
        note: item.note || '',
        equipment_ids: [],
        item_ids: {},
        equipment_assignments: {}
      });
    }
    if (item.equipment_id) {
      const group = groups.get(key);
      const equipmentId = String(item.equipment_id);
      if (!group.equipment_ids.includes(equipmentId)) group.equipment_ids.push(equipmentId);
      group.item_ids[equipmentId] = item.item_id || item.id;
      group.equipment_assignments[equipmentId] = {
        karyawan_id: String(item.karyawan_id || ''),
        karyawan_name: item.karyawan_name || '',
        fuel_est: item.fuel_est === undefined ? '0.00' : item.fuel_est,
        hm_km_bd: item.hm_km_bd || item.hm_km_before_breakdown || ''
      };
    }
  });
  return [...groups.values()];
}

export function serializeBatch(batch) {
  return {
    status: batch.status,
    sequence: batch.sequence,
    start_time: toApiDateTime(batch.start_time),
    finish_time: toApiDateTime(batch.finish_time),
    kegiatan_id: batch.kegiatan_id,
    kegiatan_name: batch.kegiatan_name,
    material_id: batch.material_id,
    material_name: batch.material_name,
    pengawas_id: batch.pengawas_id,
    pengawas_name: batch.pengawas_name,
    issue_breakdown: batch.issue_breakdown,
    note: batch.note,
    equipment_ids: batch.equipment_ids,
    item_ids: batch.item_ids || {},
    equipment_assignments: batch.equipment_assignments
  };
}
