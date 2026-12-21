/**
 * PRD-KEU-ENT-001 K15 — unit bisnis yang ditutup untuk dokumen baru (bisnis 5 / MTKE).
 * Server menandai lewat `accepts_new_documents: false` atau kolom `terima_dokumen_baru: 'N'`.
 * Form dokumen BARU menyembunyikannya; form ubah tetap menampilkan unit dokumen yang sedang diubah.
 */
export function acceptsNewDocuments(unit) {
  if (!unit) return false;
  return unit.accepts_new_documents !== false && String(unit.terima_dokumen_baru || 'Y').toUpperCase() !== 'N';
}

/** Saring unit bisnis untuk form: dokumen baru → hanya unit terbuka; selalu pertahankan unit yang sedang dipilih. */
export function unitsForNewDocument(units, currentId = null) {
  return (units || []).filter((u) => acceptsNewDocuments(u) || (currentId != null && currentId !== '' && String(u?.id) === String(currentId)));
}
