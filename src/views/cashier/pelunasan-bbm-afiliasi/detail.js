"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { ArrowRotateLeft, DocumentUpload, Edit, Send2, TickCircle, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deleteFuelSettlementDraft, fuelSettlementAction, removeFuelSettlementAttachment, uploadFuelSettlementAttachments, useFuelSettlementDetail } from "api/pelunasan-bbm-afiliasi";
import { JournalPreview, MONO } from "../transfer-bank-kas/form-parts";
import { AttachmentGrid, Block, CheckLine, HistoryTimeline, InfoGrid, InfoItem, NextStep, SidePanel, StatusBadge, StatusStepper, SubtleTag } from "../transfer-bank-kas/detail-parts";
import { formatDateTime } from "../transfer-bank-kas/utils";
import { JournalStatus, SettledLines, SettlementHero } from "./parts";
import { BASE, HISTORY_LABELS, STATUS_META, TITLE, accountingMeta, formatDate, journalPreview, money, statusSteps, sum } from "./utils";

const REASON_MIN = 5;
const coaText = (c) => (c ? `${c.alias || c.kode} — ${c.nama}` : null);
const attachmentName = (f) => f?.file_name || "Lampiran";

/** Pengaturan dialog per aksi. `reason` = wajib alasan. */
const DIALOGS = {
  approve: { title: "Setujui", button: "Setujui", color: "success", success: "Pelunasan disetujui, jurnal dikirim ke mkgkeu" },
  return: { title: "Kembalikan ke draf", button: "Kembalikan", color: "warning", success: "Dikembalikan ke draf", reason: "Alasan dikembalikan *" },
  cancel: { title: "Batalkan", button: "Batalkan Pelunasan", color: "error", success: "Pelunasan dibatalkan", reason: "Alasan pembatalan *" },
  delete: { title: "Hapus draf", button: "Hapus Draf", color: "error", success: "Draf dihapus" }
};

/** FUEL-ACC-001 §15 — detail Pelunasan BBM Afiliasi: lampiran, Ajukan, Setujui, Kembalikan, Batalkan, Hapus draf. */
export default function PelunasanDetail() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { doc, loading, error, refresh } = useFuelSettlementDetail(id);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);

  const run = async (fn, success, { leave = false } = {}) => {
    setBusy(true);
    try {
      const res = await fn();
      (res?.warnings || []).forEach((w) => openNotification({ open: true, title: "Perhatian", message: w.message, alert: { color: "warning" } }));
      if (success) openNotification({ open: true, title: "Berhasil", message: success, alert: { color: "success" } });
      if (!leave) await refresh();
      return true;
    } catch (err) {
      openNotification({ open: true, title: "Gagal", message: err.errors?.length ? err.errors.map((e) => e.message).join("; ") : err.message, alert: { color: "error" } });
      // Mungkin sudah diubah/disetujui orang lain: tampilkan keadaan terbaru.
      await refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (!doc) return <Alert severity="error">{error?.message || "Pelunasan tidak ditemukan"}</Alert>;
  const a = doc.actions || {};
  const paid = doc.method === "BAYAR";
  const { debtor, creditor } = doc;
  const files = (doc.files || []).map((f) => ({ ...f, datatype: String(f.mime || "").split("/").pop() }));
  const steps = statusSteps(doc);
  const journalMeta = accountingMeta(doc.accounting, doc.status);
  const canAttach = Boolean(a.can_update);
  const needProof = paid && !files.length;
  const cashOut = sum([doc.amount, doc.fee_amount]);
  const effectText = paid
    ? `${debtor.bank?.name || debtor.code} −Rp ${money(cashOut)}, ${creditor.bank?.name || creditor.code} +Rp ${money(doc.amount)}`
    : `Invoice sewa ${doc.rent?.number || ""} terpotong Rp ${money(doc.amount)} di kedua PT, tanpa uang berpindah`;
  const journals = journalPreview({
    method: doc.method, debtor: debtor.code, creditor: creditor.code, amount: doc.amount, fee: doc.fee_amount, pph: doc.rent?.pph_withheld || 0,
    debtorBankName: debtor.bank?.name, creditorBankName: creditor.bank?.name, feeCoaName: doc.fee_coa?.nama,
    journalNos: Object.fromEntries((doc.accounting?.journals || []).map((j) => [j.company, j.journal_no]))
  });

  const openDialog = (name) => { setReason(""); setDialog(name); };
  const closeDialog = () => { if (!busy) setDialog(null); };
  const act = (name) => fuelSettlementAction(doc.id, name, { expected_revision: doc.revision, ...(DIALOGS[name]?.reason ? { reason: reason.trim() } : {}) });
  const confirmDialog = async () => {
    const config = DIALOGS[dialog];
    const leave = dialog === "delete";
    const ok = await run(() => (leave ? deleteFuelSettlementDraft(doc.id, doc.revision) : act(dialog)), config.success, { leave });
    if (!ok) return;
    setDialog(null);
    if (leave) router.push(BASE);
  };
  const submit = () => run(() => act("submit"), "Diajukan, menunggu persetujuan");
  const upload = (picked) => run(() => uploadFuelSettlementAttachments(doc.id, picked), "Lampiran diunggah");

  const nextStep = (() => {
    switch (doc.status) {
      case "DRAFT":
        return (
          <NextStep tone="primary" title={needProof ? "Lampirkan bukti transfer, lalu ajukan" : "Siap diajukan"}
            action={a.can_submit && !needProof ? (
              <Button variant="contained" startIcon={<Send2 />} disabled={busy} onClick={submit} data-testid="pba-submit">Ajukan</Button>
            ) : canAttach && needProof ? (
              <Button variant="contained" startIcon={<DocumentUpload />} disabled={busy} onClick={() => fileRef.current?.click()} data-testid="pba-attach-primary">Lampirkan bukti</Button>
            ) : null}>
            {doc.last_reason ? <CheckLine warn>Dikembalikan: “{doc.last_reason}”</CheckLine> : null}
            {paid ? <CheckLine ok={!needProof}>{needProof ? "Bukti transfer belum dilampirkan" : `Bukti transfer: ${files.length} file terlampir`}</CheckLine> : null}
            {(doc.warnings || []).map((w) => <CheckLine key={w.code} warn>{w.message}</CheckLine>)}
            <CheckLine>Setelah diajukan, pelunasan menunggu persetujuan orang lain. Belum ada saldo atau jurnal yang berubah.</CheckLine>
          </NextStep>
        );
      case "DIAJUKAN":
        return (
          <NextStep tone="warning" title="Menunggu persetujuan"
            action={a.can_approve ? <Button variant="contained" color="success" startIcon={<TickCircle />} disabled={busy} onClick={() => openDialog("approve")} data-testid="pba-approve">Setujui</Button> : null}>
            {(doc.warnings || []).map((w) => <CheckLine key={w.code} warn>{w.message}</CheckLine>)}
            <CheckLine>Saat disetujui: {effectText}. Jurnal terbentuk di kedua PT.</CheckLine>
            {!a.can_approve ? <CheckLine>Harus disetujui oleh orang lain yang berhak, bukan pembuat atau pengajunya.</CheckLine> : null}
          </NextStep>
        );
      case "DISETUJUI":
        return (
          <NextStep tone={journalMeta?.issue ? "warning" : "success"} title={journalMeta?.issue ? "Disetujui, jurnal tertahan" : "Pelunasan selesai"}>
            {effectText}.{" "}
            {journalMeta?.issue ? "Jurnalnya belum terbentuk, minta akunting memeriksanya di mkgkeu (panel Jurnal menampilkan sebabnya)." : doc.accounting?.kode === "MENUNGGU" ? "Jurnal sedang dikirim ke mkgkeu." : "Jurnal sudah terbentuk di kedua PT."}
          </NextStep>
        );
      case "DIBATALKAN":
        return (
          <NextStep tone="error" title={`${doc.approved_at ? "Dibatalkan" : "Draf dihapus"}${doc.cancelled_at ? ` · ${formatDateTime(doc.cancelled_at)}` : ""}`}>
            {doc.approved_at && doc.last_reason ? <Box component="span" sx={{ color: "text.primary" }}>“{doc.last_reason}”. </Box> : null}
            {doc.approved_at ? `Utang solar ${debtor.code} kembali terbuka; ${paid ? "saldo kasir" : "sisa invoice sewa"} dan jurnal kedua PT dibalik.` : "Tidak pernah disetujui, jadi tidak ada yang perlu dibalik."}
          </NextStep>
        );
      default:
        return null;
    }
  })();

  const headerActions = (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end">
      {a.can_update ? <Button size="small" variant="outlined" color="secondary" startIcon={<Edit size={16} />} component={Link} href={`${BASE}/${doc.id}/edit`}>Ubah</Button> : null}
      {a.can_delete ? <Button size="small" color="error" startIcon={<Trash size={16} />} disabled={busy} onClick={() => openDialog("delete")} data-testid="pba-delete">Hapus Draf</Button> : null}
      {a.can_return ? <Button size="small" variant="outlined" color="warning" startIcon={<ArrowRotateLeft size={16} />} disabled={busy} onClick={() => openDialog("return")} data-testid="pba-return">Kembalikan ke draf</Button> : null}
      {a.can_cancel ? <Button size="small" variant="outlined" color="error" disabled={busy} onClick={() => openDialog("cancel")} data-testid="pba-cancel">Batalkan</Button> : null}
    </Stack>
  );

  const config = DIALOGS[dialog];
  const reasonShort = Boolean(config?.reason) && reason.trim().length < REASON_MIN;

  return (
    <>
      <Breadcrumbs custom heading={doc.kode} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: TITLE, to: BASE }, { title: doc.kode }]} />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={BASE} />} secondary={headerActions}>
            <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={2.5}>
                <StatusBadge status={doc.status} label={doc.status_label} meta={STATUS_META} testId="pba-status" />
                <SubtleTag>{doc.method_label}</SubtleTag>
                <Box flex={1} />
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO }}>{doc.kode} · rev {doc.revision}</Typography>
              </Stack>
              <SettlementHero doc={doc} />
              <Box mt={3}><StatusStepper steps={steps} ariaLabel="Tahapan pelunasan" /></Box>
              {nextStep ? <Box mt={2.5}>{nextStep}</Box> : null}
            </Box>
            <Divider />

            <Block title="Utang solar yang dilunasi">
              <SettledLines lines={doc.lines || []} showAfter={doc.status !== "DIBATALKAN"} />
            </Block>
            <Divider />

            <Block title="Rincian">
              <InfoGrid>
                <InfoItem label="Tanggal pelunasan">{formatDate(doc.settlement_date)}</InfoItem>
                {paid ? (
                  <InfoItem label="Biaya admin bank" hint={doc.fee_amount > 0 ? coaText(doc.fee_coa) : null}>{doc.fee_amount > 0 ? `Rp ${money(doc.fee_amount)}` : "Tanpa biaya"}</InfoItem>
                ) : (
                  <>
                    <InfoItem label="Invoice sewa">
                      {doc.rent?.ar_invoice_id ? <Box component={Link} href={`/invoices/${doc.rent.ar_invoice_id}`} sx={{ color: "primary.main" }}>{doc.rent.number}</Box> : doc.rent?.number}
                    </InfoItem>
                    <InfoItem label="PPh sewa ikut dicatat" hint={doc.rent?.pph_withheld > 0 ? "Invoice lunas dengan potongan ini" : null}>{doc.rent?.pph_withheld > 0 ? `Rp ${money(doc.rent.pph_withheld)}` : "Tidak ada"}</InfoItem>
                  </>
                )}
                <InfoItem label={paid ? "No. referensi bank" : "No. kesepakatan"} mono={Boolean(doc.reference)}>{doc.reference}</InfoItem>
                <InfoItem label="Dibuat oleh">{doc.created_by_name}</InfoItem>
                <InfoItem label="Diajukan oleh">{doc.submitted_by_name}</InfoItem>
                <InfoItem label="Disetujui oleh">{doc.approved_by_name}</InfoItem>
                <InfoItem label="Catatan" span={3}>{doc.narration}</InfoItem>
              </InfoGrid>
            </Block>
            <Divider />

            <Block title={paid ? "Bukti transfer" : "Dokumen pendukung"} caption={files.length ? `${files.length} lampiran` : needProof && doc.status === "DRAFT" ? "Wajib dilampirkan sebelum diajukan." : "Belum ada lampiran."}>
              <input ref={fileRef} type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf" data-testid="pba-file-input"
                onChange={(e) => { const picked = Array.from(e.target.files || []); e.target.value = ""; if (picked.length) upload(picked); }} />
              {files.length || canAttach ? (
                <AttachmentGrid files={files} canAttach={canAttach} busy={busy} onAdd={() => fileRef.current?.click()} onOpen={setPreview} testIdPrefix="pba" addLabel={paid ? "Tambah bukti" : "Tambah dokumen"}
                  onRemove={(f) => run(() => removeFuelSettlementAttachment(doc.id, f.id), "Lampiran dihapus")} />
              ) : null}
            </Block>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Stack spacing={3}>
            <SidePanel title="Jurnal di mkgkeu" caption={doc.approved_at ? null : "Terbentuk otomatis di kedua PT setelah disetujui."}>
              <Stack spacing={2}>
                <JournalStatus accounting={doc.accounting} status={doc.status} />
                {doc.status !== "DIBATALKAN" ? <JournalPreview journals={journals} /> : !doc.accounting ? <Typography variant="body2" color="text.secondary">Tidak ada jurnal.</Typography> : null}
              </Stack>
            </SidePanel>
            <SidePanel title="Riwayat">
              <HistoryTimeline histories={doc.histories || []} labels={HISTORY_LABELS} />
            </SidePanel>
          </Stack>
        </Grid>
      </Grid>

      <Dialog open={Boolean(preview)} onClose={() => setPreview(null)} maxWidth="lg">
        <DialogTitle sx={{ pr: 6 }}>{attachmentName(preview)}</DialogTitle>
        <DialogContent sx={{ display: "flex", justifyContent: "center" }}>
          {preview ? <Box component="img" src={preview.url} alt={attachmentName(preview)} sx={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }} /> : null}
        </DialogContent>
        <DialogActions>
          {preview ? <Button component="a" href={preview.url} target="_blank" rel="noreferrer">Buka di tab baru</Button> : null}
          <Button onClick={() => setPreview(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(config)} onClose={closeDialog} fullWidth maxWidth="sm">
        {config ? (
          <>
            <DialogTitle>{config.title} {doc.kode}?</DialogTitle>
            <DialogContent>
              <Stack spacing={2}>
                {dialog === "approve" ? (
                  <>
                    <Typography variant="body2">{effectText}. Jurnal terbentuk di pembukuan {debtor.code} dan {creditor.code} tertanggal {formatDate(doc.settlement_date)}.</Typography>
                    {a.approve_is_override ? <Alert severity="warning">Anda yang membuat atau mengajukan dokumen ini. Persetujuan Anda akan dicatat sebagai pengecualian di riwayat.</Alert> : null}
                  </>
                ) : null}
                {dialog === "return" ? <Typography variant="body2">Dokumen kembali menjadi draf dan dapat diperbaiki lalu diajukan ulang. Sisa utang yang dipesan dilepas.</Typography> : null}
                {dialog === "cancel" ? (
                  <Typography variant="body2">
                    {paid ? "Saldo kasir kedua rekening dibalik bertanggal hari ini" : "Sisa invoice sewa di kedua PT dikembalikan"}, jurnal di kedua PT dibalik, dan utang solar {debtor.code} terbuka lagi. Pembatalan tidak dapat diurungkan.
                  </Typography>
                ) : null}
                {dialog === "delete" ? <Typography variant="body2">Draf ditandai dibatalkan dan tidak dapat dipakai lagi. Belum ada saldo atau jurnal yang berubah.</Typography> : null}
                {config.reason ? (
                  <TextField fullWidth multiline minRows={2} label={config.reason} value={reason} onChange={(e) => setReason(e.target.value)} helperText={reasonShort ? `Minimal ${REASON_MIN} karakter` : " "} inputProps={{ maxLength: 500, "data-testid": "pba-reason" }} />
                ) : null}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={closeDialog}>Tutup</Button>
              <Button variant="contained" color={config.color} disabled={busy || reasonShort} onClick={confirmDialog} data-testid={`pba-confirm-${dialog}`}>{config.button}</Button>
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </>
  );
}
