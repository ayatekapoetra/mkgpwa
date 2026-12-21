// Presentasi monitor outbox integrasi OPS → Accounting.

export const STATUS_FLOW = ['PENDING', 'PROCESSING', 'FAILED', 'BLOCKED_MAPPING', 'DEAD_LETTER', 'DELIVERED'];

export const STATUS_PRESENTATION = {
  PENDING: { label: 'Menunggu', color: 'info', hint: 'Di antrean, dikirim otomatis' },
  PROCESSING: { label: 'Diproses', color: 'primary', hint: 'Sedang dikirim ke Accounting' },
  FAILED: { label: 'Retry otomatis', color: 'warning', hint: 'Gagal sementara, dicoba ulang' },
  BLOCKED_MAPPING: { label: 'Perlu mapping', color: 'warning', hint: 'Menunggu mapping akun' },
  DEAD_LETTER: { label: 'Dihentikan', color: 'error', hint: 'Ditolak, perlu kirim ulang' },
  DELIVERED: { label: 'Terkirim', color: 'success', hint: 'Diterima Accounting' }
};

export const STATUS_TABS = [
  { value: 'OPEN', label: 'Belum terkirim', countKey: 'open' },
  { value: 'ATTENTION', label: 'Perlu perhatian', countKey: 'attention' },
  { value: 'QUEUE', label: 'Antrean', countKey: 'queue' },
  { value: 'DELIVERED', label: 'Terkirim', countKey: 'delivered' },
  { value: 'ALL', label: 'Semua', countKey: 'all' }
];

export const SEVERITY_PRESENTATION = {
  OK: { label: 'Selesai', color: 'success' },
  INFO: { label: 'Dalam antrean', color: 'info' },
  WARNING: { label: 'Dipantau sistem', color: 'warning' },
  ACTION_REQUIRED: { label: 'Perlu tindakan', color: 'warning' },
  CRITICAL: { label: 'Kritis', color: 'error' }
};

// PRD-KEU-ENT-001: entitas buku besar mkgkeu. Event lama berkode MTK-RNT/MTK-MNG/MTK-EKS difilter server sebagai MKG/MTK.
export const COMPANY_OPTIONS = [
  { value: 'MKG', label: 'MKG — CV. Makkuraga Tama' },
  { value: 'MTK', label: 'MTK — PT. Makkuraga Tama Kreasindo' }
];

const LEGACY_COMPANY_CODES = { 'MTK-RNT': 'MKG', 'MTK-MNG': 'MTK', 'MTK-EKS': 'MTK' };

/** Label kode entitas (kode lama ditampilkan dengan entitas barunya). */
export function companyLabel(code) {
  if (!code) return '—';
  const mapped = LEGACY_COMPANY_CODES[code];
  return mapped ? `${mapped} (dulu ${code})` : code;
}

export const EMPTY_SUMMARY = {
  pending: 0,
  processing: 0,
  failed: 0,
  blocked_mapping: 0,
  dead_letter: 0,
  delivered: 0,
  attention: 0,
  queue: 0,
  open: 0,
  all: 0
};

/** Tanggal dari API bisa "YYYY-MM-DD HH:mm:ss" (waktu lokal server) atau ISO. */
export function parseDate(value) {
  if (!value) return null;
  const date = new Date(typeof value === 'string' && /^\d{4}-\d{2}-\d{2} /.test(value) ? value.replace(' ', 'T') : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = parseDate(value);
  return date ? date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : String(value);
}

export function formatRelative(value, now = Date.now()) {
  const date = parseDate(value);
  if (!date) return '-';
  const diff = Math.round((date.getTime() - now) / 1000);
  const abs = Math.abs(diff);
  if (abs < 45) return diff > 0 ? 'sebentar lagi' : 'baru saja';
  const units = [
    [60, 'dtk', 1],
    [3600, 'mnt', 60],
    [86400, 'jam', 3600],
    [2592000, 'hari', 86400],
    [Infinity, 'bln', 2592000]
  ];
  const [, unit, size] = units.find(([limit]) => abs < limit);
  const amount = Math.max(1, Math.round(abs / size));
  return diff > 0 ? `dalam ${amount} ${unit}` : `${amount} ${unit} lalu`;
}

export function minutesSince(value, now = Date.now()) {
  const date = parseDate(value);
  return date ? Math.max(0, (now - date.getTime()) / 60000) : 0;
}

export function formatMoney(value, currency = 'IDR') {
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '-';
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: currency || 'IDR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(Number(value));
  } catch {
    return Number(value).toLocaleString('id-ID');
  }
}

/** Kesehatan integrasi untuk panel header. */
export function healthOf(summary = EMPTY_SUMMARY, health = {}) {
  const stalled = health.due_now > 0 && minutesSince(health.oldest_due_at) > 10;
  if (summary.dead_letter > 0 || summary.blocked_mapping > 0) {
    return { tone: 'error', label: 'Perlu tindakan', text: `${summary.dead_letter + summary.blocked_mapping} data tertahan dan butuh penanganan manual.` };
  }
  if (summary.failed > 0 || stalled) {
    return { tone: 'warning', label: 'Antrean melambat', text: stalled ? 'Ada antrean jatuh tempo lebih dari 10 menit. Periksa dispatcher.' : 'Sebagian data sedang dicoba ulang otomatis.' };
  }
  return { tone: 'success', label: 'Integrasi sehat', text: summary.queue > 0 ? 'Antrean berjalan normal.' : 'Semua data sudah terkirim ke Accounting.' };
}

export const ERROR_MESSAGES = {
  INTEGRATION_DISABLED: 'Integrasi akunting sedang nonaktif.',
  OUTBOX_NOT_FOUND: 'Data outbox tidak ditemukan.',
  REQUEUE_REASON_REQUIRED: 'Alasan kirim ulang wajib diisi.'
};

export function translateError(message = '') {
  const text = String(message || '');
  if (ERROR_MESSAGES[text]) return ERROR_MESSAGES[text];
  if (text.startsWith('OUTBOX_STATUS_NOT_DISPATCHABLE')) return `Status sudah berubah (${text.split(':')[1] || '-'}), tidak bisa dikirim sekarang.`;
  if (text.startsWith('OUTBOX_STATUS_NOT_REQUEUEABLE')) return `Status sudah berubah (${text.split(':')[1] || '-'}), tidak bisa dikirim ulang.`;
  if (text.startsWith('OUTBOX_NOT_ACCOUNTING_EVENT')) return 'Jenis event ini tidak mendukung kirim ulang manual.';
  return text;
}

export function getErrorMessage(error, fallback = 'Gagal memuat data outbox') {
  return translateError(error?.response?.data?.diagnostic?.message || error?.diagnostic?.message || error?.message || fallback);
}
