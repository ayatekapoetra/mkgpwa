/**
 * Aturan ganti nama COA di form (cermin be CoaMasterService.renamePlan; server tetap penentu akhir).
 * Unit bisnis yang terhubung ke mkgkeu: nama hanya boleh diganti bila COA terpetakan ke akun mkgkeu
 * yang valid dan tidak dipakai COA lain; nama akun mkgkeu ikut diganti saat disimpan.
 *
 * Hasil: { locked, reason, notice }
 *  - locked: kolom nama dikunci; reason: penjelasan untuk pengguna.
 *  - notice: pemberitahuan nama akun mkgkeu yang ikut berubah (hanya saat nama diubah).
 */
const clean = (v) => (v === undefined || v === null ? '' : String(v).trim());

export function coaRenameState({ isEdit, keuOnly = false, integrated, coa, values, statusLabel = '' }) {
  const none = { locked: false, reason: null, notice: null };
  if (!isEdit || !coa || keuOnly || !integrated) return none;

  const alias = clean(values.alias);
  const aliasChanged = alias !== clean(coa.alias);
  const name = clean(values.coa_name);
  const nameChanged = name !== clean(coa.coa_name);

  if (!alias) {
    return { locked: true, reason: 'Nama akun dikunci karena COA ini belum dipetakan ke akun mkgkeu. Petakan dulu agar nama di mkgapp dan mkgkeu tetap sama.', notice: null };
  }
  if (!aliasChanged) {
    if (coa.keu_mapping_status !== 'VALID') {
      return { locked: true, reason: `Nama akun dikunci karena pemetaan ke mkgkeu bermasalah${statusLabel ? ` (${statusLabel})` : ''}. Perbaiki pemetaan dulu.`, notice: null };
    }
    const siblings = Array.isArray(coa.sibling_mappings) ? coa.sibling_mappings : [];
    if (siblings.length) {
      return {
        locked: true,
        reason: `Nama akun dikunci karena akun mkgkeu ${alias} juga dipakai COA lain. Pisahkan pemetaannya dulu, atau ganti nama langsung di mkgkeu.`,
        notice: null
      };
    }
  }

  if (!nameChanged || !name) return none;
  const keuName = aliasChanged ? '' : clean(coa.keu_coa_name);
  if (keuName === name) return none;
  return {
    locked: false,
    reason: null,
    notice: keuName
      ? `Nama akun mkgkeu ${alias} "${keuName}" juga akan diganti menjadi "${name}".`
      : `Nama akun mkgkeu ${alias} juga akan diganti menjadi "${name}".`
  };
}
