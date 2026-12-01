"use client";

import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { DocumentUpload, Eye, Trash } from "iconsax-react";

import { ACCEPT_ATTACHMENT_FILES, ACCEPT_FILES, BUPOT_META, checkFiles, cleanMessage, EFAKTUR_META, fileSize, formatDateTime, STATUS_META } from "./utils";

export function StatusChip({ status, size = "small" }) {
  const meta = STATUS_META[status] || { label: status || "—", color: "default" };
  return <Chip size={size} color={meta.color} label={meta.label} variant={status === "CLOSED" ? "outlined" : "filled"} />;
}

export function TaxChips({ row }) {
  if (!row || !["APPROVED", "PARTIALLY_PAID", "PAID", "CLOSED", "CANCELLED"].includes(row.status)) return null;
  const chips = [];
  if (Number(row.ppn) > 0) {
    const meta = EFAKTUR_META[row.efaktur_status] || EFAKTUR_META.NOT_ISSUED;
    chips.push(<Chip key="ef" size="small" variant="outlined" color={meta.color} label={meta.label} />);
  }
  if (Number(row.pph_total) > 0) {
    const meta = BUPOT_META[row.bupot_status] || BUPOT_META.PENDING;
    chips.push(<Chip key="bp" size="small" variant="outlined" color={meta.color} label={meta.label} />);
  }
  return chips.length ? <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>{chips}</Stack> : null;
}

/** Kartu bagian dengan header ikon — gaya sama dengan form Pengajuan Dana. */
export function SectionCard({ title, subtitle, icon, action, children, sx }) {
  const theme = useTheme();
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden", borderColor: alpha(theme.palette.divider, 0.9), ...sx }}>
      <Box
        sx={{
          px: 2.5,
          py: 1.75,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          flexWrap: "wrap",
          bgcolor: alpha(theme.palette.primary.main, 0.04),
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          {icon ? (
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                display: "grid",
                placeItems: "center",
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: "primary.main",
                flexShrink: 0,
              }}
            >
              {icon}
            </Box>
          ) : null}
          <Box>
            <Typography variant="h6">{title}</Typography>
            {subtitle ? (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Stack>
        {action}
      </Box>
      <Box sx={{ p: { xs: 2, md: 2.5 } }}>{children}</Box>
    </Paper>
  );
}

export const Field = ({ label, value, emphasize = false }) => (
  <Stack spacing={0.25}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant={emphasize ? "subtitle1" : "body2"} fontWeight={emphasize ? 800 : 600} sx={{ wordBreak: "break-word" }}>
      {value === null || value === undefined || value === "" ? "—" : value}
    </Typography>
  </Stack>
);

/** Dialog alasan (tolak / batal / void). */
export function ReasonDialog({ open, title, description, confirmLabel = "Simpan", color = "error", onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  const submit = async () => {
    if (reason.trim().length < 5) {
      setError("Alasan minimal 5 karakter");
      return;
    }
    setSaving(true);
    try {
      await onSubmit(reason.trim());
    } catch (err) {
      setError(err?.message || "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} pt={1}>
          {description ? <Typography variant="body2" color="text.secondary">{description}</Typography> : null}
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Alasan"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={Boolean(error)}
            helperText={error || "Alasan tercatat di riwayat invoice"}
            inputProps={{ maxLength: 500 }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="secondary" onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" color={color} onClick={submit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Dialog konfirmasi sederhana dengan pesan & daftar peringatan. */
export function ConfirmActionDialog({ open, title, message, warnings = [], confirmLabel = "Lanjutkan", color = "primary", onClose, onConfirm }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  const confirm = async () => {
    setSaving(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} pt={1}>
          <Typography variant="body2">{message}</Typography>
          {warnings.length ? (
            <Alert severity="warning">
              <Typography variant="subtitle2" mb={0.5}>Peringatan</Typography>
              {warnings.map((w, i) => (
                <Typography key={`${w.code}-${i}`} variant="body2">• {cleanMessage(w.message)}</Typography>
              ))}
            </Alert>
          ) : null}
          {error ? <ErrorList error={error} /> : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="secondary" onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" color={color} onClick={confirm} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Menampilkan error API beserta daftar error validasi. */
export function ErrorList({ error }) {
  if (!error) return null;
  const errors = Array.isArray(error.errors) ? error.errors : [];
  return (
    <Alert severity="error">
      <Typography variant="body2" fontWeight={600}>{error.message}</Typography>
      {errors.length > 1
        ? errors.map((e, i) => (
            <Typography key={`${e.code}-${i}`} variant="body2">• {e.message}</Typography>
          ))
        : null}
    </Alert>
  );
}

/** Pemilih file (PDF/gambar; `office` = + Word/Excel untuk Lampiran Pendukung) dengan validasi ukuran & format. */
export function FilePicker({ label = "Pilih file", multiple = false, files = [], onChange, helper, disabled, required, office = false }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const pick = (event) => {
    const list = Array.from(event.target.files || []);
    event.target.value = "";
    const problem = checkFiles(list, { office });
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    onChange(multiple ? [...files, ...list].slice(0, 10) : list.slice(0, 1));
  };
  return (
    <Stack spacing={1}>
      <input ref={inputRef} type="file" hidden accept={office ? ACCEPT_ATTACHMENT_FILES : ACCEPT_FILES} multiple={multiple} onChange={pick} />
      <Button
        variant="outlined"
        color={error ? "error" : "primary"}
        startIcon={<DocumentUpload size={18} />}
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        sx={{ alignSelf: "flex-start" }}
      >
        {label}
        {required ? " *" : ""}
      </Button>
      {files.map((file, index) => (
        <Stack key={`${file.name}-${index}`} direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {file.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">{fileSize(file.size)}</Typography>
          <IconButton size="small" color="error" aria-label={`Hapus ${file.name}`} onClick={() => onChange(files.filter((_, i) => i !== index))} disabled={disabled}>
            <Trash size={16} />
          </IconButton>
        </Stack>
      ))}
      <Typography variant="caption" color={error ? "error" : "text.secondary"}>
        {error || helper || (office ? "PDF, gambar (JPEG/PNG/WebP), Word, atau Excel · maks. 10 MB per file · tanpa makro" : "PDF, JPEG, PNG, atau WebP · maks. 10 MB per file")}
      </Typography>
    </Stack>
  );
}

export function UploadProgress({ value }) {
  if (value === null || value === undefined) return null;
  return <LinearProgress variant={value > 0 ? "determinate" : "indeterminate"} value={value} sx={{ borderRadius: 1 }} />;
}

/** Daftar file lampiran (dengan tombol lihat & hapus opsional). */
export function AttachmentRow({ file, onRemove, removing }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ py: 1, borderBottom: "1px dashed", borderColor: "divider" }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600} sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {file.file_name || "Dokumen"}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {file.doc_label} · {fileSize(file.size_bytes)} · {formatDateTime(file.created_at)}
        </Typography>
      </Box>
      <Tooltip title={/\.(docx?|xlsx?)$/i.test(file.file_name || "") ? "Unduh dokumen" : "Lihat dokumen"}>
        <IconButton size="small" color="primary" component="a" href={file.url} target="_blank" rel="noopener noreferrer" aria-label={`Lihat ${file.file_name}`}>
          <Eye size={18} />
        </IconButton>
      </Tooltip>
      {onRemove ? (
        <Tooltip title="Hapus lampiran">
          <span>
            <IconButton size="small" color="error" onClick={() => onRemove(file)} disabled={removing} aria-label={`Hapus ${file.file_name}`}>
              <Trash size={18} />
            </IconButton>
          </span>
        </Tooltip>
      ) : null}
    </Stack>
  );
}
