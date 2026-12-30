"use client";

import { useState } from "react";
import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid,
  Stack, TextField, Typography
} from "@mui/material";
import { ArrowRotateLeft, CloseCircle, Edit, InfoCircle, Send2, TickCircle, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import {
  invoiceEksternalAction, removeInvoiceEksternalAttachment, uploadInvoiceEksternalAttachments, useInvoiceEksternalDetail, useInvoiceEksternalHistories
} from "api/invoice-eksternal";
import { ACCOUNTING_LABELS, ATTACHMENT_LABELS, PEMASOK_JENIS, STATUS_META, formatDate, formatDateTime, isFuelJenis, isFundJenis, isPurchaseJenis, money } from "./utils";
import AttachmentGallery from "./attachments";
import JournalPreview from "./journal-preview";

const ACTIONS = {
  submit: { label: "Ajukan", needsReason: false, color: "primary", confirm: "Ajukan invoice ini untuk disetujui? Lampiran wajib harus sudah lengkap." },
  approve: { label: "Setujui", needsReason: false, color: "success", confirm: "Setujui invoice? Faktur hutang akan terbentuk, dikirim ke akuntansi, dan rencana pembayaran (draft) dibuat otomatis untuk kasir." },
  return: { label: "Kembalikan ke draf", needsReason: true, color: "warning" },
  reject: { label: "Tolak", needsReason: true, color: "error" },
  cancel: { label: "Batalkan", needsReason: true, color: "error" },
};

function Info({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600}>{value ?? "—"}</Typography>
    </Box>
  );
}

/** Detail Invoice Eksternal + aksi sesuai `actions` dari server (maker-checker dihitung server). */
export default function InvoiceEksternalDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { invoice: inv, loading, error, refresh } = useInvoiceEksternalDetail(id);
  const { rows: histories, refresh: refreshHistories } = useInvoiceEksternalHistories(id);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState([]);

  if (loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (error || !inv) return <Alert severity="error">Invoice tidak dapat dimuat: {error?.message || "tidak ditemukan"}</Alert>;
  const a = inv.actions || {};
  const purchase = isPurchaseJenis(inv.jenis);
  const fund = isFundJenis(inv.jenis);
  const fuel = isFuelJenis(inv.jenis); // FUEL-ACC-001: tagihan pemasok atas penerimaan solar
  const pajak = inv.pemasok_pajak || {};

  const reload = () => { refresh(); refreshHistories(); };

  const run = async () => {
    const def = ACTIONS[dialog];
    if (def.needsReason && reason.trim().length < 10) {
      setErrors([{ message: "Alasan minimal 10 karakter" }]);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      const res = await invoiceEksternalAction(id, dialog, { expected_revision: inv.revision, ...(def.needsReason ? { reason: reason.trim() } : {}) });
      const plan = dialog === "approve" ? res?.payment_plan : null;
      if (plan?.status === "FAILED") {
        openNotification({ open: true, title: "Disetujui", message: `Invoice disetujui, tetapi rencana pembayaran gagal dibuat otomatis: ${plan.message}. Buat manual dari Faktur Pembelian.`, alert: { color: "warning" } });
      } else {
        const planText = plan?.status === "CREATED" ? ` Rencana pembayaran ${plan.kdbayar || ""} (draft) dibuat untuk kasir.`
          : plan?.status === "SKIPPED" ? ` ${plan.message}.` : "";
        openNotification({ open: true, title: "Berhasil", message: `${def.label} berhasil.${planText}`, alert: { color: "success" } });
      }
      setDialog(null);
      setReason("");
      reload();
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [{ message: err.message }]);
    } finally {
      setBusy(false);
    }
  };

  const upload = async (kategori, files) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      await uploadInvoiceEksternalAttachments(id, kategori, files);
      openNotification({ open: true, title: "Berhasil", message: `${ATTACHMENT_LABELS[kategori] || "Lampiran"} diunggah`, alert: { color: "success" } });
      reload();
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setBusy(false);
    }
  };

  const removeFile = async (fileId) => {
    try {
      await removeInvoiceEksternalAttachment(id, fileId);
      reload();
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    }
  };

  const haveKinds = new Set((inv.attachments || []).map((f) => f.kategori));
  const missing = ["DRAFT", "DIAJUKAN"].includes(inv.status) ? (inv.required_attachments || []).filter((k) => !haveKinds.has(k)) : [];
  // Faktur pajak boleh menyusul (juga setelah disetujui); tidak mengubah jurnal.
  const deferredMissing = ["DRAFT", "DIAJUKAN", "DISETUJUI"].includes(inv.status) ? (inv.deferred_attachments || []).filter((k) => !haveKinds.has(k)) : [];
  const uploadKinds = a.upload_kinds || (a.can_upload ? Object.keys(ATTACHMENT_LABELS) : []);

  return (
    <>
      <Breadcrumbs custom heading={`Invoice ${inv.kode}`} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Invoice Masukan", to: "/invoice-eksternal" }, { title: inv.kode }]} />
      <MainCard
        title={<BtnBack href="/invoice-eksternal" />}
        secondary={
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {a.can_edit ? <Button variant="outlined" startIcon={<Edit />} onClick={() => router.push(`/invoice-eksternal/${id}/edit`)}>Ubah</Button> : null}
            {a.can_submit ? <Button variant="contained" startIcon={<Send2 />} onClick={() => setDialog("submit")}>Ajukan</Button> : null}
            {a.can_return ? <Button variant="outlined" color="warning" startIcon={<ArrowRotateLeft />} onClick={() => setDialog("return")}>Kembalikan</Button> : null}
            {a.can_reject ? <Button variant="outlined" color="error" startIcon={<CloseCircle />} onClick={() => setDialog("reject")}>Tolak</Button> : null}
            {a.can_approve ? <Button variant="contained" color="success" startIcon={<TickCircle />} onClick={() => setDialog("approve")}>Setujui</Button> : null}
            {a.can_cancel ? <Button variant="outlined" color="error" startIcon={<Trash />} onClick={() => setDialog("cancel")}>Batalkan</Button> : null}
          </Stack>
        }
      >
        <Stack spacing={3}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography variant="h4">{inv.kode}</Typography>
            <Chip color={STATUS_META[inv.status]?.color || "default"} label={inv.status_label} />
            <Chip variant="outlined" label={inv.jenis_label} />
            <Chip variant="outlined" label={`Revisi ${inv.revision}`} size="small" />
          </Stack>
          {inv.status === "DIAJUKAN" && !a.can_approve && a.can_return ? (
            <Alert severity="info">Anda pembuat/pengaju invoice ini, sehingga tidak dapat menyetujuinya (maker-checker).</Alert>
          ) : null}
          {inv.audit?.last_reason ? <Alert severity={inv.status === "DRAFT" ? "warning" : "info"}>Alasan terakhir: {inv.audit.last_reason}</Alert> : null}

          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Info label="PT" value={`${inv.bisnis?.kode || ""} ${inv.bisnis?.nama || ""}`} /></Grid>
            <Grid item xs={6} md={3}><Info label="Divisi" value={pdDivisionLabel(inv.division_code)} /></Grid>
            {purchase ? (<>
              {/* PRD-P2PAP-001 Tahap 1: Invoice Masukan atas PO — melengkapi faktur PO, tanpa jurnal baru. */}
              <Grid item xs={6} md={3}><Info label="Pemasok" value={`${inv.pemasok?.kode || ""} ${inv.pemasok?.nama || ""}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="PO" value={inv.po ? `${inv.po.kdpo} (close ${formatDate(inv.po.close_date)})` : "—"} /></Grid>
              <Grid item xs={6} md={3}><Info label="No invoice pemasok" value={inv.no_invoice_vendor} /></Grid>
            </>) : fund ? (<>
              {/* PRD-APEXT-002: Invoice Masukan atas Pengajuan Dana metode kredit — utang diakui saat disetujui. */}
              <Grid item xs={6} md={3}><Info label="Pemasok" value={`${inv.pemasok?.kode || ""} ${inv.pemasok?.nama || ""}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="Pengajuan Dana" value={inv.pd ? `${inv.pd.kode} (${formatDate(inv.pd.tanggal)})` : "—"} /></Grid>
              <Grid item xs={6} md={3}><Info label="Jenis WP / NPWP / NIK" value={`${PEMASOK_JENIS.find((j) => j.value === pajak.jenis)?.label || "—"} · ${pajak.npwp || pajak.nik || "Tanpa NPWP"}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="Rekening tujuan (dari PD)" value={inv.rekening?.no_rekening ? `${inv.rekening.nm_bank || ""} ${inv.rekening.no_rekening} a.n ${inv.rekening.an || "-"}` : "—"} /></Grid>
              <Grid item xs={6} md={3}><Info label="No invoice pemasok" value={inv.no_invoice_vendor} /></Grid>
            </>) : fuel ? (<>
              <Grid item xs={6} md={3}><Info label="Pemasok" value={`${inv.pemasok?.kode || ""} ${inv.pemasok?.nama || ""}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="Jenis WP / NPWP / NIK" value={`${PEMASOK_JENIS.find((j) => j.value === pajak.jenis)?.label || "—"} · ${pajak.npwp || pajak.nik || "Tanpa NPWP"}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="No invoice pemasok" value={inv.no_invoice_vendor} /></Grid>
            </>) : (<>
            <Grid item xs={6} md={3}><Info label="Mitra" value={`${inv.partner?.kode || ""} ${inv.partner?.nama || ""}`} /></Grid>
            <Grid item xs={6} md={3}><Info label="NPWP / NIK" value={inv.partner?.npwp || inv.partner?.nik || "Tanpa NPWP"} /></Grid>
            <Grid item xs={6} md={3}><Info label="Rekening tujuan" value={inv.rekening ? `${inv.rekening.nm_bank} ${inv.rekening.no_rekening} a.n ${inv.rekening.an}` : "—"} /></Grid>
            <Grid item xs={6} md={3}><Info label="No invoice mitra" value={inv.no_invoice_vendor} /></Grid>
            </>)}
            <Grid item xs={6} md={3}><Info label="Tgl invoice / terima" value={`${formatDate(inv.tgl_invoice)} / ${formatDate(inv.tgl_terima)}`} /></Grid>
            {!purchase && !fund && !fuel ? <Grid item xs={6} md={3}><Info label="Periode" value={inv.periode_awal ? `${formatDate(inv.periode_awal)} – ${formatDate(inv.periode_akhir)}` : "—"} /></Grid> : null}
            <Grid item xs={6} md={3}><Info label="Jatuh tempo" value={`${formatDate(inv.due_date)} (TOP ${inv.top_hari} hari)`} /></Grid>
            <Grid item xs={6} md={3}><Info label="Akun hutang" value={inv.ap_coa ? `${inv.ap_coa.alias} — ${inv.ap_coa.nama}` : "—"} /></Grid>
            <Grid item xs={12} md={9}><Info label="Uraian" value={inv.uraian} /></Grid>
            {purchase ? (<>
              <Grid item xs={6} md={3}><Info label="DPP PO (qty ditagih)" value={`Rp ${money(inv.dpp_po_matched)}`} /></Grid>
              <Grid item xs={6} md={3}><Info label="Selisih invoice vs PO" value={`Rp ${money(inv.price_variance)}${inv.variance_within_tolerance ? " (dalam toleransi)" : ""}`} /></Grid>
              {inv.variance_reason ? <Grid item xs={12} md={6}><Info label="Alasan selisih" value={inv.variance_reason} /></Grid> : null}
            </>) : null}
            {fuel ? (<>
              <Grid item xs={6} md={3}><Info label="Beda dari harga PO" value={Math.abs(Number(inv.price_variance || 0)) >= 1 ? `Rp ${money(inv.price_variance)}` : "Tidak ada"} /></Grid>
              {inv.variance_reason ? <Grid item xs={12} md={6}><Info label="Alasan beda dari PO" value={inv.variance_reason} /></Grid> : null}
            </>) : null}
            {fund && inv.pd ? (<>
              {inv.pd.dpp != null ? <Grid item xs={6} md={3}><Info label="Nilai PD (DPP)" value={`Rp ${money(inv.pd.dpp)}`} /></Grid> : null}
              {inv.pd.gross != null ? <Grid item xs={6} md={3}><Info label={inv.status === "DISETUJUI" ? "Nilai faktur PD sebelum invoice" : "Nilai PD (termasuk PPN)"} value={`Rp ${money(inv.pd.gross)}`} /></Grid> : null}
              {inv.pd.narasi ? <Grid item xs={12} md={6}><Info label="Narasi PD" value={inv.pd.narasi} /></Grid> : null}
            </>) : null}
          </Grid>

          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& td, & th": { p: 1, borderBottom: "1px solid", borderColor: "divider", textAlign: "left", whiteSpace: "nowrap" }, "& th": { bgcolor: "action.hover" } }}>
              <thead>
                <tr><th>#</th>{purchase ? <th>Kode barang</th> : fuel ? <th>Penerimaan</th> : <><th>Akun</th><th>Unit</th></>}<th>Uraian</th><th>Satuan</th><th style={{ textAlign: "right" }}>Qty</th><th style={{ textAlign: "right" }}>Harga</th><th>PPN/PPh</th><th style={{ textAlign: "right" }}>Subtotal</th>{purchase ? <><th style={{ textAlign: "right" }}>Harga PO</th><th style={{ textAlign: "right" }}>Selisih</th></> : null}</tr>
              </thead>
              <tbody>
                {(inv.lines || []).map((l) => (
                  <tr key={l.id}>
                    <td>{l.line_no}</td>
                    {purchase ? <td>{l.kode_barang || "—"}</td> : fuel ? (
                      <td>{l.fuel_receipt ? <Link href={`/fuel-management/receipts/${l.fuel_receipt.id}`}>{l.fuel_receipt.nomor}</Link> : "—"}</td>
                    ) : <>
                    <td>{l.coa?.alias} — {l.coa?.nama}</td>
                    <td>{fund ? "—" : l.equipment ? l.equipment.kode : "—"}</td>
                    </>}
                    <td>{l.uraian}{l.hm_awal ? <Typography variant="caption" color="text.secondary" display="block">HM {l.hm_awal} → {l.hm_akhir}</Typography> : null}</td>
                    <td>{l.satuan}</td>
                    <td style={{ textAlign: "right" }}>{money(l.qty)}</td>
                    <td style={{ textAlign: "right" }}>{money(l.harga)}</td>
                    <td>{l.kena_ppn === "Y" ? "PPN" : "—"} / {l.kena_pph === "Y" ? "PPh" : "—"}</td>
                    <td style={{ textAlign: "right" }}>{money(l.subtotal)}</td>
                    {purchase ? <><td style={{ textAlign: "right" }}>{money(l.harga_po)}</td><td style={{ textAlign: "right" }}>{money(l.price_variance)}</td></> : null}
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>

          <Grid container spacing={2}>
            <Grid item xs={12} md={7}>
              <Typography variant="subtitle2" mb={1}>Lampiran</Typography>
              {deferredMissing.length && inv.status !== "DRAFT" ? (
                <Alert severity="info" icon={<InfoCircle size={20} />} sx={{ mb: 1.5 }}>
                  <Typography variant="body2" fontWeight={600}>Faktur pajak belum dilampirkan — boleh diunggah menyusul.</Typography>
                  <Typography variant="body2">
                    {purchase
                      ? "Mengunggah file tidak mengubah jurnal. Invoice PO tidak membuat jurnal; PPN faktur PO tetap di PPN Masukan - Pending sampai akuntan mencatat Penerimaan Faktur Pajak di mkgkeu."
                      : inv.no_faktur_pajak
                        ? "Mengunggah file tidak mengubah jurnal. Nomor faktur pajak sudah diisi, jadi PPN sudah dicatat sebagai PPN Masukan saat disetujui."
                        : "Mengunggah file tidak mengubah jurnal. PPN invoice ini tercatat di PPN Masukan - Pending sampai akuntan mencatat Penerimaan Faktur Pajak di mkgkeu (memindahkan ke PPN Masukan)."}
                  </Typography>
                </Alert>
              ) : null}
              <AttachmentGallery files={inv.attachments || []} missing={missing} deferred={deferredMissing} uploadKinds={uploadKinds}
                onUpload={upload} onRemove={removeFile} busy={busy} />
            </Grid>
            <Grid item xs={12} md={5}>
              <Box sx={{ p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between"><Typography variant="body2">Subtotal</Typography><Typography variant="body2">{money(inv.subtotal)}</Typography></Stack>
                  <Stack direction="row" justifyContent="space-between"><Typography variant="body2">PPN {inv.is_ppn === "Y" ? `${inv.ppn_rate}%` : ""}</Typography><Typography variant="body2">{money(inv.ppn_rp)}</Typography></Stack>
                  {fuel
                    ? <Stack direction="row" justifyContent="space-between"><Typography variant="body2">PPh 22</Typography><Typography variant="body2">{money(inv.pph22_rp)}</Typography></Stack>
                    : <Stack direction="row" justifyContent="space-between"><Typography variant="body2" fontWeight={700}>Total tagihan</Typography><Typography variant="body2" fontWeight={700}>{money(inv.grandtotal)}</Typography></Stack>}
                  <Stack direction="row" justifyContent="space-between"><Typography variant="body2">PPh {inv.pph_type !== "NONE" ? `${inv.pph_type} ${inv.pph_rate}%${inv.pph_tanpa_npwp === "Y" ? " (tanpa NPWP)" : ""}` : ""}</Typography><Typography variant="body2">− {money(inv.pph_rp)}</Typography></Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between"><Typography variant="subtitle1" color="primary.main">{fuel ? "Total tagihan" : "Netto dibayar"}</Typography><Typography variant="subtitle1" color="primary.main">Rp {money(inv.netto_bayar)}</Typography></Stack>
                </Stack>
                {purchase ? <JournalPreview rows={inv.journal_preview} dpApplied={inv.dp_applied} /> : null}
              </Box>
              {inv.faktur ? (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {purchase ? (inv.status === "DISETUJUI" ? "Melengkapi faktur PO " : "Akan melengkapi faktur PO ")
                    : fund ? (inv.status === "DISETUJUI" ? "Melengkapi faktur PD " : "Akan melengkapi faktur PD ") : "Faktur "}<Link href={`/faktur-pembelian/${inv.faktur.id}`}>{inv.faktur.kdfb}</Link> · sisa Rp {money(inv.faktur.sisa)} ({inv.faktur.sts_paid}){inv.faktur.aktif === "N" ? " · nonaktif" : ""}
                </Alert>
              ) : null}
              {inv.accounting ? (
                <Alert severity={["FAILED", "BLOCKED_MAPPING", "DEAD_LETTER"].includes(inv.accounting.outbox_status) ? "warning" : "info"} sx={{ mt: 1 }}>
                  Akuntansi: {ACCOUNTING_LABELS[inv.accounting.outbox_status] || inv.accounting.outbox_status}
                  {inv.accounting.journal_no ? ` · jurnal ${inv.accounting.journal_no} (${inv.accounting.keu_status})` : ""}
                </Alert>
              ) : null}
            </Grid>
          </Grid>

          <Box>
            <Typography variant="subtitle2" mb={1}>Riwayat</Typography>
            {histories.map((h) => (
              <Typography key={h.id} variant="body2" color="text.secondary">
                {formatDateTime(h.created_at)} · {h.actor?.nama || "-"} · {h.action}{h.to_status && h.from_status !== h.to_status ? ` (${h.from_status || "—"} → ${h.to_status})` : ""}{h.reason ? ` — ${h.reason}` : ""}
              </Typography>
            ))}
          </Box>
        </Stack>
      </MainCard>

      <Dialog open={Boolean(dialog)} onClose={() => !busy && setDialog(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{dialog ? ACTIONS[dialog].label : ""}</DialogTitle>
        <DialogContent>
          {dialog === "approve" && purchase ? (
            <Typography mb={2}>Setujui invoice? Faktur PO {inv.faktur?.kdfb || ""} akan dilengkapi (no invoice, tanggal, jatuh tempo) dan detailnya dikirim ke akuntansi. {inv.recognition_mode === "ACCRUAL_DO" ? "Utang usaha diakui dari utang belum ditagih (jurnal Invoice Masukan)." : "Tidak ada jurnal baru — jurnal hutang sudah terbentuk saat PO close."} Rencana pembayaran (draft) untuk sisa faktur dibuat otomatis untuk kasir.</Typography>
          ) : dialog === "approve" && fund ? (
            <Typography mb={2}>Setujui invoice? Faktur Pengajuan Dana {inv.faktur?.kdfb || ""} akan diperbarui sesuai invoice (nilai, item, jatuh tempo) dan utang ke pemasok diakui di akuntansi (jurnal hutang dibuat di mkgkeu). Rencana pembayaran (draft) dibuat otomatis untuk kasir.</Typography>
          ) : dialog === "cancel" && fund && inv.status === "DISETUJUI" ? (
            <Typography mb={2}>Batalkan invoice yang sudah disetujui? Faktur Pengajuan Dana {inv.faktur?.kdfb || ""} dikembalikan ke nilai PD semula dan jurnal hutang dibalik. Hanya bisa bila belum ada pembayaran.</Typography>
          ) : dialog === "approve" && fuel ? (
            <Typography mb={2}>Setujui invoice? Faktur pembelian untuk {inv.pemasok?.nama || "pemasok"} dibuat, utangnya dikirim ke akuntansi, dan rencana pembayaran (draft) dibuat otomatis untuk kasir.</Typography>
          ) : dialog === "cancel" && fuel && inv.status === "DISETUJUI" ? (
            <Typography mb={2}>Batalkan invoice yang sudah disetujui? Faktur dinonaktifkan, jurnalnya dibalik, dan penerimaannya bisa ditagih lagi. Hapus dulu rencana pembayarannya.</Typography>
          ) : dialog && ACTIONS[dialog].confirm ? <Typography mb={2}>{ACTIONS[dialog].confirm}</Typography> : null}
          {dialog === "approve" && a.approve_is_override ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Anda adalah pembuat/pengaju invoice ini. Sebagai developer/administrator Anda tetap dapat menyetujuinya; persetujuan ini tercatat di riwayat sebagai override maker-checker.
            </Alert>
          ) : null}
          {dialog && ACTIONS[dialog].needsReason ? (
            <TextField autoFocus fullWidth multiline minRows={3} label="Alasan (min. 10 karakter)" value={reason} onChange={(e) => setReason(e.target.value)} />
          ) : null}
          {errors.length ? (
            <Alert severity="error" sx={{ mt: 2 }}>
              <ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e, i) => <li key={i}>{e.message}</li>)}</ul>
            </Alert>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)} disabled={busy}>Batal</Button>
          <Button variant="contained" color={dialog ? ACTIONS[dialog].color : "primary"} onClick={run} disabled={busy}>{busy ? "Memproses…" : dialog ? ACTIONS[dialog].label : ""}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
