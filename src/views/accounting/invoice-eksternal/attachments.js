"use client";

import { useRef, useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Tooltip, Typography
} from "@mui/material";
import { ArrowLeft2, ArrowRight2, DocumentText, DocumentUpload, Export, Eye, Trash } from "iconsax-react";

import { ATTACHMENT_LABELS, attachmentFileType, formatDateTime } from "./utils";

const KIND_COLORS = { INVOICE: "primary", FAKTUR_PAJAK: "success", TIMESHEET: "info", BAST: "secondary", LAINNYA: "default" };
const THUMB_H = 150;

/** Thumbnail: gambar asli (cover) atau halaman pertama PDF (viewer bawaan browser, tidak bisa diklik). */
function Thumb({ file }) {
  const type = attachmentFileType(file);
  const [failed, setFailed] = useState(false);
  if (type === "image" && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={file.url} alt={file.kategori} loading="lazy" onError={() => setFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  }
  if (type === "pdf") {
    return (
      <Box sx={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", bgcolor: "#f4f4f5" }}>
        <Stack alignItems="center" justifyContent="center" sx={{ position: "absolute", inset: 0, color: "error.main" }}>
          <DocumentText size={36} variant="Bulk" />
          <Typography variant="caption" fontWeight={700}>PDF</Typography>
        </Stack>
        <Box component="iframe" title={`pratinjau ${file.id}`} loading="lazy" tabIndex={-1}
          src={`${file.url}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
          sx={{ position: "absolute", top: 0, left: 0, width: "200%", height: "200%", border: 0, transform: "scale(0.5)", transformOrigin: "0 0", pointerEvents: "none", bgcolor: "transparent" }} />
      </Box>
    );
  }
  return (
    <Stack alignItems="center" justifyContent="center" sx={{ width: "100%", height: "100%", bgcolor: "action.hover", color: "text.secondary" }}>
      <DocumentText size={36} variant="Bulk" />
      <Typography variant="caption">{String(file.datatype || "file").toUpperCase()}</Typography>
    </Stack>
  );
}

function AttachmentCard({ file, onOpen, onRemove, removing }) {
  const theme = useTheme();
  return (
    <Box sx={{
      border: 1, borderColor: "divider", borderRadius: 1.5, overflow: "hidden", bgcolor: "background.paper", position: "relative",
      transition: "box-shadow .15s, border-color .15s",
      "&:hover": { borderColor: "primary.main", boxShadow: `0 4px 14px ${alpha(theme.palette.primary.main, 0.15)}` },
      "&:hover .att-overlay": { opacity: 1 },
    }}>
      <Box sx={{ height: THUMB_H, position: "relative", cursor: "zoom-in" }} onClick={onOpen}>
        <Thumb file={file} />
        <Stack className="att-overlay" direction="row" spacing={1} alignItems="center" justifyContent="center"
          sx={{ position: "absolute", inset: 0, bgcolor: alpha("#000", 0.45), opacity: 0, transition: "opacity .15s" }}>
          <Chip icon={<Eye size={14} color="#fff" />} label="Lihat" size="small" sx={{ color: "#fff", bgcolor: alpha("#000", 0.35), cursor: "pointer" }} />
        </Stack>
      </Box>
      <Box sx={{ p: 1, borderTop: 1, borderColor: "divider" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
          <Chip size="small" color={KIND_COLORS[file.kategori] || "default"} label={ATTACHMENT_LABELS[file.kategori] || file.kategori || "Lampiran"} sx={{ height: 20, fontSize: "0.7rem" }} />
          <Stack direction="row">
            <Tooltip title="Buka di tab baru"><IconButton size="small" component="a" href={file.url} target="_blank" rel="noreferrer"><Export size={15} /></IconButton></Tooltip>
            {file.can_remove ? (
              <Tooltip title="Hapus lampiran"><span>
                <IconButton size="small" color="error" disabled={removing} onClick={onRemove}>{removing ? <CircularProgress size={14} /> : <Trash size={15} />}</IconButton>
              </span></Tooltip>
            ) : null}
          </Stack>
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" noWrap title={file.url?.split("/").pop()}>
          {String(attachmentFileType(file) === "pdf" ? "PDF" : file.datatype || "").toUpperCase()} · {formatDateTime(file.created_at)}
        </Typography>
      </Box>
    </Box>
  );
}

/** Kotak kosong untuk lampiran yang belum ada; bisa langsung unggah bila kategori itu diizinkan. */
function MissingSlot({ kind, deferred, canUpload, onUpload, busy }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{
      border: 2, borderStyle: "dashed", borderColor: deferred ? "warning.light" : "error.light", borderRadius: 1.5, minHeight: THUMB_H + 52, p: 1.5, textAlign: "center",
      bgcolor: (t) => alpha(deferred ? t.palette.warning.main : t.palette.error.main, 0.04),
    }}>
      <DocumentUpload size={26} variant="Bulk" />
      <Typography variant="body2" fontWeight={600}>{ATTACHMENT_LABELS[kind] || kind}</Typography>
      <Typography variant="caption" color="text.secondary">{deferred ? "Belum ada — boleh menyusul" : "Wajib sebelum diajukan"}</Typography>
      {canUpload ? <Button size="small" variant="outlined" disabled={busy} onClick={() => onUpload(kind)}>Unggah</Button> : null}
    </Stack>
  );
}

/**
 * Lampiran Invoice Masukan: grid thumbnail + pratinjau besar. Kategori unggah mengikuti `uploadKinds` dari server
 * (setelah diajukan/disetujui hanya faktur pajak yang boleh menyusul).
 */
export default function AttachmentGallery({ files = [], missing = [], deferred = [], uploadKinds = [], onUpload, onRemove, busy }) {
  const fileRef = useRef(null);
  const pendingKind = useRef(null);
  const [preview, setPreview] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const pick = (kind) => {
    pendingKind.current = kind;
    fileRef.current?.click();
  };
  const remove = async (file) => {
    setRemovingId(file.id);
    try { await onRemove(file.id); } finally { setRemovingId(null); }
  };
  const current = preview == null ? null : files[preview];
  const currentType = current ? attachmentFileType(current) : null;

  return (
    <>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))" }}>
        {files.map((f, i) => (
          <AttachmentCard key={f.id} file={f} onOpen={() => setPreview(i)} onRemove={() => remove(f)} removing={removingId === f.id} />
        ))}
        {missing.map((k) => <MissingSlot key={k} kind={k} canUpload={uploadKinds.includes(k)} onUpload={pick} busy={busy} />)}
        {deferred.map((k) => <MissingSlot key={k} kind={k} deferred canUpload={uploadKinds.includes(k)} onUpload={pick} busy={busy} />)}
      </Box>
      {!files.length && !missing.length && !deferred.length ? <Typography variant="body2" color="text.secondary">Belum ada lampiran.</Typography> : null}

      {uploadKinds.length ? (
        <Stack direction="row" spacing={1} mt={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="caption" color="text.secondary">Unggah (PDF/JPG/PNG):</Typography>
          {uploadKinds.map((k) => (
            <Button key={k} size="small" variant="text" startIcon={busy && pendingKind.current === k ? <CircularProgress size={14} /> : <DocumentUpload size={16} />} disabled={busy} onClick={() => pick(k)}>
              {ATTACHMENT_LABELS[k] || k}
            </Button>
          ))}
        </Stack>
      ) : null}
      <input ref={fileRef} hidden type="file" multiple accept=".pdf,.jpg,.jpeg,.png"
        onChange={async (e) => {
          const list = e.target.files;
          if (list?.length && pendingKind.current) await onUpload(pendingKind.current, list);
          if (fileRef.current) fileRef.current.value = "";
        }} />

      <Dialog open={Boolean(current)} onClose={() => setPreview(null)} maxWidth="lg" fullWidth>
        {current ? (
          <>
            <DialogTitle sx={{ pr: 2 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip size="small" color={KIND_COLORS[current.kategori] || "default"} label={ATTACHMENT_LABELS[current.kategori] || current.kategori} />
                  <Typography variant="body2" color="text.secondary">{preview + 1} / {files.length} · {formatDateTime(current.created_at)}</Typography>
                </Stack>
                <Stack direction="row">
                  <IconButton disabled={preview === 0} onClick={() => setPreview((p) => p - 1)}><ArrowLeft2 size={18} /></IconButton>
                  <IconButton disabled={preview >= files.length - 1} onClick={() => setPreview((p) => p + 1)}><ArrowRight2 size={18} /></IconButton>
                </Stack>
              </Stack>
            </DialogTitle>
            <DialogContent dividers sx={{ p: 0, bgcolor: "#f4f4f5", height: "75vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {currentType === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.url} alt={current.kategori} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              ) : currentType === "pdf" ? (
                <Box component="iframe" title="pratinjau lampiran" src={current.url} sx={{ width: "100%", height: "100%", border: 0 }} />
              ) : (
                <Typography variant="body2">Pratinjau tidak tersedia — buka di tab baru.</Typography>
              )}
            </DialogContent>
            <DialogActions>
              <Button component="a" href={current.url} target="_blank" rel="noreferrer" startIcon={<Export size={16} />}>Buka di tab baru</Button>
              <Button onClick={() => setPreview(null)}>Tutup</Button>
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </>
  );
}
