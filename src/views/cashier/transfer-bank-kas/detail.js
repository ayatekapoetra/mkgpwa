"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, Stack, TextField, Typography } from "@mui/material";
import { DocumentText, DocumentUpload, Edit, Send2, TickCircle, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deleteTransferKasBankDraft, removeTransferKasBankAttachment, transferKasBankAction, uploadTransferKasBankAttachments, useTransferKasBankDetail } from "api/transfer-kasbank";
import { BASE, OUTBOX_EVENT_LABELS, OUTBOX_LABELS, STATUS_META, formatDate, formatDateTime, money, today } from "./utils";

function Info({ label, value, hint }) {
  return (
    <Stack spacing={0.25}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600}>{value || "—"}</Typography>
      {hint ? <Typography variant="caption" color="text.secondary">{hint}</Typography> : null}
    </Stack>
  );
}

const fileName = (f) => String(f?.url || "").split("?")[0].split("/").pop() || "Lampiran";
const isImage = (f) => /^(jpe?g|png|webp|gif)$/i.test(String(f?.datatype || "")) || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(String(f?.url || ""));
const coaText = (c) => (c ? `${c.alias || c.kode} — ${c.nama}` : null);

/** Thumbnail lampiran: gambar → pratinjau (klik untuk perbesar), PDF/lainnya → ikon yang membuka tab baru. */
function AttachmentThumb({ file, busy, onOpen, onRemove }) {
  const [broken, setBroken] = useState(false);
  const image = isImage(file) && !broken;
  const tileSx = { position: "relative", aspectRatio: "1 / 1", border: "1px solid", borderColor: "divider", borderRadius: 1, overflow: "hidden", bgcolor: "action.hover" };
  return (
    <Stack spacing={0.5}>
      <Box sx={tileSx}>
        {image ? (
          <Box component="button" type="button" onClick={onOpen} title="Perbesar" sx={{ p: 0, m: 0, border: 0, width: "100%", height: "100%", cursor: "zoom-in", bgcolor: "transparent" }}>
            <Box component="img" src={file.url} alt={fileName(file)} loading="lazy" onError={() => setBroken(true)} sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </Box>
        ) : (
          <Box component="a" href={file.url} target="_blank" rel="noreferrer" title="Buka lampiran"
            sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.5, color: "text.secondary", textDecoration: "none" }}>
            <DocumentText size={36} />
            <Typography variant="caption" fontWeight={600}>{String(file.datatype || "file").toUpperCase()}</Typography>
          </Box>
        )}
        {onRemove ? (
          <IconButton size="small" color="error" disabled={busy} onClick={onRemove} aria-label="Hapus lampiran"
            sx={{ position: "absolute", top: 4, right: 4, bgcolor: "background.paper", boxShadow: 1, "&:hover": { bgcolor: "background.paper" } }}>
            <Trash size={16} />
          </IconButton>
        ) : null}
      </Box>
      <Typography variant="caption" color="text.secondary" noWrap title={fileName(file)}>{fileName(file)}</Typography>
    </Stack>
  );
}

const tableSx = { width: "100%", borderCollapse: "collapse", fontSize: 13, "& td, & th": { p: 1, borderBottom: "1px solid", borderColor: "divider" }, "& th": { textAlign: "left", bgcolor: "action.hover" } };

/** KBT-001 — detail Transfer Bank-Kas: lampiran bukti, Ajukan, Konfirmasi Diterima, Hapus draf, Batalkan. */
export default function TransferKasBankDetail() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { doc, loading, error, refresh } = useTransferKasBankDetail(id);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [inDate, setInDate] = useState(today());
  const [preview, setPreview] = useState(null);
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
  if (error || !doc) return <Alert severity="error">{error?.message || "Transfer tidak ditemukan"}</Alert>;
  const a = doc.actions || {};
  const closeDialog = () => { if (!busy) { setDialog(null); setReason(""); } };

  return (
    <>
      <Breadcrumbs custom heading={doc.kode} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Transfer Bank-Kas", to: BASE }, { title: doc.kode }]} />
      <MainCard
        title={<BtnBack href={BASE} />}
        secondary={
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {a.can_update ? <Button variant="outlined" startIcon={<Edit />} component={Link} href={`${BASE}/${doc.id}/edit`}>Ubah</Button> : null}
            {a.can_delete ? (
              <Button color="error" variant="outlined" startIcon={<Trash />} disabled={busy}
                onClick={async () => { if (await run(() => deleteTransferKasBankDraft(doc.id), "Draf dihapus")) router.push(BASE); }}>Hapus Draf</Button>
            ) : null}
            {a.can_submit ? (
              <Button variant="contained" startIcon={<Send2 />} disabled={busy || !doc.files?.length} data-testid="trf-submit"
                onClick={() => run(() => transferKasBankAction(doc.id, "submit", { expected_revision: doc.revision }), doc.in_transit ? "Diajukan — dana dalam perjalanan" : "Diajukan — saldo kasir diperbarui, jurnal dikirim ke akuntansi")}>Ajukan</Button>
            ) : null}
            {a.can_receive ? (
              <Button variant="contained" color="success" startIcon={<TickCircle />} disabled={busy} data-testid="trf-receive"
                onClick={() => { setInDate(today()); setDialog("receive"); }}>Konfirmasi Diterima</Button>
            ) : null}
            {a.can_cancel ? <Button color="error" variant="contained" disabled={busy} onClick={() => setDialog("cancel")}>Batalkan</Button> : null}
          </Stack>
        }
      >
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h4">{doc.kode}</Typography>
            <Chip color={STATUS_META[doc.status]?.color || "default"} label={doc.status_label} data-testid="trf-status" />
            {doc.direction_label ? <Chip variant="outlined" label={doc.direction_label} /> : null}
            {doc.in_transit ? <Chip variant="outlined" color="warning" label="Dana dalam perjalanan" /> : null}
          </Stack>
          {(doc.warnings || []).map((w) => <Alert key={w.code} severity="warning">{w.message}</Alert>)}
          {a.can_submit && !doc.files?.length ? <Alert severity="info">Lampirkan bukti transfer / slip setoran terlebih dahulu sebelum mengajukan.</Alert> : null}
          {doc.status === "DALAM_PERJALANAN" ? (
            <Alert severity="info">Dana sudah keluar dari {doc.source?.name}. Klik <b>Konfirmasi Diterima</b> setelah dana masuk ke {doc.target?.name}; saldo tujuan bertambah dan jurnal penerimaan dikirim ke akuntansi.</Alert>
          ) : null}
          {doc.status === "DIBATALKAN" && doc.cancel_reason ? <Alert severity="error">Dibatalkan: {doc.cancel_reason}</Alert> : null}
          {doc.status === "LEGACY" ? <Alert severity="info">Data transfer lama (sebelum menu ini). Hanya-baca.</Alert> : null}

          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Info label="Tanggal transfer" value={formatDate(doc.out_date)} /></Grid>
            <Grid item xs={6} md={3}><Info label="Dari" value={doc.source?.name} hint={doc.source ? `Saldo kasir Rp ${money(doc.source.saldo)}` : null} /></Grid>
            <Grid item xs={6} md={3}><Info label="Ke" value={doc.target?.name} hint={doc.target ? `Saldo kasir Rp ${money(doc.target.saldo)}` : null} /></Grid>
            <Grid item xs={6} md={3}><Info label="Nominal" value={`Rp ${money(doc.amount)}`} /></Grid>
            <Grid item xs={6} md={3}><Info label="Biaya admin bank" value={doc.fee_amount > 0 ? `Rp ${money(doc.fee_amount)}` : "—"} hint={coaText(doc.fee_coa)} /></Grid>
            {doc.in_transit ? <Grid item xs={6} md={3}><Info label="Tanggal diterima" value={doc.in_date ? formatDate(doc.in_date) : "Belum dikonfirmasi"} /></Grid> : null}
            {doc.in_transit ? <Grid item xs={6} md={3}><Info label="Akun dana dalam perjalanan" value={coaText(doc.transit_coa)} /></Grid> : null}
            <Grid item xs={6} md={3}><Info label="Bisnis unit" value={`${doc.bisnis?.kode || ""} ${doc.bisnis?.nama || ""}`} /></Grid>
            <Grid item xs={6} md={3}><Info label="Cabang" value={doc.cabang?.nama} /></Grid>
            <Grid item xs={6} md={3}><Info label="No. referensi" value={doc.reference} /></Grid>
            <Grid item xs={12} md={6}><Info label="Uraian" value={doc.uraian} /></Grid>
          </Grid>

          {doc.mutations?.length ? (
            <Stack spacing={1}>
              <Typography variant="subtitle1">Mutasi saldo kasir</Typography>
              <Box component="table" sx={tableSx} data-testid="trf-mutations">
                <thead><tr><th>Tanggal</th><th>Dompet</th><th>Keterangan</th><th style={{ textAlign: "right" }}>Jumlah</th></tr></thead>
                <tbody>
                  {doc.mutations.map((m) => (
                    <tr key={`${m.wallet}-${m.id}`}>
                      <td>{formatDate(m.trx_date)}</td>
                      <td>{m.wallet_name || (m.wallet === "BANK" ? doc.bank?.name : doc.kas?.name)}</td>
                      <td>{m.desc}</td>
                      <td style={{ textAlign: "right", color: m.amount < 0 ? "#d32f2f" : "#2e7d32", fontWeight: 600 }}>{m.amount < 0 ? "−" : "+"}Rp {money(Math.abs(m.amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </Box>
            </Stack>
          ) : null}

          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle1">Bukti transfer / slip setoran</Typography>
              {a.can_attach ? (
                <>
                  <input ref={fileRef} type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ""; if (files.length) run(() => uploadTransferKasBankAttachments(doc.id, files), "Lampiran diunggah"); }} />
                  <Button size="small" startIcon={<DocumentUpload />} disabled={busy} onClick={() => fileRef.current?.click()}>Unggah bukti</Button>
                </>
              ) : null}
            </Stack>
            {!doc.files?.length ? <Typography variant="body2" color="text.secondary">Belum ada lampiran.</Typography> : null}
            {doc.files?.length ? (
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 1.5 }} data-testid="trf-thumbs">
                {doc.files.map((f) => (
                  <AttachmentThumb key={f.id} file={f} busy={busy} onOpen={() => setPreview(f)}
                    onRemove={a.can_attach ? () => run(() => removeTransferKasBankAttachment(doc.id, f.id), "Lampiran dihapus") : null} />
                ))}
              </Box>
            ) : null}
          </Stack>

          {doc.accounting?.length ? (
            <Stack spacing={0.5}>
              <Typography variant="subtitle1">Status di akuntansi</Typography>
              {doc.accounting.map((o) => (
                <Typography key={o.event_type} variant="body2">
                  {OUTBOX_EVENT_LABELS[o.event_type] || o.event_type}: {OUTBOX_LABELS[o.status] || o.status}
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

      <Dialog open={Boolean(preview)} onClose={() => setPreview(null)} maxWidth="lg">
        <DialogTitle sx={{ pr: 6 }}>{fileName(preview)}</DialogTitle>
        <DialogContent sx={{ display: "flex", justifyContent: "center" }}>
          {preview ? <Box component="img" src={preview.url} alt={fileName(preview)} sx={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }} /> : null}
        </DialogContent>
        <DialogActions>
          {preview ? <Button component="a" href={preview.url} target="_blank" rel="noreferrer">Buka di tab baru</Button> : null}
          <Button onClick={() => setPreview(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dialog === "receive"} onClose={closeDialog} fullWidth maxWidth="xs">
        <DialogTitle>Konfirmasi dana diterima</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={2}>Saldo {doc.target?.name} bertambah dan jurnal penerimaan (D tujuan / K akun dana dalam perjalanan) dikirim ke akuntansi.</Typography>
          <TextField fullWidth type="date" label="Tanggal dana diterima *" InputLabelProps={{ shrink: true }} value={inDate} onChange={(e) => setInDate(e.target.value)}
            inputProps={{ min: doc.out_date, max: today(), "data-testid": "trf-in-date" }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Tutup</Button>
          <Button variant="contained" color="success" disabled={busy || !inDate || inDate < doc.out_date}
            onClick={async () => { if (await run(() => transferKasBankAction(doc.id, "receive", { expected_revision: doc.revision, in_date: inDate }), "Dana dikonfirmasi diterima")) setDialog(null); }}>Konfirmasi</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dialog === "cancel"} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>Batalkan {doc.kode}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={2}>Mutasi saldo kasir dibalik (hari ini) dan jurnal di akuntansi ditolak (bila belum di-post) atau dibalik (bila sudah di-post).</Typography>
          <TextField fullWidth multiline minRows={2} label="Alasan pembatalan *" value={reason} onChange={(e) => setReason(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Tutup</Button>
          <Button color="error" variant="contained" disabled={busy || reason.trim().length < 5}
            onClick={async () => { if (await run(() => transferKasBankAction(doc.id, "cancel", { reason: reason.trim() }), "Transfer dibatalkan")) { setDialog(null); setReason(""); } }}>Batalkan</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
