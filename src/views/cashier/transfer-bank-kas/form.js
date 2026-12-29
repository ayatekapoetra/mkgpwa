"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Autocomplete, Box, Button, Checkbox, CircularProgress, FormControlLabel, Grid, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { usePublicBisnis } from "api/bisnis-unit";
import { saveTransferKasBank, uploadTransferKasBankAttachments, useTransferKasBankAccess, useTransferKasBankDetail, useTransferKasBankOptions } from "api/transfer-kasbank";
import { unitsForNewDocument } from "utils/business-unit-policy";
import ProofPicker, { PROOF_MAX_FILES } from "./proof-picker";
import { BASE, DIRECTIONS, EMPTY_FORM, directionInactive, feeSide, formFromDoc, money, parseAmount, payloadFromForm, saldoEffect, switchDirection, walletLabel, walletRoles } from "./utils";

const byId = (rows, id) => (rows || []).find((r) => String(r.id) === String(id)) || null;
const coaLabel = (c) => `${c.alias || c.kode} — ${c.nama}`;
const keuCode = (w) => String(w?.keu_mapping?.keu_coa_code || "").trim();

function WalletOption({ wallet }) {
  return (
    <Stack>
      <Typography variant="body2">{wallet.name}{wallet.rekening ? ` · ${wallet.rekening}` : ""}</Typography>
      <Typography variant="caption" color={wallet.submittable ? "text.secondary" : "warning.main"}>
        Saldo kasir Rp {money(wallet.saldo)}{wallet.submittable ? "" : " · belum dipetakan di mkgkeu"}
      </Typography>
    </Stack>
  );
}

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
  const fieldError = (field) => errors.find((e) => e.field === field)?.message;
  const roles = walletRoles(values.direction);
  const walletRows = (type) => (type === "BANK" ? options?.banks : options?.kas) || [];
  const source = byId(walletRows(roles.source), values.source_id);
  const target = byId(walletRows(roles.target), values.target_id);
  const bankFeeSide = feeSide(values.direction);
  const fee = bankFeeSide ? parseAmount(values.fee_amount) : 0;
  const sameAccount = source && target && keuCode(source) && keuCode(source) === keuCode(target) ? keuCode(source) : null;
  const effect = useMemo(
    () => saldoEffect({ direction: values.direction, amount: values.amount, fee: values.fee_amount, inTransit: values.in_transit }),
    [values.direction, values.amount, values.fee_amount, values.in_transit]
  );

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
  const walletSelect = (side) => {
    const type = roles[side];
    const field = `${side}_id`;
    const rows = walletRows(type);
    // Arah sejenis (Bank→Bank / Kas→Kas): dompet yang sudah dipilih di sisi lain tidak bisa dipilih lagi.
    const otherId = roles.source === roles.target ? values[side === "source" ? "target_id" : "source_id"] : "";
    const label = roles.source === roles.target ? walletLabel(values.direction, side) : type === "BANK" ? "Rekening bank" : "Kas";
    return (
      <TextField select fullWidth size="small" label={`${side === "source" ? "Dari" : "Ke"}: ${label} *`} value={values[field]} onChange={set(field)} disabled={!values.bisnis_id}
        error={Boolean(fieldError(field))} helperText={fieldError(field) || (!values.bisnis_id ? "Pilih bisnis unit dulu" : undefined)}
        SelectProps={{ renderValue: (v) => byId(rows, v)?.name || "" }} inputProps={{ "data-testid": `trf-${field}` }}>
        {rows.map((w) => <MenuItem key={w.id} value={String(w.id)} disabled={String(w.id) === String(otherId)}><WalletOption wallet={w} /></MenuItem>)}
      </TextField>
    );
  };

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${doc?.kode || "draf"}` : "Catat Transfer Bank-Kas"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Transfer Bank-Kas", to: BASE }, { title: id ? "Ubah" : "Buat" }]} />
      <MainCard title={<BtnBack href={id ? `${BASE}/${id}` : BASE} />}>
        {!allowed ? <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki hak membuat/mengubah transfer bank-kas.</Alert> : null}
        <Grid container spacing={2} mb={3}>
          <Grid item xs={12} lg={9}>
            <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={values.direction}
              onChange={(_, v) => v && setValues((prev) => switchDirection(prev, v))} sx={{ flexWrap: { xs: "wrap", md: "nowrap" } }}>
              {DIRECTIONS.map((d) => {
                // be melaporkan arah aktif (Bank→Bank / Kas→Kas butuh DDL); arah yang sedang dipakai draf tetap tampil.
                const inactive = directionInactive(options, d.value, values.direction);
                return (
                  <ToggleButton key={d.value} value={d.value} disabled={inactive} data-testid={`trf-dir-${d.value}`} sx={{ flexDirection: "column", lineHeight: 1.2, py: 0.75, flex: { xs: "1 1 50%", md: "1 1 0" } }}>
                    <Typography variant="subtitle2">{d.label}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ textTransform: "none" }}>{inactive ? "Belum aktif" : d.hint}</Typography>
                  </ToggleButton>
                );
              })}
            </ToggleButtonGroup>
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Bisnis unit *" value={values.bisnis_id} disabled={Boolean(id)} error={Boolean(fieldError("bisnis_id"))} helperText={fieldError("bisnis_id")}
              onChange={(e) => setValues((prev) => ({ ...prev, bisnis_id: e.target.value, source_id: "", target_id: "", cabang_id: "", fee_coa_id: "", transit_coa_id: "" }))}>
              {unitsForNewDocument(units, values.bisnis_id).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth size="small" type="date" label="Tanggal transfer *" InputLabelProps={{ shrink: true }} value={values.out_date} onChange={set("out_date")}
              error={Boolean(fieldError("out_date"))} helperText={fieldError("out_date")} />
          </Grid>

          <Grid item xs={12} md={6}>{walletSelect("source")}</Grid>
          <Grid item xs={12} md={6}>{walletSelect("target")}</Grid>

          <Grid item xs={12} md={4}>
            <TextField fullWidth size="small" label="Nominal transfer *" value={values.amount} onChange={set("amount")} error={Boolean(fieldError("amount"))}
              helperText={fieldError("amount") || (parseAmount(values.amount) > 0 ? `Rp ${money(parseAmount(values.amount))}` : undefined)} inputProps={{ inputMode: "decimal", "data-testid": "trf-amount" }} />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth size="small" label="Biaya admin bank" value={bankFeeSide ? values.fee_amount : ""} onChange={set("fee_amount")} error={Boolean(fieldError("fee_amount"))} disabled={!bankFeeSide}
              helperText={fieldError("fee_amount") || (bankFeeSide ? `Dibebankan ke rekening bank ${bankFeeSide === "SOURCE" ? "sumber" : "tujuan"}` : "Kas → Kas tanpa biaya admin bank")}
              inputProps={{ inputMode: "decimal", "data-testid": "trf-fee" }} />
          </Grid>
          <Grid item xs={12} md={5}>
            <Autocomplete size="small" options={options?.fee_coas || []} value={byId(options?.fee_coas, values.fee_coa_id)} getOptionLabel={coaLabel}
              isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setValues((prev) => ({ ...prev, fee_coa_id: c ? String(c.id) : "" }))}
              disabled={!values.bisnis_id || fee <= 0}
              renderInput={(p) => <TextField {...p} label={fee > 0 ? "Akun biaya admin *" : "Akun biaya admin"} error={Boolean(fieldError("fee_coa_id"))} helperText={fieldError("fee_coa_id") || (fee > 0 ? undefined : "Isi biaya admin untuk memilih akun")} />} />
          </Grid>

          <Grid item xs={12} md={4}>
            <FormControlLabel control={<Checkbox checked={values.in_transit} onChange={(e) => setValues((prev) => ({ ...prev, in_transit: e.target.checked }))} inputProps={{ "data-testid": "trf-in-transit" }} />}
              label={<Stack><Typography variant="body2">Dana dalam perjalanan</Typography><Typography variant="caption" color="text.secondary">Dana diterima di tanggal lain (Konfirmasi Diterima)</Typography></Stack>} />
          </Grid>
          <Grid item xs={12} md={8}>
            {values.in_transit ? (
              <Autocomplete size="small" options={options?.transit_coas || []} value={byId(options?.transit_coas, values.transit_coa_id)} getOptionLabel={coaLabel}
                isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setValues((prev) => ({ ...prev, transit_coa_id: c ? String(c.id) : "" }))}
                disabled={!values.bisnis_id} noOptionsText="Belum ada akun aset (non kas/bank) yang punya kode akun KEU"
                renderInput={(p) => <TextField {...p} label="Akun dana dalam perjalanan *" error={Boolean(fieldError("transit_coa_id"))} helperText={fieldError("transit_coa_id") || "Akun aset perantara, mis. Kas dalam Perjalanan"} />} />
            ) : null}
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Cabang" value={values.cabang_id} onChange={set("cabang_id")} disabled={!values.bisnis_id} error={Boolean(fieldError("cabang_id"))} helperText={fieldError("cabang_id")}>
              <MenuItem value="">—</MenuItem>
              {(options?.cabang || []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nama}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth size="small" label="No. referensi / bukti bank" value={values.reference} onChange={set("reference")} inputProps={{ maxLength: 100 }} />
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField fullWidth size="small" label="Uraian *" value={values.uraian} onChange={set("uraian")} inputProps={{ maxLength: 200 }} error={Boolean(fieldError("uraian"))} helperText={fieldError("uraian")} />
          </Grid>
        </Grid>

        {source && target && parseAmount(values.amount) > 0 ? (
          <Alert severity="info" sx={{ mt: 2 }} data-testid="trf-effect">
            <Typography variant="body2" fontWeight={600}>Efek saldo kasir saat diajukan</Typography>
            <Typography variant="body2">• {source.name}: −Rp {money(effect.sourceOut)}{effect.feeSide === "SOURCE" ? ` (termasuk biaya admin Rp ${money(fee)})` : ""}</Typography>
            <Typography variant="body2">
              • {target.name}: +Rp {money(effect.targetIn)}{effect.feeSide === "TARGET" ? ` (setelah biaya admin Rp ${money(fee)})` : ""}
              {effect.deferred ? " — saat Konfirmasi Diterima" : ""}
            </Typography>
          </Alert>
        ) : null}
        {source && effect.sourceOut > 0 && Number(source.saldo) < effect.sourceOut ? (
          <Alert severity="warning" sx={{ mt: 1 }}>Saldo kasir {source.name} (Rp {money(source.saldo)}) lebih kecil dari dana keluar. Tetap bisa disimpan dan diajukan.</Alert>
        ) : null}
        {[["source", source], ["target", target]].filter(([, w]) => w && !w.submittable).map(([side, w]) => (
          <Alert key={side} severity="warning" sx={{ mt: 1 }}>{w.name} belum dipetakan di mkgkeu — draf bisa disimpan, tetapi belum bisa diajukan.</Alert>
        ))}
        {sameAccount ? (
          <Alert severity="warning" sx={{ mt: 1 }} data-testid="trf-same-account">
            {source.name} dan {target.name} dipetakan ke akun mkgkeu yang sama ({sameAccount}) — transfer tidak berpengaruh pada pembukuan. Draf bisa disimpan, tetapi baru bisa diajukan setelah akunting memisahkan akunnya.
          </Alert>
        ) : null}
        <Stack spacing={1} mt={3}>
          <Typography variant="subtitle1">Bukti transfer / slip setoran</Typography>
          {id && doc?.files?.length ? (
            <Typography variant="caption" color="text.secondary">Sudah ada {doc.files.length} lampiran tersimpan (kelola di halaman detail). File di bawah akan ditambahkan.</Typography>
          ) : (
            <Typography variant="caption" color="text.secondary">Wajib ada sebelum transfer diajukan. Bisa juga dilampirkan nanti di halaman detail.</Typography>
          )}
          <ProofPicker files={proofs} onChange={setProofs} disabled={!allowed || saving} room={Math.max(0, PROOF_MAX_FILES - (doc?.files?.length || 0))} />
        </Stack>

        {errors.length && !errors.some((e) => e.field) ? <Alert severity="error" sx={{ mt: 2 }}>{errors[0].message}</Alert> : null}

        <Stack direction="row" justifyContent="flex-end" spacing={1.5} mt={3}>
          <Button variant="contained" onClick={submit} disabled={!allowed || saving} data-testid="trf-save">{saving ? (proofs.length ? "Menyimpan & mengunggah…" : "Menyimpan…") : proofs.length ? `Simpan Draf + ${proofs.length} Bukti` : "Simpan Draf"}</Button>
        </Stack>
      </MainCard>
    </>
  );
}
