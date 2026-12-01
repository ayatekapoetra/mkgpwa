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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { recordPayment, saveBupot, saveEfaktur, uploadAttachments } from "api/ar-invoices";

import { ErrorList, FilePicker, UploadProgress } from "./components";
import NumberField from "./NumberField";
import { money, today } from "./utils";

function DialogShell({ open, title, subtitle, saving, onClose, onSubmit, submitLabel = "Simpan", disabled, children }) {
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {title}
        {subtitle ? (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        ) : null}
      </DialogTitle>
      <DialogContent dividers>{children}</DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button color="secondary" onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={saving || disabled} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function useUpload(open) {
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (open) {
      setError(null);
      setProgress(null);
    }
  }, [open]);
  const run = async (fn) => {
    setSaving(true);
    setError(null);
    setProgress(0);
    try {
      return await fn((event) => {
        if (event?.total) setProgress(Math.round((event.loaded / event.total) * 100));
      });
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };
  return { saving, progress, error, run };
}

/** Tahap Faktur Pajak: nomor 17 digit, tanggal, masa SPT, file faktur. */
export function EfakturDialog({ open, header, onClose, onSaved }) {
  const [form, setForm] = useState({ efaktur_no: "", efaktur_date: "", spt_period: "" });
  const [files, setFiles] = useState([]);
  const { saving, progress, error, run } = useUpload(open);
  const isUpdate = Boolean(header?.efaktur_no);

  useEffect(() => {
    if (!open || !header) return;
    setForm({
      efaktur_no: header.efaktur_no || (header.efaktur_transaction_code || ""),
      efaktur_date: header.efaktur_date || header.invoice_date || today(),
      spt_period: header.spt_period || "",
    });
    setFiles([]);
  }, [open, header]);

  const numberChanged = isUpdate && form.efaktur_no !== header.efaktur_no;
  const needFile = !isUpdate || numberChanged;
  const dateDiff = form.efaktur_date && header?.invoice_date && form.efaktur_date !== header.invoice_date;

  const submit = () =>
    run((onProgress) => saveEfaktur(header.id, form, files[0], onProgress))
      .then((data) => onSaved(data, "Faktur pajak disimpan"))
      .catch(() => {});

  return (
    <DialogShell
      open={open}
      title={isUpdate ? "Perbarui Faktur Pajak" : "Unggah Faktur Pajak"}
      subtitle={`${header?.invoice_no || ""} · PPN ${money(header?.ppn)}`}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
      disabled={form.efaktur_no.length !== 17 || !form.efaktur_date || (needFile && !files.length)}
    >
      <Stack spacing={2}>
        <Alert severity="info">
          Terbitkan faktur di Coretax, lalu unggah PDF-nya di sini. Kode transaksi untuk invoice ini: <b>{header?.efaktur_transaction_code || "—"}</b>.
        </Alert>
        <TextField
          fullWidth
          required
          label="Nomor Faktur Pajak (17 digit)"
          value={form.efaktur_no}
          onChange={(e) => setForm((p) => ({ ...p, efaktur_no: e.target.value.replace(/\D/g, "").slice(0, 17) }))}
          helperText={`${form.efaktur_no.length}/17${numberChanged ? " · nomor berubah → dicatat sebagai faktur pengganti" : ""}`}
          inputProps={{ inputMode: "numeric" }}
        />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              type="date"
              label="Tanggal Faktur"
              InputLabelProps={{ shrink: true }}
              value={form.efaktur_date}
              onChange={(e) => setForm((p) => ({ ...p, efaktur_date: e.target.value }))}
              helperText={dateDiff ? "Berbeda dengan tanggal invoice" : " "}
              color={dateDiff ? "warning" : undefined}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Masa SPT (YYYY-MM)"
              placeholder={(form.efaktur_date || "").slice(0, 7)}
              value={form.spt_period}
              onChange={(e) => setForm((p) => ({ ...p, spt_period: e.target.value.replace(/[^\d-]/g, "").slice(0, 7) }))}
              helperText="Kosong = bulan tanggal faktur"
            />
          </Grid>
        </Grid>
        <FilePicker
          label={isUpdate ? "Ganti file faktur" : "Pilih file faktur"}
          files={files}
          onChange={setFiles}
          required={needFile}
          disabled={saving}
          helper={needFile ? "Wajib · PDF/gambar maks. 10 MB" : "Opsional — kosongkan bila file tidak berubah"}
        />
        <UploadProgress value={progress} />
        <ErrorList error={error} />
      </Stack>
    </DialogShell>
  );
}

/** Tahap Bukti Potong: nomor, tanggal, nominal PPh, file bupot. */
export function BupotDialog({ open, header, onClose, onSaved }) {
  const [form, setForm] = useState({ bupot_no: "", bupot_date: "", bupot_amount: "" });
  const [files, setFiles] = useState([]);
  const { saving, progress, error, run } = useUpload(open);
  const isUpdate = Boolean(header?.bupot_no);

  useEffect(() => {
    if (!open || !header) return;
    setForm({
      bupot_no: header.bupot_no || "",
      bupot_date: header.bupot_date || today(),
      bupot_amount: header.bupot_amount !== null && header.bupot_amount !== undefined ? String(header.bupot_amount) : String(header.pph_total || ""),
    });
    setFiles([]);
  }, [open, header]);

  const diff = Math.abs(Number(form.bupot_amount || 0) - Number(header?.pph_total || 0));
  const submit = () =>
    run((onProgress) => saveBupot(header.id, form, files[0], onProgress))
      .then((data) => onSaved(data, "Bukti potong disimpan"))
      .catch(() => {});

  return (
    <DialogShell
      open={open}
      title={isUpdate ? "Perbarui Bukti Potong" : "Unggah Bukti Potong"}
      subtitle={`${header?.invoice_no || ""} · PPh invoice ${money(header?.pph_total)}`}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
      disabled={form.bupot_no.length < 9 || !form.bupot_date || !(Number(form.bupot_amount) > 0) || (!isUpdate && !files.length)}
    >
      <Stack spacing={2}>
        <TextField
          fullWidth
          required
          label="Nomor Bukti Potong"
          value={form.bupot_no}
          onChange={(e) => setForm((p) => ({ ...p, bupot_no: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 40) }))}
          helperText="Minimal 9 karakter huruf kapital/angka"
        />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth required type="date" label="Tanggal Bukti Potong" InputLabelProps={{ shrink: true }} value={form.bupot_date} onChange={(e) => setForm((p) => ({ ...p, bupot_date: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <NumberField
              fullWidth
              required
              label="Nominal PPh di Bukti Potong"
              value={form.bupot_amount}
              onChange={(v) => setForm((p) => ({ ...p, bupot_amount: v }))}
              helperText={diff > 1000 ? `Selisih ${money(diff)} → status Selisih (tidak bisa Selesai)` : "Sesuai PPh invoice"}
              color={diff > 1000 ? "warning" : undefined}
            />
          </Grid>
        </Grid>
        <FilePicker
          label={isUpdate ? "Ganti file bukti potong" : "Pilih file bukti potong"}
          files={files}
          onChange={setFiles}
          required={!isUpdate}
          disabled={saving}
          helper={isUpdate ? "Opsional — kosongkan bila file tidak berubah" : "Wajib · PDF/gambar maks. 10 MB"}
        />
        <UploadProgress value={progress} />
        <ErrorList error={error} />
      </Stack>
    </DialogShell>
  );
}

/** Tahap Pembayaran: tanggal, rekening, nominal diterima, PPh dipotong, biaya bank, bukti. */
export function PaymentDialog({ open, header, banks = [], onClose, onSaved }) {
  const [form, setForm] = useState({ paid_date: today(), bank_id: "", amount_received: "", pph_withheld: "", fee_amount: "", reference: "", notes: "" });
  const [files, setFiles] = useState([]);
  const { saving, progress, error, run } = useUpload(open);
  const entityBanks = useMemo(() => banks.filter((b) => String(b.bisnis_id) === String(header?.bisnis_id)), [banks, header]);

  useEffect(() => {
    if (!open || !header) return;
    const pphLeft = Math.max(0, Number(header.pph_total || 0) - Number(header.pph_withheld_amount || 0));
    const pph = header.pph_withheld_by_customer ? Math.min(pphLeft, Number(header.outstanding || 0)) : 0;
    setForm({
      paid_date: today(),
      bank_id: entityBanks.length === 1 ? entityBanks[0].id : "",
      amount_received: String(Math.max(0, Number(header.outstanding || 0) - pph)),
      pph_withheld: pph ? String(pph) : "",
      fee_amount: "",
      reference: "",
      notes: "",
    });
    setFiles([]);
  }, [open, header, entityBanks]);

  const settled = Number(form.amount_received || 0) + Number(form.pph_withheld || 0) + Number(form.fee_amount || 0);
  const remaining = Number(header?.outstanding || 0) - settled;
  const submit = () =>
    run((onProgress) => recordPayment(header.id, form, files, onProgress))
      .then((data) => onSaved(data, "Pembayaran dicatat"))
      .catch(() => {});

  return (
    <DialogShell
      open={open}
      title="Catat Pembayaran Diterima"
      subtitle={`${header?.invoice_no || ""} · Sisa tagihan ${money(header?.outstanding)}`}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
      disabled={!form.paid_date || !form.bank_id || !(Number(form.amount_received) > 0) || remaining < -0.004}
    >
      <Stack spacing={2}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              type="date"
              label="Tanggal Diterima"
              InputLabelProps={{ shrink: true }}
              value={form.paid_date}
              inputProps={{ min: header?.invoice_date }}
              onChange={(e) => setForm((p) => ({ ...p, paid_date: e.target.value }))}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth required label="Rekening Penerima" value={form.bank_id} onChange={(e) => setForm((p) => ({ ...p, bank_id: e.target.value }))}>
              {entityBanks.length ? (
                entityBanks.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    {b.name} · {b.rekening}
                  </MenuItem>
                ))
              ) : (
                <MenuItem value="" disabled>
                  Belum ada rekening untuk entitas ini
                </MenuItem>
              )}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <NumberField fullWidth required label="Nominal Diterima" value={form.amount_received} onChange={(v) => setForm((p) => ({ ...p, amount_received: v }))} />
          </Grid>
          <Grid item xs={6} sm={4}>
            <NumberField fullWidth label="PPh Dipotong" value={form.pph_withheld} onChange={(v) => setForm((p) => ({ ...p, pph_withheld: v }))} />
          </Grid>
          <Grid item xs={6} sm={4}>
            <NumberField fullWidth label="Biaya Bank" value={form.fee_amount} onChange={(v) => setForm((p) => ({ ...p, fee_amount: v }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Referensi (no. mutasi / transfer)" value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value.slice(0, 120) }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Catatan" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value.slice(0, 500) }))} />
          </Grid>
        </Grid>
        <Alert severity={remaining < -0.004 ? "error" : remaining > 0.004 ? "info" : "success"}>
          Diakui: {money(settled)} · {remaining < -0.004 ? `melebihi sisa tagihan ${money(-remaining)}` : remaining > 0.004 ? `sisa setelah pembayaran ${money(remaining)} (Dibayar Sebagian)` : "tagihan lunas"}
        </Alert>
        <FilePicker label="Bukti penerimaan (opsional)" multiple files={files} onChange={setFiles} disabled={saving} />
        <UploadProgress value={progress} />
        <ErrorList error={error} />
      </Stack>
    </DialogShell>
  );
}

/** Lampiran pendukung per jenis dokumen (sesuai status invoice). */
export function AttachmentDialog({ open, header, docTypes = [], onClose, onSaved }) {
  const allowed = useMemo(() => docTypes.filter((d) => !d.dedicated && d.statuses.includes(header?.status)), [docTypes, header]);
  const [docType, setDocType] = useState("");
  const [files, setFiles] = useState([]);
  const { saving, progress, error, run } = useUpload(open);

  useEffect(() => {
    if (open) {
      setDocType(allowed[0]?.code || "");
      setFiles([]);
    }
  }, [open, allowed]);

  const submit = () =>
    run((onProgress) => uploadAttachments(header.id, docType, files, onProgress))
      .then((data) => onSaved(data, "Lampiran diunggah"))
      .catch(() => {});

  return (
    <DialogShell open={open} title="Unggah Lampiran" subtitle={header?.display_no} saving={saving} onClose={onClose} onSubmit={submit} disabled={!docType || !files.length}>
      <Stack spacing={2}>
        <TextField select fullWidth label="Jenis Dokumen" value={docType} onChange={(e) => setDocType(e.target.value)}>
          {allowed.map((d) => (
            <MenuItem key={d.code} value={d.code}>
              {d.label}
            </MenuItem>
          ))}
        </TextField>
        {["THIRD_PARTY_INVOICE", "PROOF_OF_PAYMENT"].includes(docType) ? (
          <Alert severity="info">Bila invoice pihak ketiga dan bukti bayar sama-sama ada, PPh baris reimburse menjadi 0%.</Alert>
        ) : null}
        <FilePicker multiple office files={files} onChange={setFiles} disabled={saving} required />
        <UploadProgress value={progress} />
        <ErrorList error={error} />
      </Stack>
    </DialogShell>
  );
}
