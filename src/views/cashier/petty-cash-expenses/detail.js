"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { DocumentUpload, Edit, Send2, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deletePettyCashDraft, pettyCashAction, removePettyCashAttachment, uploadPettyCashAttachments, usePettyCashDetail } from "api/petty-cash";
import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import { JournalPreview, MONO } from "views/cashier/transfer-bank-kas/form-parts";
import {
  AccountingEvents,
  AttachmentGrid,
  Block,
  CheckLine,
  HistoryTimeline,
  InfoGrid,
  InfoItem,
  NextStep,
  SidePanel,
  StatusBadge,
  StatusStepper,
  SubtleTag,
  fileName
} from "views/cashier/transfer-bank-kas/detail-parts";
import { DetailHero, ExpenseTable, SaldoMeter } from "./parts";
import {
  HISTORY_LABELS,
  OUTBOX_EVENT_LABELS,
  OUTBOX_ISSUE,
  OUTBOX_LABELS,
  OUTBOX_TONE,
  STATUS_META,
  deliveredText,
  formatDate,
  formatDateTime,
  journalPreview,
  money,
  statusSteps
} from "./utils";

const BASE = "/petty-cash-expenses";

/** PRD-KEU-ENT-001 §18 — detail Petty Cash Expenses: lampiran nota, Ajukan, Hapus draf, Batalkan. */
export default function PettyCashDetail() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { doc, loading, error, refresh } = usePettyCashDetail(id);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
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
      // Muat ulang agar pesan saldo (balance_errors) di halaman memakai angka terbaru.
      if (err.code === "BALANCE_INSUFFICIENT" || err.errors?.some((e) => e.code === "BALANCE_INSUFFICIENT")) refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (error || !doc) return <Alert severity="error">{error?.message || "Dokumen tidak ditemukan"}</Alert>;
  const a = doc.actions || {};
  const files = doc.files || [];
  const lines = doc.lines || [];
  const steps = statusSteps(doc);
  const kasName = doc.kas?.name || "kas kecil";
  const balanceErrors = doc.balance_errors || [];
  const submittedEvent = (doc.accounting || []).find((o) => o.event_type === "PETTY_CASH_EXPENSE_SUBMITTED");
  const accountingIssue = (doc.accounting || []).find((o) => OUTBOX_ISSUE.includes(o.status));
  const journals = journalPreview({
    lines: lines.map((l) => ({ code: l.coa_alias || l.coa_kode, name: l.coa_name, amount: l.amount })),
    // Kode akun kas tidak ada di payload detail: tampilkan nama kas saja.
    kas: { code: "", name: kasName }
  });
  const closeCancel = () => { if (!busy) { setCancelOpen(false); setReason(""); } };
  const submit = () => run(() => pettyCashAction(doc.id, "submit", { expected_revision: doc.revision }), "Diajukan — jurnal dikirim ke akuntansi");

  const nextStep = (() => {
    switch (doc.status) {
      case "DRAFT": {
        if (balanceErrors.length) {
          return (
            <Box data-testid="pcx-saldo-error">
              <NextStep tone="error" title="Belum bisa diajukan: saldo kas kecil tidak cukup"
                action={<Button variant="outlined" color="error" component={Link} href="/transfer-bank-kas/create">Isi kas kecil</Button>}>
                {balanceErrors.map((e) => <Box key={e.code} component="span" sx={{ display: "block", color: "text.primary" }}>{e.message}</Box>)}
                <Box component="span" sx={{ display: "block", mt: 0.5 }}>Isi {kasName} lewat Cashier › Transfer Bank-Kas, atau kurangi rincian biaya.</Box>
              </NextStep>
            </Box>
          );
        }
        return (
          <NextStep tone="primary" title={files.length ? "Siap diajukan" : "Lampirkan foto nota, lalu ajukan"}
            action={a.can_submit && files.length ? (
              <Button variant="contained" startIcon={<Send2 />} disabled={busy} onClick={submit} data-testid="pcx-submit">Ajukan</Button>
            ) : a.can_update && !files.length ? (
              <Button variant="contained" startIcon={<DocumentUpload />} disabled={busy} onClick={() => fileRef.current?.click()} data-testid="pcx-attach-primary">Lampirkan nota</Button>
            ) : null}>
            <CheckLine ok={files.length > 0}>{files.length ? `Foto nota: ${files.length} file terlampir` : "Foto nota belum dilampirkan"}</CheckLine>
            {(doc.warnings || []).map((w) => <CheckLine key={w.code} warn>{w.message}</CheckLine>)}
            <CheckLine>Saat diajukan: {kasName} −Rp {money(doc.total)} dan jurnal dikirim ke mkgkeu (Disetujui, akuntan yang memposting).</CheckLine>
          </NextStep>
        );
      }
      case "DIAJUKAN":
        if (accountingIssue) {
          return (
            <NextStep tone="warning" title="Diajukan, jurnal tertahan di mkgkeu">
              Saldo {kasName} sudah berkurang Rp {money(doc.total)}. {OUTBOX_LABELS[accountingIssue.status] || accountingIssue.status}; lihat panel Jurnal di mkgkeu.
            </NextStep>
          );
        }
        return (
          <NextStep tone={submittedEvent?.status === "DELIVERED" ? "success" : "primary"} title={submittedEvent?.status === "DELIVERED" ? "Diajukan, jurnal sudah di mkgkeu" : "Diajukan, menunggu dikirim ke mkgkeu"}>
            Saldo {kasName} sudah berkurang Rp {money(doc.total)}{doc.submitted_at ? ` sejak ${formatDateTime(doc.submitted_at)}` : ""}.
            {submittedEvent?.status === "DELIVERED" ? " Jurnal berstatus Disetujui dan menunggu diposting akuntan." : " Jurnal dikirim otomatis; tidak perlu tindakan."}
          </NextStep>
        );
      case "DIBATALKAN":
        return (
          <NextStep tone="error" title={`${doc.submitted_at ? "Dibatalkan" : "Draf dihapus"}${doc.cancelled_at ? ` · ${formatDateTime(doc.cancelled_at)}` : ""}`}>
            {doc.cancel_reason && doc.cancel_reason !== "Draf dihapus" ? <Box component="span" sx={{ color: "text.primary" }}>“{doc.cancel_reason}”. </Box> : null}
            {doc.submitted_at ? "Saldo kas kecil sudah dikembalikan; jurnal di mkgkeu ditolak (bila belum diposting) atau dibalik." : "Draf tidak pernah diajukan; saldo dan jurnal tidak terpengaruh."}
          </NextStep>
        );
      default:
        return null;
    }
  })();

  const headerActions = (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end">
      {a.can_update ? <Button size="small" variant="outlined" color="secondary" startIcon={<Edit size={16} />} component={Link} href={`${BASE}/${doc.id}/edit`}>Ubah</Button> : null}
      {a.can_delete ? (
        <Button size="small" color="error" startIcon={<Trash size={16} />} disabled={busy}
          onClick={async () => { if (await run(() => deletePettyCashDraft(doc.id), "Draf dihapus")) router.push(BASE); }}>Hapus Draf</Button>
      ) : null}
      {a.can_cancel ? <Button size="small" color="error" variant="outlined" disabled={busy} onClick={() => setCancelOpen(true)} data-testid="pcx-cancel">Batalkan</Button> : null}
    </Stack>
  );

  return (
    <>
      <Breadcrumbs custom heading={doc.kode} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Petty Cash Expenses", to: BASE }, { title: doc.kode }]} />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={BASE} />} secondary={headerActions}>
            <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={2.5}>
                <StatusBadge status={doc.status} label={doc.status_label} meta={STATUS_META} testId="pcx-status" />
                {doc.division_code ? <SubtleTag>{pdDivisionLabel(doc.division_code)}</SubtleTag> : null}
                <Box flex={1} />
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO }}>{doc.kode}{doc.revision ? ` · rev ${doc.revision}` : ""}</Typography>
              </Stack>
              <DetailHero doc={doc} />
              {steps.length ? <Box mt={3}><StatusStepper steps={steps} ariaLabel="Tahapan pengeluaran kas kecil" /></Box> : null}
              {nextStep ? <Box mt={2.5}>{nextStep}</Box> : null}
            </Box>
            <Divider />

            <Block title="Rincian biaya" caption="Setiap baris menjadi satu baris debit akun beban di jurnal mkgkeu.">
              <ExpenseTable lines={lines} total={doc.total} />
            </Block>
            <Divider />

            <Block title="Informasi">
              <InfoGrid>
                <InfoItem label="Tanggal pengeluaran">{formatDate(doc.trx_date)}</InfoItem>
                <InfoItem label="Bisnis unit">{[doc.bisnis?.kode, doc.bisnis?.nama].filter(Boolean).join(" — ")}</InfoItem>
                <InfoItem label="Divisi">{doc.division_code ? pdDivisionLabel(doc.division_code) : null}</InfoItem>
                <InfoItem label="Cabang">{doc.cabang?.nama}</InfoItem>
                <InfoItem label="Kas kecil">{doc.kas?.name}</InfoItem>
                <InfoItem label="Penerima / toko">{doc.penerima}</InfoItem>
                <InfoItem label="Uraian" span={3}>{doc.uraian}</InfoItem>
              </InfoGrid>
            </Block>
            <Divider />

            <Block title="Foto nota" caption={files.length ? `${files.length} lampiran` : a.can_submit ? "Wajib dilampirkan sebelum diajukan." : "Belum ada lampiran."}>
              <input ref={fileRef} type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => { const picked = Array.from(e.target.files || []); e.target.value = ""; if (picked.length) run(() => uploadPettyCashAttachments(doc.id, picked), "Lampiran diunggah"); }} />
              {files.length || a.can_update ? (
                <AttachmentGrid files={files} canAttach={Boolean(a.can_update)} busy={busy} onAdd={() => fileRef.current?.click()} onOpen={setPreview}
                  onRemove={(f) => run(() => removePettyCashAttachment(doc.id, f.id), "Lampiran dihapus")} testIdPrefix="pcx" addLabel="Tambah nota" />
              ) : null}
            </Block>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Stack spacing={3}>
            {doc.status === "DRAFT" ? (
              <SidePanel title="Saldo kas kecil" caption="Dari mkgkeu; diperiksa ulang saat Ajukan.">
                <SaldoMeter kas={{ name: kasName, saldo: doc.saldo }} total={doc.total} />
              </SidePanel>
            ) : null}
            <SidePanel title="Jurnal di mkgkeu" caption={doc.status === "DRAFT" ? "Perkiraan; dibuat otomatis saat diajukan." : "Dikirim otomatis dari mkgapp; akuntan yang memposting."}>
              <JournalPreview journals={journals} emptyText="Belum ada rincian biaya." />
              {doc.status !== "DRAFT" ? (
                <Box mt={2} pt={1.75} sx={{ borderTop: "1px solid", borderColor: "divider" }}>
                  <AccountingEvents events={doc.accounting || []} status={doc.status} labels={OUTBOX_LABELS} eventLabels={OUTBOX_EVENT_LABELS} tones={OUTBOX_TONE}
                    deliveredText={deliveredText} emptyText={doc.submitted_at ? "Belum ada kiriman." : "Tidak pernah diajukan; tidak ada jurnal."} />
                </Box>
              ) : null}
            </SidePanel>
            <SidePanel title="Riwayat">
              <HistoryTimeline histories={doc.histories || []} labels={HISTORY_LABELS} />
            </SidePanel>
          </Stack>
        </Grid>
      </Grid>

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

      <Dialog open={cancelOpen} onClose={closeCancel} fullWidth maxWidth="sm">
        <DialogTitle>Batalkan {doc.kode}?</DialogTitle>
        <DialogContent>
          <Stack spacing={0.5} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.5, mb: 2 }}>
            <Typography variant="caption" color="text.secondary">Saldo kas kecil dikembalikan</Typography>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2">{kasName}</Typography>
              <Typography variant="body2" fontWeight={600} color="success.main" sx={{ fontVariantNumeric: "tabular-nums" }}>+{money(doc.total)}</Typography>
            </Stack>
          </Stack>
          <Typography variant="body2" color="text.secondary" mb={2}>Jurnal di mkgkeu ditolak (bila belum diposting) atau dibalik (bila sudah diposting). Pembatalan tidak dapat diurungkan.</Typography>
          <TextField fullWidth multiline minRows={2} label="Alasan pembatalan *" value={reason} onChange={(e) => setReason(e.target.value)}
            helperText={reason.trim().length < 5 ? "Minimal 5 karakter" : " "} inputProps={{ "data-testid": "pcx-cancel-reason" }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeCancel}>Tutup</Button>
          <Button color="error" variant="contained" disabled={busy || reason.trim().length < 5}
            onClick={async () => { if (await run(() => pettyCashAction(doc.id, "cancel", { reason: reason.trim() }), "Dibatalkan")) { setCancelOpen(false); setReason(""); } }}>Batalkan Pengeluaran</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
