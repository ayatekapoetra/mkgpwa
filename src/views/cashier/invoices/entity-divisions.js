/**
 * PRD-KEU-ENT-001 — pilihan entitas & divisi form Invoices.
 * - MKG (bisnis 1): divisi Rental saja, otomatis.
 * - MTK (bisnis 3): Rental, Mining (termasuk barging), Eksplorasi (Drilling).
 * - Bisnis 5 (MTKE) tidak bisa dipilih untuk invoice baru (accepts_new_documents = false).
 * Divisi lama B & I (selectable: false) tetap dikenali untuk menampilkan invoice lama.
 */

/** Divisi yang boleh dipilih untuk entitas (tanpa entitas: semua divisi yang masih bisa dipilih). */
export function divisionsForEntity(options, entity) {
  const all = (options && options.divisions) || [];
  const selectable = all.filter((d) => d.selectable !== false);
  const allowed = entity && Array.isArray(entity.divisions) && entity.divisions.length ? entity.divisions.map(String) : null;
  return allowed ? selectable.filter((d) => allowed.includes(d.code)) : selectable;
}

/** Entitas penerbit untuk form: yang menerima dokumen baru, ditambah entitas invoice yang sedang diubah. */
export function entitiesForForm(options, currentBisnisId) {
  const all = (options && options.entities) || [];
  return all.filter((e) => e.accepts_new_documents !== false || String(e.id) === String(currentBisnisId || ''));
}

/** Divisi setelah entitas berganti: divisi tetap entitas, atau divisi sekarang bila masih berlaku, atau kosong. */
export function divisionAfterEntityChange(options, entity, currentDivision) {
  if (entity && entity.fixed_division_code) return entity.fixed_division_code;
  const allowed = divisionsForEntity(options, entity).map((d) => d.code);
  return currentDivision && allowed.includes(currentDivision) ? currentDivision : '';
}
