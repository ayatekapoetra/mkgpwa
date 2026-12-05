const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const PO = 'src/views/fuel-management/purchase-orders';

async function load() {
  const { code } = await transform(fs.readFileSync(path.join(root, PO, 'attachments.js'), 'utf8'), {
    filename: 'attachments.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}
const src = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const file = (name, size) => ({ name, size });
const MB = 1024 * 1024;

test('validasi klien: format, ukuran, kuota, file kosong', async () => {
  const u = await load();
  assert.equal(u.validateAttachmentFile(file('a.pdf', 100)), '');
  assert.equal(u.validateAttachmentFile(file('a.JPG', 100)), '');
  assert.equal(u.validateAttachmentFile(file('a.jpeg', 100)), '');
  assert.equal(u.validateAttachmentFile(file('a.png', 10 * MB)), ''); // tepat 10 MB lolos
  assert.match(u.validateAttachmentFile(file('a.docx', 100)), /Format tidak didukung/);
  assert.match(u.validateAttachmentFile(file('a.exe', 100)), /Format tidak didukung/);
  assert.match(u.validateAttachmentFile(file('noext', 100)), /Format tidak didukung/);
  assert.match(u.validateAttachmentFile(file('a.pdf', 10 * MB + 1)), /10 MB/);
  assert.match(u.validateAttachmentFile(file('a.pdf', 0)), /kosong/);
  assert.match(u.validateAttachmentFile(file('a.pdf', 5), 10), /10 file/);
  assert.equal(u.validateAttachmentFile(file('a.pdf', 5), 9), '');
  assert.equal(u.attachmentKind('x.PNG'), 'IMG');
  assert.equal(u.attachmentKind('x.pdf'), 'PDF');
  assert.equal(u.formatBytes(640 * 1024), '640 KB');
  assert.equal(u.formatBytes(1.8 * MB), '1,8 MB');
});

test('addPickedFiles: chip galat per file, kuota 10 dihitung hanya file valid', async () => {
  const u = await load();
  const files = [file('ok1.pdf', 10), file('bad.docx', 10), file('big.pdf', 11 * MB)];
  for (let i = 0; i < 10; i += 1) files.push(file(`f${i}.png`, 10));
  const items = u.addPickedFiles([], files);
  assert.equal(items.length, 13);
  assert.equal(items[1].status, 'error');
  assert.equal(items[1].invalid, true);
  assert.equal(items[2].invalid, true);
  // 1 (ok1) + 9 dari f0..f8 = 10 valid; f9 ke-11 ditolak
  assert.equal(u.attachmentCount(items), 10);
  assert.match(items[12].error, /batas 10 file/);
  // chip galat tidak pernah masuk antrean unggah
  assert.equal(u.uploadable(items).length, 10);
  assert.ok(u.uploadable(items).every((i) => !i.invalid));
});

test('antrean unggah: berurutan satu per satu, gagal satu tidak menghentikan, coba lagi hanya yang gagal', async () => {
  const u = await load();
  let items = u.addPickedFiles([], [file('a.pdf', 1), file('b.png', 1), file('c.pdf', 1)]);
  const upd = (key, patch) => { items = items.map((i) => (i.key === key ? { ...i, ...patch } : i)); };
  const order = [];
  let active = 0;
  let maxActive = 0;
  const fn = async (it) => {
    active += 1; maxActive = Math.max(maxActive, active);
    order.push(it.name);
    await new Promise((r) => setTimeout(r, 2));
    active -= 1;
    if (it.name === 'b.png') throw new Error('S3 down');
    return { rows: { id: 100 + order.length, revisi_ke: 0 } };
  };
  const r = await u.runUploadQueue(u.uploadable(items), fn, upd, (e) => e.message);
  assert.deepEqual(order, ['a.pdf', 'b.png', 'c.pdf']);
  assert.equal(maxActive, 1);
  assert.deepEqual(r, { ok: 2, failed: 1 });
  assert.equal(items[0].status, 'done');
  assert.equal(items[0].source, 'saved');
  assert.equal(items[1].status, 'error');
  assert.equal(items[1].error, 'S3 down');
  assert.equal(items[1].source, 'local');
  // retry: hanya yang gagal
  const again = u.uploadable(items);
  assert.deepEqual(again.map((i) => i.name), ['b.png']);
  const r2 = await u.runUploadQueue(again, async () => ({ rows: { id: 9 } }), upd);
  assert.deepEqual(r2, { ok: 1, failed: 0 });
  assert.equal(items[1].status, 'done');
  assert.equal(u.uploadable(items).length, 0);
});

test('normalisasi respons BE dan can_manage (read-only)', async () => {
  const u = await load();
  const n = u.normalizeAttachmentList({
    rows: {
      can_manage: false,
      aktif: [{ id: 1, nama_file: 'p.pdf', ukuran_byte: 2048, revisi_ke: 0 }],
      riwayat: [{ id: 2, nama_file: 'old.jpg', ukuran_byte: 10, revisi_ke: 0, aktif: 'N', dihapus_at: '2026-12-05' }]
    }
  });
  assert.equal(n.canManage, false);
  assert.equal(n.active.length, 1);
  assert.equal(n.active[0].kind, 'PDF');
  assert.equal(n.history[0].aktif, false);
  assert.equal(u.normalizeAttachmentList({ rows: { can_manage: true, aktif: [] } }).canManage, true);
  assert.equal(u.normalizeAttachmentList(null).canManage, false);
});

test('form: tombol di kiri baris bawah, input hidden multiple accept, unggah setelah simpan, read-only', () => {
  const form = src(`${PO}/form.js`);
  const comp = src(`${PO}/PoAttachments.js`);
  assert.match(comp, /\+ Lampiran/);
  assert.match(comp, /multiple/);
  assert.match(comp, /hidden/);
  assert.match(comp, /accept=\{ATT_ACCEPT\}/);
  // tombol lampiran muncul sebelum Batal / Simpan Draft / Ajukan dalam baris yang sama
  const iBtn = form.indexOf('<AttachButton');
  assert.ok(iBtn > 0 && iBtn < form.indexOf('Simpan Draft') && iBtn < form.indexOf("'Ajukan'"));
  assert.ok(form.indexOf('<AttachmentChips') < iBtn, 'chip di atas baris tombol');
  // Buat PO: savePo dulu, baru uploadItems, baru submitPo
  const iSave = form.indexOf('await savePo(');
  const iUp = form.indexOf('uploadItems(savedId, list)');
  const iSubmit = form.indexOf('await submitPo(savedId)');
  assert.ok(iSave > 0 && iUp > iSave && iSubmit > iUp);
  // read-only bila server melarang
  assert.match(form, /attReadOnly = !!id && !isRevise && !serverCanManage/);
  assert.match(form, /\{!attReadOnly && <AttachButton/);
  assert.match(comp, /readOnly \? null|!readOnly && \(/);
  // Edit: unggah langsung, hapus = DELETE
  assert.match(form, /deletePoAttachment\(id, item\.id\)/);
});

test('detail: kartu Lampiran di atas tombol Setujui/Tolak; riwayat lipat', () => {
  const d = src(`${PO}/detail.js`);
  const comp = src(`${PO}/PoAttachments.js`);
  assert.ok(d.indexOf('<AttachmentCard') > 0 && d.indexOf('<AttachmentCard') < d.indexOf('Setujui\n'));
  assert.match(comp, /Riwayat lampiran/);
  assert.match(comp, /component="details"/);
  assert.match(comp, /Lihat/);
  assert.match(comp, /Unduh/);
});

// Payload BE ASLI GET /fuel-management/purchase-orders/:id/attachments (FIX-1 D-1).
const BE_PAYLOAD = {
  diagnostic: { status: 'OK', total: 2 },
  rows: {
    rows: [
      { id: 11, po_id: 5, nama_file: 'nota.pdf', mime: 'application/pdf', ukuran_byte: 20480, revisi_ke: 0, aktif: 'Y', diunggah_at: '2026-12-05 15:40:00' },
      { id: 12, po_id: 5, nama_file: 'foto.jpg', mime: 'image/jpeg', ukuran_byte: 1024, revisi_ke: 0, aktif: 'Y', diunggah_at: '2026-12-05 15:41:00' }
    ],
    riwayat: [{ id: 9, po_id: 5, nama_file: 'lama.png', mime: 'image/png', ukuran_byte: 10, revisi_ke: 0, aktif: 'N', dihapus_at: '2026-12-05 15:42:00' }],
    can_manage: true
  }
};

test('D-1: payload BE asli rows.rows terbaca (Detail & Edit/Revisi)', async () => {
  const u = await load();
  const n = u.normalizeAttachmentList(BE_PAYLOAD);
  assert.equal(n.active.length, 2);
  assert.equal(n.active[0].name, 'nota.pdf');
  assert.equal(n.active[0].kind, 'PDF');
  assert.equal(n.active[1].kind, 'IMG');
  assert.equal(n.history.length, 1);
  assert.equal(n.canManage, true);
  const chips = n.active.map(u.savedToItem);
  assert.equal(chips[0].source, 'saved');
  assert.equal(chips[0].id, 11);
  // bentuk lain tetap toleran
  assert.equal(u.normalizeAttachmentList({ rows: BE_PAYLOAD.rows.rows }).active.length, 2);
  assert.equal(u.normalizeAttachmentList({ rows: { aktif: BE_PAYLOAD.rows.rows } }).active.length, 2);
  // form & detail memakai normalizer ini
  assert.match(src(`${PO}/form.js`), /normalizeAttachmentList\(res\)/);
  assert.match(src(`${PO}/detail.js`), /normalizeAttachmentList\(attData\)/);
});

test('N-1: setelah gagal sebagian tombol Ajukan/Simpan tetap aktif dan memakai PO yang sama (tanpa PO ganda)', () => {
  const form = src(`${PO}/form.js`);
  assert.doesNotMatch(form, /disabled=\{saving \|\| !!postSave\}/);
  assert.match(form, /const existingId = postSave\?\.id \|\| id;/);
  assert.match(form, /savePo\(existingId, /);
  assert.match(form, /if \(!postSave\) \{\s*await revisePo\(/);
});

test('N-1: unggah ulang hanya item gagal; chip gagal bisa dihapus lalu lanjut', async () => {
  const u = await load();
  let items = u.addPickedFiles([], [file('a.pdf', 10), file('b.pdf', 10)]);
  const upd = (k, p) => { items = items.map((i) => (i.key === k ? { ...i, ...p } : i)); };
  const r1 = await u.runUploadQueue(u.uploadable(items), async (it) => { if (it.name === 'b.pdf') throw new Error('ditolak'); return { rows: { id: 1 } }; }, upd);
  assert.deepEqual(r1, { ok: 1, failed: 1 });
  // hapus chip gagal -> tak ada yang perlu diunggah, Ajukan bisa lanjut
  items = items.filter((i) => i.name !== 'b.pdf');
  assert.equal(u.uploadable(items).length, 0);
  // coba lagi item gagal berhasil
  let again = u.addPickedFiles([], [file('c.pdf', 10)]);
  assert.equal(u.uploadable(again).length, 1);
});
