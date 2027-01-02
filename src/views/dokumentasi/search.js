/** Pencarian dokumentasi (fungsi murni; indeksnya disusun di search-index.js). */

const normalize = (text) => String(text || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Isian form per kelompok, diberi nomor urut dan id untuk dituju (#isian-<form>-<nomor>). Dipakai FormGuide dan pencarian. */
export function formItems(formId, form) {
  let n = 0;
  return form.groups.map((g) => ({ ...g, fields: g.fields.map((f) => ({ ...f, n: ++n, id: `isian-${formId}-${n}` })) }));
}

/** Satu baris indeks: { slug, doc, id, kind, title, text }. */
export function buildIndex(docs, extras = {}) {
  return docs.flatMap((doc) => {
    const entry = (kind, id, title, more = "") => ({ slug: doc.slug, doc: doc.title, id, kind, title, text: normalize(`${title} ${more}`) });
    const { errors = [], faq = [], forms = {} } = extras[doc.slug] || {};
    return [
      entry("Panduan", "", doc.title, `${doc.menu} ${doc.summary}`),
      ...doc.sections.flatMap((s) => [
        entry("Bagian", s.id, s.title, doc.title),
        ...s.items.map((it) => entry(s.id === "kasus" ? "Contoh kasus" : "Bagian", it.id, it.title, doc.title)),
      ]),
      ...Object.entries(forms).flatMap(([id, form]) => formItems(id, form).flatMap((g) => g.fields.map((f) => entry("Isian form", f.id, f.label, `${doc.title} ${form.title} ${f.how} ${f.example || ""}`)))),
      ...errors.map((e, i) => entry("Pesan error", `error-${i + 1}`, e.pesan, `${e.sebab} ${e.solusi}`)),
      ...faq.map((f, i) => entry("Tanya jawab", `faq-${i + 1}`, f.q, typeof f.a === "string" ? f.a : "")),
    ];
  });
}

/**
 * Kata kunci pendek (sampai 3 kata) harus cocok semua. Kalimat lebih panjang, misalnya pesan error yang
 * disalin dari layar, cukup cocok 60% katanya; nominal dan nomor dokumen di dalamnya diabaikan.
 */
export function searchDocs(index, query, limit = 12) {
  const all = [...new Set(normalize(query).split(" ").filter((w) => w.length > 1))];
  if (!all.length) return [];
  const plain = all.filter((w) => !/\d/.test(w));
  const words = plain.length > 3 ? plain : all;
  const needed = words.length <= 3 ? 1 : 0.6;
  return index
    .map((item, order) => {
      const title = normalize(item.title);
      const hit = words.filter((w) => item.text.includes(w)).length / words.length;
      const inTitle = words.filter((w) => title.includes(w)).length / words.length;
      return { item, order, hit, inTitle };
    })
    .filter((r) => r.hit >= needed)
    .sort((a, b) => b.inTitle - a.inTitle || b.hit - a.hit || a.order - b.order)
    .slice(0, limit)
    .map((r) => r.item);
}
