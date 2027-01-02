"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { ArrowRotateLeft, MoneyRecive, MoneySend, Refresh } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { employeeLoanAction, useEmployeeLoanDetail } from "api/pinjaman-karyawan";
import { MONO } from "../transfer-bank-kas/form-parts";
import { Block, CheckLine, HistoryTimeline, InfoGrid, InfoItem, NextStep, SidePanel, StatusBadge, StatusStepper, SubtleTag } from "../transfer-bank-kas/detail-parts";
import MoneyDialog from "./money-dialog";
import { DeductionTable, InstallmentTable, MoneyCard, NoticeList, RecipientAccount } from "./parts";
import { BASE, REASON_MIN, STATUS_META, TITLE, formatDate, formatDateTime, hasJournalIssue, historyRows, money, openingMutation, periodLabel, statusSteps } from "./utils";

/** Dialog yang wajib menyebut alasan. `path` = alamat aksinya di be. */
const REASON_DIALOGS = {
  kembalikan: {
    title: "Kembalikan ke HRD", button: "Kembalikan", color: "warning", path: () => "kembalikan", success: "Kasbon dikembalikan ke HRD",
    text: "Kasbon kembali ke status Disetujui di hrisapp. HRD memperbaikinya, lalu mengirim ulang dengan Proses Berkas. Belum ada uang atau jurnal yang berubah."
  },
  batalCair: {
    title: "Batalkan pencairan", button: "Batalkan pencairan", color: "error", path: () => "batalkan-pencairan", success: "Pencairan dibatalkan",
    text: "Pakai ini hanya bila uangnya sudah kembali atau batal diserahkan. Saldo kas/bank dikembalikan bertanggal hari ini, jurnalnya dibatalkan, dan kasbon kembali ke status Disetujui di hrisapp."
  },
  batalLunas: {
    title: "Batalkan pelunasan", button: "Batalkan pelunasan", color: "error", path: (m) => `pelunasan/${m.id}/batalkan`, success: "Pelunasan dibatalkan",
    text: "Saldo kas/bank dikurangi lagi bertanggal hari ini, jurnalnya dibatalkan, dan sisa kasbon karyawan bertambah kembali."
  }
};

/** PRD-KSB-001 — detail kasbon: cairkan, terima pelunasan, kembalikan, batalkan, kirim ulang kabar. */
export default function PinjamanDetail() {
  const { id } = useParams() || {};
  const { doc, loading, error, refresh } = useEmployeeLoanDetail(id);
  const [busy, setBusy] = useState(false);
  const [moneyMode, setMoneyMode] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState(null);

  const notify = (title, message, color) => openNotification({ open: true, title, message, alert: { color } });
  const run = async (work, success) => {
    setBusy(true);
    try {
      const { warnings } = await work();
      if (warnings.length) notify("Perhatian", warnings.join("; "), "warning");
      else notify("Berhasil", success, "success");
      await refresh();
      return true;
    } catch (err) {
      notify("Gagal", err.message, "error");
      // Mungkin sudah diubah orang lain: tampilkan keadaan terbaru.
      await refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (!doc) return <Alert severity="error">{error?.message || "Pinjaman karyawan tidak ditemukan"}</Alert>;

  const a = doc.actions || {};
  const hris = doc.hris?.ok ? doc.hris.data : null;
  const running = ["BERJALAN", "LUNAS"].includes(doc.status);
  const undelivered = doc.kabar.filter((k) => ["PENDING", "FAILED"].includes(k.status));
  const stuckNotice = undelivered.find((k) => k.last_error);
  const stuckJournal = hasJournalIssue(doc);
  const start = openingMutation(doc);
  /** Kasbon berjalan yang dihapus HRD tidak ada lagi di hrisapp, jadi jadwalnya tidak perlu dicari. */
  const removed = doc.is_opening && doc.status === "DITARIK";

  const openReason = (name, mutasi = null) => { setReason(""); setDialog({ name, mutasi }); };
  const config = dialog ? REASON_DIALOGS[dialog.name] : null;
  const reasonShort = reason.trim().length < REASON_MIN;
  const confirmReason = async () => {
    const ok = await run(() => employeeLoanAction(doc.id, config.path(dialog.mutasi), { reason: reason.trim(), expected_revision: doc.revision }), config.success);
    if (ok) setDialog(null);
  };
  const resend = () => run(() => employeeLoanAction(doc.id, "kirim-kabar"), "Kabar diterima hrisapp");
  const moneyDone = async ({ warnings }, message) => {
    setMoneyMode(null);
    notify(warnings.length ? "Perhatian" : "Berhasil", warnings.length ? warnings.join("; ") : message, warnings.length ? "warning" : "success");
    await refresh();
  };

  const nextStep = (() => {
    if (doc.status === "MENUNGGU") {
      const blocked = hris && !hris.boleh_cair;
      return (
        <NextStep tone={blocked ? "error" : "warning"} title={blocked ? "Jangan dicairkan dulu" : "Serahkan uang, lalu catat di sini"}
          action={a.cairkan ? <Button variant="contained" startIcon={<MoneySend />} disabled={busy || !hris || blocked} onClick={() => setMoneyMode("cairkan")} data-testid="pkr-cairkan">Cairkan</Button> : null}>
          {doc.last_reason ? <CheckLine warn>Catatan terakhir: “{doc.last_reason}”</CheckLine> : null}
          {blocked ? <CheckLine warn>{hris.alasan_tidak_cair}</CheckLine> : null}
          {!hris ? <CheckLine warn>hrisapp belum menjawab, jadi belum bisa dicairkan. {doc.hris?.message}</CheckLine> : null}
          <CheckLine>Nilainya tetap Rp {money(doc.nilai)}. Bila rekening atau nilainya salah, kembalikan ke HRD.</CheckLine>
          {!a.cairkan ? <CheckLine>Hanya petugas dengan hak Eksekusi pembayaran yang dapat mencairkan.</CheckLine> : null}
        </NextStep>
      );
    }
    if (doc.status === "BERJALAN") {
      return (
        <NextStep tone={doc.perlu_penagihan ? "error" : "primary"} title={doc.perlu_penagihan ? "Perlu ditagih langsung" : "Cicilan dipotong dari gaji"}
          action={a.pelunasan ? <Button variant={doc.perlu_penagihan ? "contained" : "outlined"} startIcon={<MoneyRecive />} disabled={busy || !hris} onClick={() => setMoneyMode("pelunasan")} data-testid="pkr-pelunasan">Terima pelunasan</Button> : null}>
          {doc.perlu_penagihan ? <CheckLine warn>Gaji terakhir karyawan tidak cukup. Sisa Rp {money(doc.sisa)} harus ditagih tunai.</CheckLine> : <CheckLine>Sisa Rp {money(doc.sisa)}. Potongannya diatur hrisapp tiap bulan, tidak perlu dicatat di sini.</CheckLine>}
          {a.pelunasan && !hris ? <CheckLine warn>hrisapp belum menjawab, jadi pelunasan belum bisa diterima. {doc.hris?.message}</CheckLine> : null}
          {a.pelunasan ? <CheckLine>Pakai Terima pelunasan bila karyawan membayar langsung ke kasir.</CheckLine> : null}
        </NextStep>
      );
    }
    if (doc.status === "LUNAS") return <NextStep tone="success" title="Kasbon lunas">Tidak ada lagi yang perlu dilakukan.</NextStep>;
    return (
      <NextStep tone="default" title={removed ? "Dihapus HRD" : doc.status_label}>
        {doc.last_reason ? <Box component="span" sx={{ color: "text.primary" }}>“{doc.last_reason}”. </Box> : null}
        {removed ? "HRD menghapus kasbon lama ini, dan kartu piutangnya di mkgkeu ikut dibatalkan." : "Kasbon berada di HRD dan muncul lagi di sini setelah dikirim ulang dari hrisapp."}
      </NextStep>
    );
  })();

  const headerActions = (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end">
      {a.kembalikan ? <Button size="small" variant="outlined" color="warning" startIcon={<ArrowRotateLeft size={16} />} disabled={busy} onClick={() => openReason("kembalikan")} data-testid="pkr-kembalikan">Kembalikan ke HRD</Button> : null}
      {a.batalkan_pencairan ? <Button size="small" variant="outlined" color="error" disabled={busy || hris?.boleh_batal_cair === false} title={hris?.alasan_tidak_batal || undefined} onClick={() => openReason("batalCair")} data-testid="pkr-batal-cair">Batalkan pencairan</Button> : null}
    </Stack>
  );

  return (
    <>
      <Breadcrumbs custom heading={doc.nomor} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: TITLE, to: BASE }, { title: doc.nomor }]} />
      {stuckNotice || stuckJournal ? (
        <Stack spacing={1.5} mb={2}>
          {stuckNotice ? (
            <Alert severity="warning" action={a.kirim_kabar ? <Button color="inherit" size="small" disabled={busy} onClick={resend}>Kirim ulang</Button> : null}>
              hrisapp belum menerima kabar “{stuckNotice.label}”. {stuckNotice.last_error}
            </Alert>
          ) : null}
          {stuckJournal ? <Alert severity="warning">Jurnalnya tertahan di mkgkeu, tetapi catatan di sini sudah benar. Minta akunting membuka Perlu Tindakan di mkgkeu. Jangan mencatat ulang.</Alert> : null}
        </Stack>
      ) : null}
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={BASE} />} secondary={headerActions}>
            <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={2}>
                <StatusBadge status={doc.status} label={doc.status_label} meta={STATUS_META} testId="pkr-status" />
                <SubtleTag>{doc.company_code}</SubtleTag>
                {doc.is_opening ? <SubtleTag>Kasbon dari sebelum 2027</SubtleTag> : null}
                {doc.perlu_penagihan ? <SubtleTag color="error">Perlu penagihan</SubtleTag> : null}
                <Box flex={1} />
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO }}>{doc.nomor}</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">{doc.karyawan?.nama}</Typography>
              <Stack direction="row" spacing={4} flexWrap="wrap" useFlexGap alignItems="baseline">
                <Typography sx={{ fontSize: { xs: "1.75rem", sm: "2rem" }, fontWeight: 600, lineHeight: 1.25, fontVariantNumeric: "tabular-nums" }}>Rp {money(doc.nilai)}</Typography>
                {running ? <Typography variant="body1" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>sisa <Box component="span" sx={{ fontWeight: 600, color: "text.primary" }}>Rp {money(doc.sisa)}</Box></Typography> : null}
              </Stack>
              <Box mt={3}><StatusStepper steps={statusSteps(doc)} ariaLabel="Tahapan kasbon" /></Box>
              <Box mt={2.5}>{nextStep}</Box>
            </Box>
            <Divider />

            <Block title="Rincian">
              <Stack spacing={2}>
                {doc.rekening ? <RecipientAccount rekening={doc.rekening} /> : null}
                <InfoGrid>
                  <InfoItem label="Cicilan" hint={`mulai ${periodLabel(hris?.mulai_periode || doc.mulai_periode)}`}>{doc.tenor} bulan</InfoItem>
                  <InfoItem label="Dikirim HRD oleh" hint={formatDateTime(doc.diterima_at)}>{doc.diproses_oleh}</InfoItem>
                  {doc.is_opening ? <InfoItem label="Nilai adalah sisa per" hint="sama dengan Saldo Awal mkgkeu">{formatDate(doc.mutasi.find((m) => m.jenis === "SALDO_AWAL")?.tanggal)}</InfoItem> : <InfoItem label="Dicairkan" hint={start?.created_by_name}>{start ? formatDate(start.tanggal) : "Belum"}</InfoItem>}
                </InfoGrid>
              </Stack>
            </Block>
            <Divider />

            <Block title={doc.is_opening ? "Saldo awal dan pelunasan" : "Uang keluar dan masuk"} caption={doc.mutasi.length ? null : "Belum ada pencairan."}>
              {doc.mutasi.length ? (
                <Stack spacing={1.5}>{doc.mutasi.map((m) => <MoneyCard key={m.id} mutasi={m} busy={busy} onOpen={setPreview} onCancel={(x) => openReason("batalLunas", x)} />)}</Stack>
              ) : null}
            </Block>
            <Divider />

            {running || doc.potongan_gaji.length ? (
              <>
                <Block title="Potongan dari gaji" caption={doc.potongan_gaji.length ? "Tercatat otomatis saat periode gaji ditandai dibayar di hrisapp." : "Belum ada. Tercatat otomatis saat periode gaji ditandai dibayar di hrisapp."}>
                  {doc.potongan_gaji.length ? <DeductionTable rows={doc.potongan_gaji} /> : null}
                </Block>
                <Divider />
              </>
            ) : null}

            <Block title="Jadwal cicilan" caption="Dibaca langsung dari hrisapp. Perubahan jadwal dilakukan HRD di sana.">
              {hris ? <InstallmentTable jadwal={hris.jadwal} potongan={hris.potongan} /> : removed ? <Typography variant="body2" color="text.secondary">Kasbon ini sudah dihapus di hrisapp.</Typography> : <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => refresh()}>Coba lagi</Button>}>Jadwal belum bisa dimuat. {doc.hris?.message}</Alert>}
            </Block>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Stack spacing={3}>
            <SidePanel title="Kabar ke hrisapp" caption="Setiap uang keluar atau masuk dikabarkan otomatis, supaya cicilan dan sisanya ikut berubah.">
              <Stack spacing={1.5}>
                <NoticeList kabar={doc.kabar} />
                {a.kirim_kabar && undelivered.length ? <Button size="small" variant="outlined" startIcon={<Refresh size={16} />} disabled={busy} onClick={resend} data-testid="pkr-kirim-kabar">Kirim ulang</Button> : null}
              </Stack>
            </SidePanel>
            <SidePanel title="Riwayat">
              <HistoryTimeline histories={historyRows(doc)} labels={{}} />
            </SidePanel>
          </Stack>
        </Grid>
      </Grid>

      {moneyMode ? <MoneyDialog mode={moneyMode} doc={doc} onClose={() => setMoneyMode(null)} onDone={moneyDone} /> : null}

      <Dialog open={Boolean(preview)} onClose={() => setPreview(null)} maxWidth="lg">
        <DialogTitle>{preview?.file_name || "Bukti"}</DialogTitle>
        <DialogContent sx={{ display: "flex", justifyContent: "center" }}>
          {preview ? <Box component="img" src={preview.url} alt={preview.file_name || "Bukti"} sx={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }} /> : null}
        </DialogContent>
        <DialogActions>
          {preview ? <Button component="a" href={preview.url} target="_blank" rel="noreferrer">Buka di tab baru</Button> : null}
          <Button onClick={() => setPreview(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(config)} onClose={() => !busy && setDialog(null)} fullWidth maxWidth="sm">
        {config ? (
          <>
            <DialogTitle>{config.title} {dialog.mutasi?.kode || doc.nomor}?</DialogTitle>
            <DialogContent>
              <Typography variant="body2" mb={2}>{config.text}</Typography>
              <TextField fullWidth multiline minRows={2} label="Alasan *" value={reason} onChange={(e) => setReason(e.target.value)} helperText={reasonShort ? `Minimal ${REASON_MIN} huruf` : " "} inputProps={{ maxLength: 500, "data-testid": "pkr-reason" }} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)} disabled={busy}>Tutup</Button>
              <Button variant="contained" color={config.color} disabled={busy || reasonShort} onClick={confirmReason} data-testid={`pkr-confirm-${dialog.name}`}>{config.button}</Button>
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </>
  );
}
