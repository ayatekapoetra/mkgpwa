"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, Stack, TextField, Typography } from "@mui/material";
import { DocumentUpload, Edit, Send2, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deletePettyCashDraft, pettyCashAction, removePettyCashAttachment, uploadPettyCashAttachments, usePettyCashDetail } from "api/petty-cash";
import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import { OUTBOX_LABELS, STATUS_META, formatDate, formatDateTime, money } from "./utils";

function Info({ label, value }) {
  return (
    <Stack spacing={0.25}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600}>{value || "—"}</Typography>
    </Stack>
  );
}

/** PRD-KEU-ENT-001 §18 — detail Petty Cash Expenses: lampiran nota, Ajukan, Hapus draf, Batalkan. */
export default function PettyCashDetail() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { doc, loading, error, refresh } = usePettyCashDetail(id);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const fileRef = useRef(null);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const res = await fn();
      (res?.warnings || []).forEach((w) => openNotification({ open: true, title: "Perhatian", message: w.message, alert: { color: "warning" } }));
      if (success) openNotification({ open: true, title: "Berhasil", message: success, alert: { color: "success" } });
      await refresh();
      return true;
    } catch (err) {
      const detail = err.errors?.length ? err.errors.map((e) => e.message).join("; ") : err.message;
      openNotification({ open: true, title: "Gagal", message: detail, alert: { color: "error" } });
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (error || !doc) return <Alert severity="error">{error?.message || "Dokumen tidak ditemukan"}</Alert>;
  const a = doc.actions || {};

  return (
    <>
      <Breadcrumbs custom heading={doc.kode} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Petty Cash Expenses", to: "/petty-cash-expenses" }, { title: doc.kode }]} />
      <MainCard
        title={<BtnBack href="/petty-cash-expenses" />}
        secondary={
          <Stack direction="row" spacing={1}>
            {a.can_update ? <Button variant="outlined" startIcon={<Edit />} component={Link} href={`/petty-cash-expenses/${doc.id}/edit`}>Ubah</Button> : null}
            {a.can_delete ? (
              <Button color="error" variant="outlined" startIcon={<Trash />} disabled={busy}
                onClick={async () => { if (await run(() => deletePettyCashDraft(doc.id), "Draf dihapus")) router.push("/petty-cash-expenses"); }}>Hapus Draf</Button>
            ) : null}
            {a.can_submit ? (
              <Button variant="contained" startIcon={<Send2 />} disabled={busy || !doc.files?.length} data-testid="pcx-submit"
                onClick={() => run(() => pettyCashAction(doc.id, "submit", { expected_revision: doc.revision }), "Diajukan — jurnal dikirim ke akuntansi")}>Ajukan</Button>
            ) : null}
            {a.can_cancel ? <Button color="error" variant="contained" disabled={busy} onClick={() => setCancelOpen(true)}>Batalkan</Button> : null}
          </Stack>
        }
      >
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h4">{doc.kode}</Typography>
            <Chip color={STATUS_META[doc.status]?.color || "default"} label={doc.status_label} data-testid="pcx-status" />
          </Stack>
          {(doc.warnings || []).map((w) => <Alert key={w.code} severity="warning">{w.message}</Alert>)}
          {a.can_submit && !doc.files?.length ? <Alert severity="info">Lampirkan foto nota terlebih dahulu sebelum mengajukan.</Alert> : null}
          {doc.status === "DIBATALKAN" && doc.cancel_reason ? <Alert severity="error">Dibatalkan: {doc.cancel_reason}</Alert> : null}

          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Info label="Tanggal" value={formatDate(doc.trx_date)} /></Grid>
            <Grid item xs={6} md={3}><Info label="Bisnis unit" value={`${doc.bisnis?.kode || ""} ${doc.bisnis?.nama || ""}`} /></Grid>
            <Grid item xs={6} md={3}><Info label="Divisi" value={pdDivisionLabel(doc.division_code)} /></Grid>
            <Grid item xs={6} md={3}><Info label="Cabang" value={doc.cabang?.nama} /></Grid>
            <Grid item xs={6} md={3}><Info label="Kas kecil" value={doc.kas?.name} /></Grid>
            <Grid item xs={6} md={3}><Info label="Saldo kas (mkgkeu)" value={doc.saldo ? `Rp ${money(doc.saldo.projected)}` : "Tidak tersedia"} /></Grid>
            <Grid item xs={6} md={3}><Info label="Penerima" value={doc.penerima} /></Grid>
            <Grid item xs={12} md={3}><Info label="Uraian" value={doc.uraian} /></Grid>
          </Grid>

          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& td, & th": { p: 1, borderBottom: "1px solid", borderColor: "divider" }, "& th": { textAlign: "left", bgcolor: "action.hover" } }}>
            <thead><tr><th>#</th><th>Akun beban</th><th>Keterangan</th><th style={{ textAlign: "right" }}>Qty</th><th>Satuan</th><th style={{ textAlign: "right" }}>Harga</th><th style={{ textAlign: "right" }}>Subtotal</th></tr></thead>
            <tbody>
              {doc.lines.map((l) => (
                <tr key={l.line_no}>
                  <td>{l.line_no}</td>
                  <td>{l.coa_alias || l.coa_kode} — {l.coa_name}</td>
                  <td>{l.uraian || "—"}</td>
                  <td style={{ textAlign: "right" }}>{new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(Number(l.qty) || 0)}</td>
                  <td>{l.satuan_label || l.satuan || "—"}</td>
                  <td style={{ textAlign: "right" }}>{money(Number(l.harga) > 0 ? l.harga : l.amount)}</td>
                  <td style={{ textAlign: "right" }}>{money(l.amount)}</td>
                </tr>
              ))}
              <tr><td colSpan={6} style={{ textAlign: "right", fontWeight: 700 }}>Total</td><td style={{ textAlign: "right", fontWeight: 700 }} data-testid="pcx-detail-total">Rp {money(doc.total)}</td></tr>
            </tbody>
          </Box>

          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle1">Foto nota</Typography>
              {a.can_update ? (
                <>
                  <input ref={fileRef} type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ""; if (files.length) run(() => uploadPettyCashAttachments(doc.id, files), "Lampiran diunggah"); }} />
                  <Button size="small" startIcon={<DocumentUpload />} disabled={busy} onClick={() => fileRef.current?.click()}>Unggah nota</Button>
                </>
              ) : null}
            </Stack>
            {!doc.files?.length ? <Typography variant="body2" color="text.secondary">Belum ada lampiran.</Typography> : null}
            {(doc.files || []).map((f) => (
              <Stack key={f.id} direction="row" spacing={1} alignItems="center">
                <a href={f.url} target="_blank" rel="noreferrer">{String(f.url || "").split("/").pop()}</a>
                {a.can_update ? <IconButton size="small" color="error" disabled={busy} onClick={() => run(() => removePettyCashAttachment(doc.id, f.id), "Lampiran dihapus")}><Trash size={16} /></IconButton> : null}
              </Stack>
            ))}
          </Stack>

          {doc.accounting?.length ? (
            <Stack spacing={0.5}>
              <Typography variant="subtitle1">Status di akuntansi</Typography>
              {doc.accounting.map((o) => (
                <Typography key={o.event_type} variant="body2">
                  {o.event_type === "PETTY_CASH_EXPENSE_CANCELLED" ? "Pembatalan" : "Pengajuan"}: {OUTBOX_LABELS[o.status] || o.status}
                  {o.last_error ? <Typography component="span" variant="caption" color="error.main"> — {o.last_error}</Typography> : null}
                </Typography>
              ))}
            </Stack>
          ) : null}

          <Stack spacing={0.5}>
            <Typography variant="subtitle1">Riwayat</Typography>
            {(doc.histories || []).map((h) => (
              <Typography key={h.id} variant="caption" color="text.secondary">{formatDateTime(h.created_at)} · {h.action} · {h.actor_name || "—"}{h.reason ? ` · ${h.reason}` : ""}</Typography>
            ))}
          </Stack>
        </Stack>
      </MainCard>

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Batalkan {doc.kode}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={2}>Saldo kas kecil dikembalikan dan jurnal di akuntansi ditolak (bila belum di-post) atau dibalik (bila sudah di-post).</Typography>
          <TextField fullWidth multiline minRows={2} label="Alasan pembatalan *" value={reason} onChange={(e) => setReason(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelOpen(false)}>Tutup</Button>
          <Button color="error" variant="contained" disabled={busy || reason.trim().length < 5}
            onClick={async () => { if (await run(() => pettyCashAction(doc.id, "cancel", { reason: reason.trim() }), "Dibatalkan")) setCancelOpen(false); }}>Batalkan</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
