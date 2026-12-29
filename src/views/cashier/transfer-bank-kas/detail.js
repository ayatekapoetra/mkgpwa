"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import moment from "moment";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { DocumentUpload, Edit, Send2, TickCircle, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { deleteTransferKasBankDraft, removeTransferKasBankAttachment, transferKasBankAction, uploadTransferKasBankAttachments, useTransferKasBankDetail } from "api/transfer-kasbank";
import { MONO } from "./form-parts";
import {
  AccountingEvents,
  AttachmentGrid,
  Block,
  CheckLine,
  DetailHero,
  HistoryTimeline,
  InfoGrid,
  InfoItem,
  MutationTable,
  NextStep,
  SidePanel,
  StatusBadge,
  StatusStepper,
  SubtleTag,
  fileName
} from "./detail-parts";
import { BASE, formatDate, formatDateTime, money, netMutations, saldoEffect, statusSteps, today } from "./utils";

const coaText = (c) => (c ? `${c.alias || c.kode} — ${c.nama}` : null);
const ACCOUNTING_ISSUE = ["BLOCKED_MAPPING", "DEAD_LETTER", "DEAD", "FAILED"];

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
  const files = doc.files || [];
  const mutations = doc.mutations || [];
  const net = netMutations(mutations);
  const effect = saldoEffect({ direction: doc.direction, amount: doc.amount, fee: doc.fee_amount, inTransit: doc.in_transit });
  const steps = statusSteps(doc);
  const sourceName = doc.source?.name || "dompet sumber";
  const targetName = doc.target?.name || "dompet tujuan";
  const feeWallet = doc.fee_side === "TARGET" ? doc.target : doc.fee_side === "SOURCE" ? doc.source : null;
  const accountingIssue = (doc.accounting || []).find((o) => ACCOUNTING_ISSUE.includes(o.status));

  const submit = () => run(() => transferKasBankAction(doc.id, "submit", { expected_revision: doc.revision }), doc.in_transit ? "Diajukan — dana dalam perjalanan" : "Diajukan — saldo kasir diperbarui, jurnal dikirim ke akuntansi");

  const nextStep = (() => {
    switch (doc.status) {
      case "DRAFT":
        return (
          <NextStep tone="primary" title={files.length ? "Siap diajukan" : "Lampirkan bukti, lalu ajukan"}
            action={a.can_submit && files.length ? (
              <Button variant="contained" startIcon={<Send2 />} disabled={busy} onClick={submit} data-testid="trf-submit">Ajukan</Button>
            ) : a.can_attach && !files.length ? (
              <Button variant="contained" startIcon={<DocumentUpload />} disabled={busy} onClick={() => fileRef.current?.click()} data-testid="trf-attach-primary">Lampirkan bukti</Button>
            ) : null}>
            <CheckLine ok={files.length > 0}>{files.length ? `Bukti transfer: ${files.length} file terlampir` : "Bukti transfer / slip setoran belum dilampirkan"}</CheckLine>
            {(doc.warnings || []).map((w) => <CheckLine key={w.code} warn>{w.message}</CheckLine>)}
            <CheckLine>
              Saat diajukan: {sourceName} −Rp {money(effect.sourceOut)}
              {doc.in_transit ? `; ${targetName} bertambah saat Konfirmasi Diterima` : `, ${targetName} +Rp ${money(effect.targetIn)}`}. Jurnal dikirim ke mkgkeu.
            </CheckLine>
          </NextStep>
        );
      case "DALAM_PERJALANAN": {
        const days = Math.max(0, moment().startOf("day").diff(moment(doc.out_date), "days"));
        return (
          <NextStep tone="warning" title={`Menunggu dana diterima di ${targetName}`}
            action={a.can_receive ? (
              <Button variant="contained" color="success" startIcon={<TickCircle />} disabled={busy} data-testid="trf-receive" onClick={() => { setInDate(today()); setDialog("receive"); }}>Konfirmasi Diterima</Button>
            ) : null}>
            Dana keluar dari {sourceName} sejak {formatDate(doc.out_date)}{days ? ` (${days} hari lalu)` : " (hari ini)"}. Konfirmasi setelah dana masuk; saldo tujuan bertambah dan jurnal penerimaan dikirim ke mkgkeu.
          </NextStep>
        );
      }
      case "SELESAI":
        return (
          <NextStep tone={accountingIssue ? "warning" : "success"} title={accountingIssue ? "Transfer selesai, jurnal tertahan" : "Transfer selesai"}>
            Saldo kasir {sourceName} dan {targetName} sudah diperbarui{doc.in_transit && doc.in_date ? ` (dana diterima ${formatDate(doc.in_date)})` : ""}.
            {accountingIssue ? " Kiriman jurnal ke mkgkeu bermasalah, lihat panel Jurnal di mkgkeu." : " Jurnal dicatat di mkgkeu dan menunggu diposting akuntan."}
          </NextStep>
        );
      case "DIBATALKAN":
        return (
          <NextStep tone="error" title={`Dibatalkan${doc.cancelled_at ? ` · ${formatDateTime(doc.cancelled_at)}` : ""}`}>
            {doc.cancel_reason ? <Box component="span" sx={{ color: "text.primary" }}>“{doc.cancel_reason}”. </Box> : null}
            Mutasi saldo kasir sudah dibalik; jurnal di mkgkeu ditolak (bila belum diposting) atau dibalik.
          </NextStep>
        );
      case "LEGACY":
        return <NextStep tone="default" title="Data transfer lama">Dicatat sebelum menu ini dibuat. Hanya-baca dan tidak terhubung ke mkgkeu.</NextStep>;
      default:
        return null;
    }
  })();

  const headerActions = (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end">
      {a.can_update ? <Button size="small" variant="outlined" color="secondary" startIcon={<Edit size={16} />} component={Link} href={`${BASE}/${doc.id}/edit`}>Ubah</Button> : null}
      {a.can_delete ? (
        <Button size="small" color="error" startIcon={<Trash size={16} />} disabled={busy}
          onClick={async () => { if (await run(() => deleteTransferKasBankDraft(doc.id), "Draf dihapus")) router.push(BASE); }}>Hapus Draf</Button>
      ) : null}
      {a.can_cancel ? <Button size="small" color="error" variant="outlined" disabled={busy} onClick={() => setDialog("cancel")} data-testid="trf-cancel">Batalkan</Button> : null}
    </Stack>
  );

  return (
    <>
      <Breadcrumbs custom heading={doc.kode} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Transfer Bank-Kas", to: BASE }, { title: doc.kode }]} />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={BASE} />} secondary={headerActions}>
            <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={2.5}>
                <StatusBadge status={doc.status} label={doc.status_label} />
                {doc.direction_label ? <SubtleTag>{doc.direction_label}</SubtleTag> : null}
                {doc.in_transit && doc.status !== "DALAM_PERJALANAN" ? <SubtleTag>Lewat dana dalam perjalanan</SubtleTag> : null}
                <Box flex={1} />
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO }}>{doc.kode}{doc.revision && doc.status !== "LEGACY" ? ` · rev ${doc.revision}` : ""}</Typography>
              </Stack>
              <DetailHero doc={doc} effect={effect} />
              {steps.length ? <Box mt={3}><StatusStepper steps={steps} /></Box> : null}
              {nextStep ? <Box mt={2.5}>{nextStep}</Box> : null}
            </Box>
            <Divider />

            <Block title="Rincian">
              <InfoGrid>
                <InfoItem label="Tanggal transfer">{formatDate(doc.out_date)}</InfoItem>
                {doc.in_transit ? <InfoItem label="Tanggal diterima">{doc.in_date ? formatDate(doc.in_date) : "Belum dikonfirmasi"}</InfoItem> : null}
                <InfoItem label="Bisnis unit">{[doc.bisnis?.kode, doc.bisnis?.nama].filter(Boolean).join(" — ")}</InfoItem>
                <InfoItem label="Cabang">{doc.cabang?.nama}</InfoItem>
                <InfoItem label="No. referensi" mono={Boolean(doc.reference)}>{doc.reference}</InfoItem>
                <InfoItem label="Biaya admin bank" hint={doc.fee_amount > 0 ? [coaText(doc.fee_coa), feeWallet ? `dipotong dari ${feeWallet.name}` : null].filter(Boolean).join(" · ") : null}>
                  {doc.fee_amount > 0 ? `Rp ${money(doc.fee_amount)}` : doc.direction === "CASH_TO_CASH" ? "Tidak ada (Kas → Kas)" : "Tanpa biaya"}
                </InfoItem>
                {doc.in_transit ? <InfoItem label="Akun dana dalam perjalanan" span={2}>{coaText(doc.transit_coa)}</InfoItem> : null}
                <InfoItem label="Uraian" span={3}>{doc.uraian}</InfoItem>
              </InfoGrid>
            </Block>
            <Divider />

            {mutations.length ? (
              <>
                <Block title="Mutasi saldo kasir" caption="Tercatat di buku kasir saat diajukan, diterima, dan dibatalkan.">
                  <MutationTable mutations={mutations} net={net} />
                </Block>
                <Divider />
              </>
            ) : null}

            <Block title="Bukti transfer / slip setoran"
              caption={files.length ? `${files.length} lampiran` : a.can_submit ? "Wajib dilampirkan sebelum diajukan." : "Belum ada lampiran."}>
              <input ref={fileRef} type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => { const picked = Array.from(e.target.files || []); e.target.value = ""; if (picked.length) run(() => uploadTransferKasBankAttachments(doc.id, picked), "Lampiran diunggah"); }} />
              {files.length || a.can_attach ? (
                <AttachmentGrid files={files} canAttach={Boolean(a.can_attach)} busy={busy} onAdd={() => fileRef.current?.click()} onOpen={setPreview}
                  onRemove={(f) => run(() => removeTransferKasBankAttachment(doc.id, f.id), "Lampiran dihapus")} />
              ) : null}
            </Block>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Stack spacing={3}>
            <SidePanel title="Jurnal di mkgkeu" caption="Dikirim otomatis dari mkgapp; akuntan yang memposting.">
              <AccountingEvents events={doc.accounting || []} status={doc.status} />
            </SidePanel>
            <SidePanel title="Riwayat">
              <HistoryTimeline histories={doc.histories || []} />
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

      <Dialog open={dialog === "receive"} onClose={closeDialog} fullWidth maxWidth="xs">
        <DialogTitle>Konfirmasi dana diterima</DialogTitle>
        <DialogContent>
          <Stack spacing={0.5} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.5, mb: 2 }}>
            <Stack direction="row" justifyContent="space-between"><Typography variant="body2">{targetName}</Typography><Typography variant="body2" fontWeight={600} color="success.main" sx={{ fontVariantNumeric: "tabular-nums" }}>+{money(effect.targetIn)}</Typography></Stack>
            <Typography variant="caption" color="text.secondary">Jurnal penerimaan: D {targetName} / K {coaText(doc.transit_coa) || "akun dana dalam perjalanan"}</Typography>
          </Stack>
          <TextField fullWidth type="date" label="Tanggal dana diterima *" InputLabelProps={{ shrink: true }} value={inDate} onChange={(e) => setInDate(e.target.value)}
            helperText={`Antara ${formatDate(doc.out_date)} dan hari ini`} inputProps={{ min: doc.out_date, max: today(), "data-testid": "trf-in-date" }} />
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
          {net.some((n) => n.total) ? (
            <Stack spacing={0.5} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.5, mb: 2 }}>
              <Typography variant="caption" color="text.secondary">Pembalikan saldo kasir (bertanggal hari ini)</Typography>
              {net.filter((n) => n.total).map((n) => (
                <Stack key={n.key} direction="row" justifyContent="space-between">
                  <Typography variant="body2">{n.name}</Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }} color={-n.total > 0 ? "success.main" : "text.primary"}>{-n.total > 0 ? "+" : "−"}{money(Math.abs(n.total))}</Typography>
                </Stack>
              ))}
            </Stack>
          ) : null}
          <Typography variant="body2" color="text.secondary" mb={2}>Jurnal di mkgkeu ditolak (bila belum diposting) atau dibalik (bila sudah diposting). Pembatalan tidak dapat diurungkan.</Typography>
          <TextField fullWidth multiline minRows={2} label="Alasan pembatalan *" value={reason} onChange={(e) => setReason(e.target.value)}
            helperText={reason.trim().length < 5 ? "Minimal 5 karakter" : " "} inputProps={{ "data-testid": "trf-cancel-reason" }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Tutup</Button>
          <Button color="error" variant="contained" disabled={busy || reason.trim().length < 5}
            onClick={async () => { if (await run(() => transferKasBankAction(doc.id, "cancel", { reason: reason.trim() }), "Transfer dibatalkan")) { setDialog(null); setReason(""); } }}>Batalkan Transfer</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
