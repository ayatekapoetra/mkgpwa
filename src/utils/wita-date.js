// Tanggal kalender WITA (Asia/Makassar) untuk form persediaan.
// Aturan: tanggal terima barang & tanggal pemakaian barang tidak boleh melebihi hari ini (WITA),
// apa pun zona waktu perangkat. Hari ini dan tanggal mundur tetap boleh.

const TIMEZONE = 'Asia/Makassar';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const pad = (n) => String(n).padStart(2, '0');

// Hari ini menurut WITA, 'YYYY-MM-DD'.
export const todayWita = (now = new Date()) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}`;
};

// 'YYYY-MM-DD' atau Date → 'YYYY-MM-DD'; null bila kosong/tidak valid.
// Date dibaca menurut kalender lokal perangkat, karena Yup.date() mengubah '2026-12-31' menjadi 31 Des 00:00 waktu lokal.
const toIsoDate = (value) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === 'string' ? value.trim() : '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
};

// true bila tanggal setelah hari ini (WITA); false untuk hari ini, tanggal mundur, dan nilai kosong/tidak valid.
export const isAfterTodayWita = (value, today = todayWita()) => {
  const date = toIsoDate(value);
  return Boolean(date) && date > today;
};

// Mis. futureDateMessage('Tanggal terima') → 'Tanggal terima tidak boleh melebihi hari ini (31 Des 2026)'.
export const futureDateMessage = (label, today = todayWita()) => {
  const [year, month, day] = today.split('-');
  return `${label} tidak boleh melebihi hari ini (${day} ${MONTHS[Number(month) - 1]} ${year})`;
};
