"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Autocomplete, Box, Button, CircularProgress, Divider, Grid, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { InfoCircle } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { usePublicBisnis } from "api/bisnis-unit";
import { saveTransferKasBank, uploadTransferKasBankAttachments, useTransferKasBankAccess, useTransferKasBankDetail, useTransferKasBankOptions } from "api/transfer-kasbank";
import { unitsForNewDocument } from "utils/business-unit-policy";
import ProofPicker, { PROOF_MAX_FILES } from "./proof-picker";
import {
  AmountInput,
  DirectionPicker,
  FlowConnector,
  FlowSummary,
  JournalPreview,
  MONO,
  ReadinessList,
  Section,
  SettlementPicker,
  SummaryRow,
  TransitSteps,
  WalletSlot
} from "./form-parts";
import {
  BASE,
  DIRECTIONS,
  EMPTY_FORM,
  directionInactive,
  directionLabel,
  feeSide,
  formatDate,
  formFromDoc,
  journalPreview,
  money,
  parseAmount,
  payloadFromForm,
  readiness,
  saldoEffect,
  swapSides,
  switchDirection,
  walletRoles
} from "./utils";

const byId = (rows, id) => (rows || []).find((r) => String(r.id) === String(id)) || null;
const coaLabel = (c) => `${c.alias || c.kode} — ${c.nama}`;
const URAIAN_MAX = 200;

/** KBT-001 — form buat/ubah draf Transfer Bank-Kas. */
export default function TransferKasBankForm() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { permissions } = useTransferKasBankAccess();
  const { doc, loading: docLoading } = useTransferKasBankDetail(id);
  const [values, setValues] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [proofs, setProofs] = useState([]);
  const loadedRef = useRef(false);
  const { bisnisUnit } = usePublicBisnis();
  const units = Array.isArray(bisnisUnit) ? bisnisUnit : bisnisUnit?.rows || [];
  const { options } = useTransferKasBankOptions(values.bisnis_id);

  useEffect(() => {
    if (id && doc && !loadedRef.current) {
      loadedRef.current = true;
      setValues(formFromDoc(doc));
    }
  }, [id, doc]);

  const set = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));
  const setField = (field, value) => setValues((prev) => ({ ...prev, [field]: value }));
  const fieldError = (field) => errors.find((e) => e.field === field)?.message;
  const roles = walletRoles(values.direction);
  const sameType = roles.source === roles.target;
  const walletRows = (type) => (type === "BANK" ? options?.banks : options?.kas) || [];
  const source = byId(walletRows(roles.source), values.source_id);
  const target = byId(walletRows(roles.target), values.target_id);
  const bankFeeSide = feeSide(values.direction);
  const fee = bankFeeSide ? parseAmount(values.fee_amount) : 0;
  const amount = parseAmount(values.amount);
  const feeCoa = byId(options?.fee_coas, values.fee_coa_id);
  const transitCoa = byId(options?.transit_coas, values.transit_coa_id);
  const proofCount = proofs.length + (doc?.files?.length || 0);
  const effect = useMemo(
    () => saldoEffect({ direction: values.direction, amount: values.amount, fee: values.fee_amount, inTransit: values.in_transit }),
    [values.direction, values.amount, values.fee_amount, values.in_transit]
  );
  const journals = journalPreview({ direction: values.direction, amount: values.amount, fee: values.fee_amount, inTransit: values.in_transit, source, target, feeCoa, transitCoa });
  const checklist = readiness({ values, source, target, proofCount });
  const blocking = checklist.filter((c) => c.state === "error").length;
  const pending = checklist.filter((c) => c.state === "todo" && c.key !== "proof").length;

  // Biaya admin diisi → sarankan akun beban bawaan (51129 Beban Administrasi Bank).
  useEffect(() => {
    if (fee > 0 && !values.fee_coa_id && options?.default_fee_coa_id) setValues((prev) => ({ ...prev, fee_coa_id: String(options.default_fee_coa_id) }));
  }, [fee, values.fee_coa_id, options?.default_fee_coa_id]);

  const submit = async () => {
    setSaving(true);
    setErrors([]);
    try {
      const body = payloadFromForm(values);
      if (id) body.expected_revision = doc?.revision;
      const { rows } = await saveTransferKasBank(id, body);
      const docId = rows?.id || id;
      const kode = rows?.kode || doc?.kode || "";
      // Bukti diunggah setelah draf ada (endpoint lampiran butuh id). Gagal unggah tidak membatalkan draf.
      let uploadError = null;
      if (proofs.length && docId) {
        try {
          await uploadTransferKasBankAttachments(docId, proofs);
        } catch (err) {
          uploadError = err;
        }
      }
      if (uploadError) {
        openNotification({ open: true, title: "Bukti belum terunggah", message: `Draf ${kode} tersimpan, tetapi bukti gagal diunggah: ${uploadError.message}. Unggah ulang di halaman detail.`, alert: { color: "warning" } });
      } else {
        const hasProof = proofs.length > 0 || (doc?.files?.length || 0) > 0;
        const note = proofs.length ? ` dengan ${proofs.length} bukti` : "";
        openNotification({ open: true, title: "Berhasil", message: `Draf ${kode} tersimpan${note}. ${hasProof ? "Periksa lalu Ajukan." : "Lampirkan bukti transfer lalu Ajukan."}`, alert: { color: "success" } });
      }
      router.push(`${BASE}/${docId}`);
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [{ code: err.code, message: err.message }]);
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setSaving(false);
    }
  };

  if (id && docLoading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (id && doc && doc.status !== "DRAFT") return <Alert severity="warning">Hanya transfer Draft yang dapat diubah.</Alert>;
  const allowed = id ? permissions.can_update : permissions.can_create;
  const generalError = errors.find((e) => !e.field);
  const fieldErrorCount = errors.filter((e) => e.field).length;
  const slotLabel = (side) => (roles[side] === "BANK" ? "Rekening bank" : "Kas");

  const walletSlot = (side) => (
    <WalletSlot
      side={side}
      type={roles[side]}
      label={slotLabel(side)}
      rows={walletRows(roles[side])}
      value={side === "source" ? source : target}
      // Arah sejenis (Bank→Bank / Kas→Kas): dompet yang sudah dipilih di sisi lain tidak bisa dipilih lagi.
      takenId={sameType ? values[side === "source" ? "target_id" : "source_id"] : ""}
      onChange={(v) => setField(`${side}_id`, v)}
      disabled={!values.bisnis_id}
      error={fieldError(`${side}_id`)}
      delta={side === "source" ? -effect.sourceOut : effect.targetIn}
      deferred={side === "target" && effect.deferred}
      testId={`trf-${side}_id`}
    />
  );

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${doc?.kode || "draf"}` : "Catat Transfer Bank-Kas"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Transfer Bank-Kas", to: BASE }, { title: id ? "Ubah" : "Buat" }]} />
      {!allowed ? <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki hak membuat/mengubah transfer bank-kas.</Alert> : null}
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={id ? `${BASE}/${id}` : BASE} />}
            secondary={<Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>{id ? <Box component="span" sx={{ fontFamily: MONO }}>{doc?.kode}</Box> : "Draf baru"} · belum diajukan</Typography>}>
            <Section step={1} title="Arah transfer" description="Menentukan jenis dompet sumber dan tujuan.">
              <DirectionPicker directions={DIRECTIONS} value={values.direction} isInactive={(d) => directionInactive(options, d, values.direction)}
                onChange={(d) => setValues((prev) => switchDirection(prev, d))} />
            </Section>
            <Divider />

            <Section step={2} title="Bisnis unit & tanggal">
              <Grid container spacing={2}>
                <Grid item xs={12} md={5}>
                  <TextField select fullWidth size="small" label="Bisnis unit *" value={values.bisnis_id} disabled={Boolean(id)} error={Boolean(fieldError("bisnis_id"))} helperText={fieldError("bisnis_id")}
                    onChange={(e) => setValues((prev) => ({ ...prev, bisnis_id: e.target.value, source_id: "", target_id: "", cabang_id: "", fee_coa_id: "", transit_coa_id: "" }))}>
                    {unitsForNewDocument(units, values.bisnis_id).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField fullWidth size="small" type="date" label="Tanggal transfer *" InputLabelProps={{ shrink: true }} value={values.out_date} onChange={set("out_date")}
                    error={Boolean(fieldError("out_date"))} helperText={fieldError("out_date")} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField select fullWidth size="small" label="Cabang" value={values.cabang_id} onChange={set("cabang_id")} disabled={!values.bisnis_id} error={Boolean(fieldError("cabang_id"))} helperText={fieldError("cabang_id")}
                    InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="">Tanpa cabang</MenuItem>
                    {(options?.cabang || []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nama}</MenuItem>)}
                  </TextField>
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={3} title="Dari mana ke mana" description={sameType ? "Dompet yang sama tidak bisa menjadi sumber sekaligus tujuan." : "Tombol tengah membalik arah transfer."}>
              <Box sx={{ display: "grid", gap: { xs: 1, sm: 1.5 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) auto minmax(0, 1fr)" }, alignItems: "stretch" }}>
                {walletSlot("source")}
                <FlowConnector onSwap={() => setValues((prev) => swapSides(prev))} disabled={!values.source_id && !values.target_id} />
                {walletSlot("target")}
              </Box>
            </Section>
            <Divider />

            <Section step={4} title="Nominal">
              <Grid container spacing={2.5}>
                <Grid item xs={12} md={6}>
                  <AmountInput label="Nominal transfer *" value={values.amount} onChange={(v) => setField("amount", v)} error={fieldError("amount")} testId="trf-amount" showTerbilang />
                </Grid>
                <Grid item xs={12} md={6}>
                  {bankFeeSide ? (
                    <Stack spacing={1.5}>
                      <AmountInput size="small" label="Biaya admin bank" value={values.fee_amount} onChange={(v) => setField("fee_amount", v)} error={fieldError("fee_amount")} testId="trf-fee"
                        helper={`Dipotong dari ${(bankFeeSide === "SOURCE" ? source : target)?.name || `rekening bank ${bankFeeSide === "SOURCE" ? "sumber" : "tujuan"}`}`} />
                      {fee > 0 ? (
                        <Autocomplete size="small" options={options?.fee_coas || []} value={feeCoa} getOptionLabel={coaLabel}
                          isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setField("fee_coa_id", c ? String(c.id) : "")} disabled={!values.bisnis_id}
                          renderInput={(p) => <TextField {...p} label="Akun biaya admin *" InputLabelProps={{ ...p.InputLabelProps, shrink: true }} error={Boolean(fieldError("fee_coa_id"))} helperText={fieldError("fee_coa_id")} />} />
                      ) : null}
                    </Stack>
                  ) : (
                    <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: { md: 3.5 }, color: "text.secondary" }}>
                      <InfoCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <Typography variant="caption">Kas → Kas tidak dikenai biaya admin bank.</Typography>
                    </Stack>
                  )}
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={5} title="Penerimaan dana">
              <SettlementPicker inTransit={values.in_transit} onChange={(v) => setField("in_transit", v)} />
              {values.in_transit ? (
                <Box mt={2}>
                  <Autocomplete size="small" options={options?.transit_coas || []} value={transitCoa} getOptionLabel={coaLabel}
                    isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setField("transit_coa_id", c ? String(c.id) : "")}
                    disabled={!values.bisnis_id} noOptionsText="Belum ada akun aset (non kas/bank) yang punya kode akun KEU"
                    renderInput={(p) => <TextField {...p} label="Akun dana dalam perjalanan *" InputLabelProps={{ ...p.InputLabelProps, shrink: true }} placeholder="Pilih akun perantara" error={Boolean(fieldError("transit_coa_id"))} helperText={fieldError("transit_coa_id") || "Akun aset perantara, mis. 11027 Dana Dalam Perjalanan"} />} />
                  <TransitSteps outDate={formatDate(values.out_date)} source={source} target={target} transitCoa={transitCoa} />
                </Box>
              ) : null}
            </Section>
            <Divider />

            <Section step={6} title="Keterangan">
              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <TextField fullWidth size="small" multiline minRows={2} label="Uraian *" value={values.uraian} onChange={set("uraian")} inputProps={{ maxLength: URAIAN_MAX }}
                    error={Boolean(fieldError("uraian"))} helperText={fieldError("uraian") || `${String(values.uraian || "").length}/${URAIAN_MAX} · tampil di mutasi kasir dan jurnal`} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField fullWidth size="small" label="No. referensi / bukti bank" value={values.reference} onChange={set("reference")} inputProps={{ maxLength: 100 }} helperText="Opsional" />
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={7} title="Bukti transfer / slip setoran"
              description={id && doc?.files?.length ? `Sudah ada ${doc.files.length} lampiran tersimpan (kelola di halaman detail). File di bawah akan ditambahkan.` : "Wajib ada sebelum transfer diajukan. Bisa juga dilampirkan nanti di halaman detail."}>
              <ProofPicker files={proofs} onChange={setProofs} disabled={!allowed || saving} room={Math.max(0, PROOF_MAX_FILES - (doc?.files?.length || 0))} />
            </Section>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
            <Box sx={{ px: 2.5, pt: 2.25, pb: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={2}>
                <Typography variant="subtitle1">Ringkasan</Typography>
                <Typography variant="caption" color="text.secondary">{directionLabel(values.direction)} · {formatDate(values.out_date)}</Typography>
              </Stack>
              <FlowSummary source={source} target={target} effect={effect} roles={roles} />
              <Stack spacing={0.75} mt={2.25}>
                <SummaryRow label="Nominal transfer" value={amount > 0 ? money(amount) : null} muted />
                {bankFeeSide ? <SummaryRow label={`Biaya admin (bank ${bankFeeSide === "SOURCE" ? "sumber" : "tujuan"})`} value={fee > 0 ? money(fee) : null} muted /> : null}
                <Divider sx={{ my: "6px !important" }} />
                <SummaryRow label="Keluar dari sumber" value={effect.sourceOut > 0 ? `Rp ${money(effect.sourceOut)}` : null} strong />
                <SummaryRow label={effect.deferred ? "Masuk ke tujuan (saat diterima)" : "Masuk ke tujuan"} value={effect.targetIn > 0 ? `Rp ${money(effect.targetIn)}` : null} muted />
              </Stack>
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Typography variant="subtitle2" mb={0.25}>Perkiraan jurnal mkgkeu</Typography>
              <Typography variant="caption" color="text.secondary" component="div" mb={1.25}>Dibuat otomatis berstatus Disetujui; akuntan yang memposting.</Typography>
              <JournalPreview journals={journals} />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1.25}>
                <Typography variant="subtitle2">Kesiapan diajukan</Typography>
                <Typography variant="caption" color={blocking ? "error.main" : "text.secondary"}>
                  {blocking ? `${blocking} penghalang` : pending ? `${pending} belum diisi` : proofCount ? "Siap diajukan" : "Bukti menyusul"}
                </Typography>
              </Stack>
              <ReadinessList items={checklist} />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              {generalError ? <Alert severity="error" sx={{ mb: 1.5 }}>{generalError.message}</Alert> : null}
              {fieldErrorCount ? <Typography variant="caption" color="error.main" component="div" mb={1}>Periksa {fieldErrorCount} isian yang ditandai merah.</Typography> : null}
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={!allowed || saving} data-testid="trf-save">
                {saving ? (proofs.length ? "Menyimpan & mengunggah…" : "Menyimpan…") : proofs.length ? `Simpan Draf + ${proofs.length} Bukti` : "Simpan Draf"}
              </Button>
              <Typography variant="caption" color="text.secondary" component="div" textAlign="center" mt={1}>
                Saldo kasir belum berubah sampai draf diajukan dari halaman detail.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
