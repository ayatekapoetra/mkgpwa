/**
 * Normalkan nilai filter ID menjadi array string unik.
 * Menerima array, satu ID, atau ID dipisah koma (termasuk nilai lama di sessionStorage).
 */
export const toIdList = (value) => {
  if (value === undefined || value === null || value === '') return [];
  const raw = Array.isArray(value) ? value : String(value).split(',');
  return [...new Set(raw.map((id) => String(id ?? '').trim()).filter(Boolean))];
};
