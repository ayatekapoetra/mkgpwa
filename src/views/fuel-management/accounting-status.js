// Util murni FUEL-ACC-001: status kiriman jurnal ke mkgkeu + aturan alasan. Tanpa React supaya bisa dites dengan node --test.
// BE: akunting = null | { kode: TERJURNAL|TERKIRIM|DIBALIK|DIBUKA|MENUNGGU|GAGAL, outbox, pesan, journal_no? }
const STATUS = {
  TERJURNAL: { label: 'Sudah dijurnal', color: 'success' },
  TERKIRIM: { label: 'Terkirim ke mkgkeu', color: 'success' },
  DIBALIK: { label: 'Jurnal dibalik', color: 'default' },
  DIBUKA: { label: 'Pembukaan terkirim', color: 'default' },
  MENUNGGU: { label: 'Menunggu dikirim ke mkgkeu', color: 'info' },
  GAGAL: { label: 'Gagal di mkgkeu', color: 'error' }
};

export const accountingStatus = (akunting) => {
  if (!akunting || !akunting.kode) return null;
  const s = STATUS[akunting.kode] || { label: akunting.kode, color: 'default' };
  return { ...s, kode: akunting.kode, journalNo: akunting.journal_no || '', message: akunting.pesan || '' };
};

export const MIN_REASON = 10;
export const validateActionReason = (value) => {
  const n = String(value || '').trim().length;
  if (n < MIN_REASON) return `Alasan minimal ${MIN_REASON} karakter`;
  return n > 255 ? 'Alasan maksimal 255 karakter' : '';
};
