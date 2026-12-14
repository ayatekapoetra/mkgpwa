"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TextField,
} from "@mui/material";

import { openNotification } from "api/notification";
import { correctionErrorMessage, requestInvoiceCorrection } from "api/faktur-pembelian";

/** Field header yang hanya boleh diubah lewat koreksi (perlu persetujuan, pembuat ≠ penyetuju). */
export const CORRECTION_FIELDS = [
  { key: "kode", label: "No. Invoice Vendor", helper: "Nomor faktur dari pemasok" },
  { key: "date_faktur", label: "Tanggal Faktur", type: "date" },
  { key: "penerima", label: "Penerima / Atas Nama" },
  { key: "norekening", label: "No. Rekening" },
  { key: "bank", label: "Bank" },
];

export const CORRECTION_FIELD_LABEL = Object.fromEntries(
  CORRECTION_FIELDS.map((field) => [field.key, field.label]),
);

const originalValues = (faktur) => ({
  kode: faktur?.kode ?? "",
  date_faktur: faktur?.date_faktur ? String(faktur.date_faktur).slice(0, 10) : "",
  penerima: faktur?.penerima ?? "",
  norekening: faktur?.norekening ?? "",
  bank: faktur?.bank ?? "",
});

/**
 * Form pengajuan koreksi faktur pembelian.
 *
 * - Hanya No. invoice vendor, tanggal faktur, penerima, rekening, dan bank.
 * - Catatan & jatuh tempo diedit langsung (tombol "Edit Jatuh Tempo / Catatan").
 * - Nominal (qty/harga/PPN) tidak dapat dikoreksi: rollback faktur lalu buat ulang.
 * - Alasan wajib; berlaku setelah disetujui user lain di Antrian Koreksi Faktur.
 */
export default function CorrectionFormDialog({ open, onClose, faktur, onSuccess }) {
  const [form, setForm] = useState(originalValues(faktur));
  const [alasan, setAlasan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(originalValues(faktur));
    setAlasan("");
    setError("");
  }, [open, faktur]);

  const patch = useMemo(() => {
    const original = originalValues(faktur);
    return Object.keys(form).reduce((acc, key) => {
      if (String(form[key] || "").trim() !== String(original[key] || "").trim()) {
        acc[key] = String(form[key] || "").trim() || null;
      }
      return acc;
    }, {});
  }, [form, faktur]);

  const hasChanges = Object.keys(patch).length > 0;
  const canSubmit = hasChanges && alasan.trim().length > 0 && !submitting;

  const submit = async () => {
    if (!canSubmit) return;
    setError("");
    try {
      setSubmitting(true);
      await requestInvoiceCorrection(faktur.id, { tipe_koreksi: "NARASI_REKENING", alasan: alasan.trim(), ...patch });
      openNotification({
        open: true,
        title: "Berhasil",
        message: "Pengajuan koreksi dikirim. Perubahan berlaku setelah disetujui di Antrian Koreksi Faktur.",
        alert: { color: "success" },
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(correctionErrorMessage(err, "Gagal mengajukan koreksi"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!faktur) return null;

  return (
    <Dialog open={open} onClose={() => !submitting && onClose?.()} fullWidth maxWidth="sm">
      <DialogTitle>Ajukan Koreksi Faktur {faktur.kdfb || ""}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Alert severity="info">
            Koreksi dipakai untuk data dokumen pajak / pembayaran. Perubahan baru berlaku setelah
            <strong> disetujui user lain</strong> di menu Antrian Koreksi Faktur.
          </Alert>
          <Alert severity="warning">
            Nilai, qty, harga, PPN, dan item <strong>tidak dapat dikoreksi</strong>. Bila nominal salah,
            lakukan <strong>Rollback</strong> faktur lalu buat ulang dengan nilai yang benar.
            Catatan & jatuh tempo diubah langsung lewat tombol <strong>Edit Jatuh Tempo / Catatan</strong>.
          </Alert>
          {error && <Alert severity="error" sx={{ whiteSpace: "pre-line" }}>{error}</Alert>}
          <Grid container spacing={2}>
            {CORRECTION_FIELDS.map((field) => (
              <Grid item xs={12} sm={6} key={field.key}>
                <TextField
                  fullWidth
                  size="small"
                  type={field.type || "text"}
                  label={field.label}
                  helperText={field.helper}
                  value={form[field.key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  InputLabelProps={field.type === "date" ? { shrink: true } : undefined}
                  inputProps={{ maxLength: 255 }}
                  disabled={submitting}
                />
              </Grid>
            ))}
          </Grid>
          <TextField
            fullWidth
            required
            multiline
            minRows={3}
            label="Alasan koreksi"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            inputProps={{ maxLength: 2000 }}
            disabled={submitting}
          />
          {!hasChanges && (
            <Alert severity="info" variant="outlined">
              Ubah minimal satu field untuk mengajukan koreksi.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Batal
        </Button>
        <Button
          variant="contained"
          color="warning"
          onClick={submit}
          disabled={!canSubmit}
          startIcon={submitting ? <CircularProgress size={16} /> : null}
        >
          {submitting ? "Mengirim…" : "Ajukan Koreksi"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
