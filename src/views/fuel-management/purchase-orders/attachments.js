// FUEL-003 — logika murni lampiran PO (tanpa React/MUI supaya mudah dites).
export const ATT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const ATT_MAX_FILES = 10; // per PO (lampiran aktif)
export const ATT_ACCEPT = '.jpg,.jpeg,.png,.pdf';
export const ATT_HINT = 'JPG, PNG, PDF · maks 10 MB/file · maks 10 file';

const EXT_KIND = { jpg: 'IMG', jpeg: 'IMG', png: 'IMG', pdf: 'PDF' };

const extOf = (name) => {
  const m = /\.([A-Za-z0-9]+)$/.exec(String(name || '').trim());
  return m ? m[1].toLowerCase() : '';
};

// 'IMG' | 'PDF' | null (null = format tidak didukung). Berdasarkan ekstensi; server tetap cek MIME + magic bytes.
export const attachmentKind = (name) => EXT_KIND[extOf(name)] || null;

export const formatBytes = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v) || v < 0) return '-';
  if (v >= 1024 * 1024) return `${(v / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  if (v >= 1024) return `${Math.round(v / 1024)} KB`;
  return `${v} B`;
};

// Pesan galat untuk satu file ('' = lolos). `activeCount` = lampiran yang sudah dihitung (tidak termasuk file ini).
export const validateAttachmentFile = (file, activeCount = 0) => {
  if (!attachmentKind(file?.name)) return 'Format tidak didukung (hanya JPG, JPEG, PNG, PDF)';
  if (!Number(file?.size)) return 'File kosong';
  if (Number(file.size) > ATT_MAX_BYTES) return 'Ukuran melebihi 10 MB';
  if (activeCount >= ATT_MAX_FILES) return `Melebihi batas ${ATT_MAX_FILES} file per PO`;
  return '';
};

// Item yang dihitung pada "Lampiran (n)" dan kuota: bukan galat validasi, bukan yang ditandai hapus.
export const countsTowardQuota = (it) => !it.removed && !it.invalid;
export const attachmentCount = (items = []) => items.filter(countsTowardQuota).length;

let seq = 0;
const nextKey = () => `att-${Date.now().toString(36)}-${(seq += 1)}`;

// Tambahkan file terpilih ke daftar; file yang gagal validasi jadi chip galat (invalid) dan tidak pernah diunggah.
export const addPickedFiles = (items, files) => {
  const next = [...items];
  Array.from(files || []).forEach((file) => {
    const error = validateAttachmentFile(file, attachmentCount(next));
    next.push({
      key: nextKey(),
      source: 'local',
      file,
      name: file.name,
      size: file.size,
      kind: attachmentKind(file.name),
      status: error ? 'error' : 'pending',
      invalid: !!error,
      error,
      progress: 0
    });
  });
  return next;
};

// Item lokal yang harus diunggah (baru, atau gagal unggah sebelumnya).
export const uploadable = (items = []) => items.filter((it) => it.source === 'local' && !it.invalid && !it.removed && (it.status === 'pending' || it.status === 'error'));

// Antrean unggah berurutan, satu per satu. Gagal satu file tidak menghentikan yang lain.
// uploadFn(item) -> respons BE; onUpdate(key, patch). Mengembalikan { ok, failed }.
export const runUploadQueue = async (list, uploadFn, onUpdate, toMessage = (e) => e?.message || 'Gagal mengunggah') => {
  let ok = 0;
  let failed = 0;
  for (const it of list) {
    onUpdate(it.key, { status: 'uploading', progress: 0, error: '' });
    try {
      const res = await uploadFn(it);
      const row = res?.rows?.attachment || res?.rows || res || {};
      onUpdate(it.key, { status: 'done', source: 'saved', file: undefined, progress: 100, id: row.id ?? it.id, revisi_ke: row.revisi_ke });
      ok += 1;
    } catch (err) {
      onUpdate(it.key, { status: 'error', error: toMessage(err), progress: 0 });
      failed += 1;
    }
  }
  return { ok, failed };
};

// Normalisasi lampiran dari BE (GET .../attachments): daftar aktif + riwayat + can_manage.
export const normalizeAttachment = (a = {}) => ({
  id: a.id,
  name: a.nama_file || a.name || '-',
  size: Number(a.ukuran_byte ?? a.size) || 0,
  mime: a.mime || '',
  kind: attachmentKind(a.nama_file || a.name),
  revisi_ke: a.revisi_ke ?? null,
  aktif: a.aktif === undefined ? true : a.aktif === true || a.aktif === 'Y' || a.aktif === 1,
  dihapus_at: a.dihapus_at || null,
  diunggah_at: a.diunggah_at || null
});

export const normalizeAttachmentList = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const raw = (v) => (Array.isArray(v) ? v : []);
  // Bentuk BE asli: { diagnostic, rows: { rows: [aktif], riwayat: [], can_manage } }; bentuk lain tetap ditoleransi.
  const active = Array.isArray(rows) ? rows : raw(rows.rows ?? rows.aktif ?? rows.active ?? rows.attachments ?? rows.items);
  const history = raw(rows.riwayat ?? rows.history);
  const canManage = rows.can_manage ?? payload?.can_manage ?? payload?.extra?.can_manage;
  return {
    active: active.map(normalizeAttachment).filter((a) => a.aktif),
    history: history.map(normalizeAttachment),
    canManage: canManage === true || canManage === 1 || canManage === 'Y'
  };
};

// Item daftar form dari lampiran tersimpan.
export const savedToItem = (a) => ({ key: `saved-${a.id}`, source: 'saved', id: a.id, name: a.name, size: a.size, kind: a.kind, status: 'done', invalid: false, error: '', progress: 100, revisi_ke: a.revisi_ke });

// Hak kelola di form: Buat PO selalu; Revisi (PO disetujui) selalu karena operasi ditunda sampai revisi dibuat; Edit mengikuti can_manage server.
export const canManageInForm = ({ poId, deferred, serverCanManage }) => !poId || !!deferred || !!serverCanManage;

export const attachmentFileUrl = (base, poId, attId, { download = false } = {}) => `${base}/${poId}/attachments/${attId}/file${download ? '?download=1' : ''}`;
