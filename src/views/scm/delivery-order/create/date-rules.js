/**
 * PRD-P2PAP-001 FR-0.5 — aturan tanggal pengiriman (serah barang) Delivery Order di sisi form.
 * Server tetap penentu akhir (batas hari per bisnis, tanggal PO close); form hanya memberi petunjuk awal.
 */
export const DO_BACKDATE_MAX_DAYS = 7;
export const DO_REASON_MIN_LENGTH = 10;
export const DO_REASON_MAX_LENGTH = 200;

/** Kode error server yang berarti "isi alasan tanggal mundur". */
export const DO_REASON_ERROR_CODES = ['DO_BACKDATE_REASON_REQUIRED', 'DO_DATE_BEFORE_PO_CLOSE'];

const DAY_MS = 24 * 60 * 60 * 1000;

/** 'DD-MM-YYYY HH:mm' (format InputDateTime) atau 'YYYY-MM-DD…' → nomor hari kalender; null bila tidak valid. */
function dayNumber(value) {
  const text = String(value || '').trim();
  const dmy = /^(\d{2})-(\d{2})-(\d{4})/.exec(text);
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  let parts = null;
  if (dmy) parts = [dmy[3], dmy[2], dmy[1]];
  else if (ymd) parts = [ymd[1], ymd[2], ymd[3]];
  if (!parts) return null;
  const [year, month, day] = parts.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / DAY_MS;
}

/** Hari ini menurut kalender lokal perangkat, format YYYY-MM-DD. */
export function localToday(now = new Date()) {
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Selisih hari tanggal pengiriman terhadap hari ini (positif = mundur, negatif = masa depan); null bila tidak valid. */
export function deliveryDaysBack(deliveredAt, today = localToday()) {
  const delivered = dayNumber(deliveredAt);
  const now = dayNumber(today);
  return delivered === null || now === null ? null : now - delivered;
}

export function isDeliveryInFuture(deliveredAt, today = localToday()) {
  const days = deliveryDaysBack(deliveredAt, today);
  return days !== null && days < 0;
}

/** Alasan wajib bila mundur lebih dari batas hari, atau server sudah memintanya (mis. sebelum tanggal PO close). */
export function isBackdateReasonRequired(values = {}, today = localToday()) {
  if (values.backdate_reason_required) return true;
  const days = deliveryDaysBack(values.delivered_at, today);
  return days !== null && days > DO_BACKDATE_MAX_DAYS;
}

/** Pesan error alasan, atau '' bila valid. */
export function backdateReasonError(values = {}, today = localToday()) {
  const text = String(values.backdate_reason || '').trim();
  if (text.length > DO_REASON_MAX_LENGTH) return `Alasan maksimal ${DO_REASON_MAX_LENGTH} karakter`;
  if (!isBackdateReasonRequired(values, today)) return '';
  if (text.length < DO_REASON_MIN_LENGTH) return `Isi alasan tanggal mundur minimal ${DO_REASON_MIN_LENGTH} karakter`;
  return '';
}
