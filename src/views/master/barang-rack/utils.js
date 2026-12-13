import moment from 'moment';
import 'moment/locale/id';

export const SO_STATUS = {
  locked: { label: 'Wajib SO', color: 'error', hint: 'Cycle time stockopname sudah jatuh tempo' },
  ok: { label: 'SO Aman', color: 'success', hint: 'Stockopname masih dalam cycle time' },
  not_required: { label: 'Tidak wajib', color: 'secondary', hint: 'Cycle time belum diatur' }
};

export const ISI_OPTIONS = [
  { key: 'terisi', teks: 'Terisi stok' },
  { key: 'kosong', teks: 'Kosong' }
];

export const SO_OPTIONS = [
  { key: 'locked', teks: 'Wajib SO (jatuh tempo)' },
  { key: 'ok', teks: 'SO aman' },
  { key: 'not_required', teks: 'Tidak wajib SO' }
];

export const formatNumber = (value, digits = 0) =>
  Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const formatDate = (value, fmt = 'DD MMM YYYY') => (value ? moment(value).locale('id').format(fmt) : '-');

export const fromNow = (value) => (value ? moment(value).locale('id').fromNow() : '-');

// Sisa hari menuju jatuh tempo SO (negatif = lewat).
export const daysToDue = (nextDueAt) => (nextDueAt ? moment(nextDueAt).startOf('day').diff(moment().startOf('day'), 'days') : null);

export const gudangLabel = (row) => [row?.gudang_kode, row?.gudang_nama].filter(Boolean).join(' · ') || '-';
