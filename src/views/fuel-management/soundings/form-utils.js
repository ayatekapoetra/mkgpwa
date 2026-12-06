// Util murni Form Input Sonding semua tangki (FUEL-007 REV-1, rute /fuel-management/soundings/new). Tanpa React (bisa dites node --test).
// Perhitungan resmi (liter, stok sistem, selisih, status) tetap dari BE; FE hanya menampilkan.
import { SOUNDING_PATH, addDays, defaultSoundingDate, toSoundingPayload, validateSoundingInput } from './utils';

export const SOUNDING_NEW_PATH = `${SOUNDING_PATH}/new`;
export const FORM_SCAN_DAYS = 7; // cari mundur dari kemarin: hari operasional terakhir yang masih ada tangki belum disonding
const asList = (v) => (Array.isArray(v) ? v : []);

export const soundingNewLink = ({ dateOps, tankId } = {}) => {
  const q = new URLSearchParams({ ...(dateOps ? { date_ops: dateOps } : {}), ...(tankId ? { tank_id: String(tankId) } : {}) }).toString();
  return q ? `${SOUNDING_NEW_PATH}?${q}` : SOUNDING_NEW_PATH;
};
// Kotak kunci "Isi Sonding X ->" mengarah ke form baru (bawa date_ops + tank_id BE apa adanya).
export const lockFormLink = (lock) => soundingNewLink({ dateOps: lock?.dateOps, tankId: lock?.tankId });
export const soundingListLink = (dateOps) => (dateOps ? `${SOUNDING_PATH}?${new URLSearchParams({ date_ops: dateOps }).toString()}` : SOUNDING_PATH);

// Tangki bisa diisi: berlaku & belum disonding. Lainnya read-only.
export const isPending = (t) => !!t && t.berlaku && t.soundingId === null;
export const isFormInputTank = (t, day, canInsert) => !!canInsert && !!day?.canFill && isPending(t);
export const hasValue = (v) => v !== undefined && v !== null && String(v).trim() !== '';

// Kandidat tanggal default: kemarin, kemarin-1, ... (hanya hari yang sudah berakhir).
export const candidateDates = (now = new Date(), n = FORM_SCAN_DAYS) => {
  const first = defaultSoundingDate(now);
  return Array.from({ length: n }, (_, i) => addDays(first, -i));
};
// days = [{ dateOps, day }] urut terbaru -> lama. Pilih yang terbaru bisa diisi & masih ada tangki belum disonding; selain itu kemarin.
export const pickDefaultDate = (days, now = new Date()) => {
  const hit = asList(days).find((d) => d?.day?.canFill && asList(d.day.tanks).some(isPending));
  return hit ? hit.dateOps : defaultSoundingDate(now);
};

// Selisih & status langsung (perkiraan tampilan; yang resmi dihitung BE saat simpan). Toleransi dari BE.
export const liveEstimate = (tank, liter) => {
  if (!tank || liter === null || liter === undefined || tank.stokSistem === null) return null;
  const selisih = Math.round((liter - tank.stokSistem) * 100) / 100;
  const status = tank.toleransi !== null ? (Math.abs(selisih) <= tank.toleransi ? 'OK' : 'SELISIH') : null;
  return { selisih, status };
};

// Simpan semua tangki yang diisi, BERURUTAN (satu POST per tangki). `results` = hasil percobaan sebelumnya:
// tangki yang sudah ok tidak dikirim ulang (tidak dobel); bila hanya fotonya gagal, hanya foto diunggah ulang.
// deps = { save(payload), upload(id, file), fail(err) -> { message, status, refresh } }.
export const saveAllSoundings = async ({ tanks, inputs = {}, notes = {}, photos = {}, dateOps, results = {}, deps }) => {
  const out = { ...results };
  for (const t of tanks) {
    const key = String(t.tankId);
    const prev = out[key];
    if (prev?.ok && !prev.photoPending) continue;
    if (!prev?.ok && !hasValue(inputs[key])) continue;
    let id = prev?.ok ? prev.id : null;
    if (!prev?.ok) {
      const found = validateSoundingInput(t, inputs[key]);
      if (found) {
        out[key] = { ok: false, message: found, invalid: true };
        continue;
      }
      try {
        const res = await deps.save(toSoundingPayload(t, inputs[key], dateOps, { catatan: String(notes[key] || '').trim() }));
        id = res?.rows?.id ?? null;
        out[key] = { ok: true, id, photoPending: false, message: 'Tersimpan' };
      } catch (err) {
        const e = deps.fail(err);
        out[key] = { ok: false, message: e.message, status: e.status, refresh: !!e.refresh };
        continue;
      }
    }
    if (photos[key] && id) {
      try {
        await deps.upload(id, photos[key]);
        out[key] = { ...out[key], photoPending: false, message: 'Tersimpan + foto terunggah' };
      } catch (err) {
        out[key] = { ...out[key], photoPending: true, message: `Tersimpan, foto gagal diunggah: ${deps.fail(err).message}` };
      }
    }
  }
  const all = Object.values(out).filter(Boolean);
  return { results: out, allDone: all.length > 0 && all.every((r) => r.ok && !r.photoPending), savedCount: all.filter((r) => r.ok).length };
};
