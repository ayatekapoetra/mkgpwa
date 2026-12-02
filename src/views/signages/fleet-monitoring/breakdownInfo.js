// FLEETMON-002: info breakdown (status perbaikan + lama BD + keluhan) pada kotak unit. Fungsi murni.
// Field opsional dari BE: bd_source, bd_since (ISO), bd_status, bd_status_label, bd_issue, daily_breakdown_id.
// Bila field tidak ada, semua fungsi mengembalikan null/false sehingga tampilan lama tidak berubah.

/** Lama BD: "<n>m", "<j>j <m>m", "<h> hari <j>j". Input: milidetik. */
export function formatBdDuration(ms) {
  const totalMin = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
  if (totalMin < 60) return `${totalMin}m`;
  const totalHours = Math.floor(totalMin / 60);
  if (totalHours < 24) return `${totalHours}j ${totalMin % 60}m`;
  return `${Math.floor(totalHours / 24)} hari ${totalHours % 24}j`;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatSince(date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Info BD sebuah unit, atau null bila bukan kotak breakdown berinfo. */
export function getBreakdownInfo(item, now = Date.now()) {
  if (!item || String(item.status || '').toLowerCase() !== 'breakdown') return null;
  const label = String(item.bd_status_label || '').trim();
  if (!item.bd_since || !label) return null;
  const since = new Date(item.bd_since);
  if (Number.isNaN(since.getTime())) return null;
  const duration = formatBdDuration(Number(now) - since.getTime());
  return {
    statusLabel: label,
    duration,
    line: `${label} · ${duration}`,
    issue: String(item.bd_issue || '').trim(),
    sinceText: formatSince(since)
  };
}

/** Teks tooltip kotak breakdown (model/nama, sejak, status, keluhan, lokasi), dipisah baris baru. */
export function buildBreakdownTooltip(item, info, { unitCode = '', location = '' } = {}) {
  return [
    [unitCode, item.equipment_model || item.equipment_nama].filter(Boolean).join(' · ') || null,
    `Breakdown sejak ${info.sinceText} (${info.duration})`,
    `Status perbaikan: ${info.statusLabel}`,
    info.issue ? `Keluhan: ${info.issue}` : null,
    location ? `Lokasi: ${location}` : null
  ].filter(Boolean).join('\n');
}

/** True bila ada unit dari Daily Breakdown aktif di grup status (units atau kinds[].units). */
export function groupHasDailyBreakdown(status) {
  if (!status) return false;
  const units = status.kinds ? status.kinds.flatMap((k) => k.units || []) : status.units || [];
  return units.some((u) => u && u.bd_source === 'daily_breakdown');
}

export const DAILY_BREAKDOWN_NOTE = '(termasuk dari Daily Breakdown aktif)';
