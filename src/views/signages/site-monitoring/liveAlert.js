// SITEMON-001 (3.6): ringkasan Live Alert dihitung dari data Fleet Status Board (3.5).
// Fungsi murni, input = baris matrix fleet (bentuk sama dipakai groupFleetBoard.js).
// BUKAN teks hardcoded — semua angka & kode unit berasal dari data.

const STANDBY_NO_OPERATOR_LABEL = 'No Opr/Drv';
const KNOWN_STATUSES = ['beroperasi', 'standby', 'breakdown'];

function normalizeList(rows) {
  return (Array.isArray(rows) ? rows : []).filter(Boolean);
}

// Sama dengan getUnitLabel di groupFleetBoard.js (kode tanpa bagian dalam kurung).
function unitLabel(item) {
  const kode = String(item.equipment_kode || item.kode || item.code || item.kdunit || '');
  const cleaned = kode.replace(/\([^)]*\)?/g, '').replace(/[\u00a0\s]+/g, ' ').trim();
  return cleaned || String(item.equipment_abbr || '').trim();
}

export function summarizeLiveAlert(rows) {
  const list = normalizeList(rows);
  const breakdown = list.filter((item) => String(item.status || '').trim().toLowerCase() === 'breakdown');
  const standbyNoOperator = list.filter(
    (item) =>
      String(item.status || '').trim().toLowerCase() === 'standby' &&
      String(item.kegiatan_name || '').trim() === STANDBY_NO_OPERATOR_LABEL
  );
  const noStatus = list.filter((item) => !KNOWN_STATUSES.includes(String(item.status || '').trim().toLowerCase()));

  return {
    breakdown: { count: breakdown.length, units: breakdown.map(unitLabel).filter(Boolean) },
    standbyNoOperator: { count: standbyNoOperator.length, units: standbyNoOperator.map(unitLabel).filter(Boolean) },
    noStatus: { count: noStatus.length, units: noStatus.map(unitLabel).filter(Boolean) }
  };
}

/** Segmen marquee: [{ tone: 'red'|'yellow'|'grey', text }]. Dipisah bullet "•" oleh pemanggil. */
export function buildLiveAlertSegments(rows) {
  const s = summarizeLiveAlert(rows);
  const segments = [];

  if (s.breakdown.count > 0) {
    const units = s.breakdown.units.slice(0, 6).join(', ');
    segments.push({
      tone: 'red',
      text: `${s.breakdown.count} UNIT BREAKDOWN${units ? ` (${units})` : ''} — MENUNGGU TEKNISI`
    });
  }

  if (s.standbyNoOperator.count > 0) {
    const units = s.standbyNoOperator.units.slice(0, 6).join(', ');
    segments.push({
      tone: 'yellow',
      text: `${s.standbyNoOperator.count} UNIT STANDBY — NO OPERATOR${units ? ` (${units})` : ''}`
    });
  }

  if (s.noStatus.count > 0) {
    const units = s.noStatus.units.slice(0, 6).join(', ');
    segments.push({
      tone: 'grey',
      text: `${s.noStatus.count} UNIT TANPA STATUS${units ? ` (${units})` : ''} — PERLU DICEK`
    });
  }

  if (!segments.length) {
    segments.push({ tone: 'grey', text: 'SEMUA UNIT BEROPERASI NORMAL — TIDAK ADA ALERT AKTIF' });
  }

  return segments;
}
