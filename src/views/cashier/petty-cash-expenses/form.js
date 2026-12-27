"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, AlertTitle, Autocomplete, Box, Button, CircularProgress, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { Add, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { usePublicBisnis } from "api/bisnis-unit";
import { savePettyCash, usePettyCashAccess, usePettyCashDetail, usePettyCashOptions } from "api/petty-cash";
import { unitsForNewDocument } from "utils/business-unit-policy";
import PdDivisionField from "views/accounting/pengajuan-dana/division-field";
import { balanceStatus, emptyLine, formFromDoc, lineSubtotal, money, payloadFromForm, saldoAvailable, today } from "./utils";

const EMPTY = { bisnis_id: "", kas_id: "", cabang_id: "", division_code: "", trx_date: today(), penerima: "", uraian: "", lines: [emptyLine()] };

/** PRD-KEU-ENT-001 §18 — form buat/ubah draf Petty Cash Expenses. */
export default function PettyCashForm() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { permissions } = usePettyCashAccess();
  const { doc, loading: docLoading } = usePettyCashDetail(id);
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const loadedRef = useRef(false);
  const { bisnisUnit } = usePublicBisnis();
  const units = Array.isArray(bisnisUnit) ? bisnisUnit : bisnisUnit?.rows || [];
  const { options } = usePettyCashOptions(values.bisnis_id);

  useEffect(() => {
    if (id && doc && !loadedRef.current) {
      loadedRef.current = true;
      setValues(formFromDoc(doc));
    }
  }, [id, doc]);

  const set = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));
  const setDivisionValue = useCallback((name, value) => setValues((prev) => (prev[name] === value ? prev : { ...prev, [name]: value })), []);
  const setLine = (i, patch) => setValues((prev) => ({ ...prev, lines: prev.lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));
  const total = useMemo(() => values.lines.reduce((s, l) => s + lineSubtotal(l), 0), [values.lines]);
  // Pilihan satuan dari sys_options (group satuan) lewat be /petty-cash-expenses/options.
  const satuanOptions = options?.satuan || [];
  const kas = (options?.kas || []).find((k) => String(k.id) === String(values.kas_id)) || null;
  const coaOptions = options?.coas || [];
  const saldoCheck = balanceStatus(kas, total);
  const fieldError = (field) => errors.find((e) => e.field === field && !e.line_no)?.message;
  const lineError = (lineNo, field) => errors.filter((e) => e.line_no === lineNo && (!field || e.field === field)).map((e) => e.message).join("; ");

  const submit = async () => {
    setSaving(true);
    setErrors([]);
    try {
      const body = payloadFromForm(values);
      if (id) body.expected_revision = doc?.revision;
      const { rows } = await savePettyCash(id, body);
      openNotification({ open: true, title: "Berhasil", message: `Draf ${rows?.kode || ""} tersimpan. Lampirkan foto nota lalu Ajukan.`, alert: { color: "success" } });
      router.push(`/petty-cash-expenses/${rows?.id || id}`);
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [{ code: err.code, message: err.message }]);
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setSaving(false);
    }
  };

  if (id && docLoading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (id && doc && doc.status !== "DRAFT") return <Alert severity="warning">Hanya dokumen Draft yang dapat diubah.</Alert>;
  const allowed = id ? permissions.can_update : permissions.can_create;

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${doc?.kode || "draf"}` : "Catat Pengeluaran Kas Kecil"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Petty Cash Expenses", to: "/petty-cash-expenses" }, { title: id ? "Ubah" : "Buat" }]} />
      <MainCard title={<BtnBack href={id ? `/petty-cash-expenses/${id}` : "/petty-cash-expenses"} />}>
        {!allowed ? <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki hak membuat/mengubah pengeluaran kas kecil.</Alert> : null}
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Bisnis unit *" value={values.bisnis_id} error={Boolean(fieldError("bisnis_id"))} helperText={fieldError("bisnis_id")}
              onChange={(e) => setValues((prev) => ({ ...prev, bisnis_id: e.target.value, kas_id: "", cabang_id: "", division_code: "", lines: prev.lines.map((l) => ({ ...l, coa_id: "" })) }))}>
              {unitsForNewDocument(units, values.bisnis_id).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <PdDivisionField bisnisId={values.bisnis_id} value={values.division_code} error={fieldError("division_code")} touched={Boolean(values.bisnis_id)} setFieldValue={setDivisionValue} size="small" compact />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Kas kecil *" value={values.kas_id} onChange={set("kas_id")} disabled={!values.bisnis_id}
              error={Boolean(fieldError("kas_id"))}
              helperText={fieldError("kas_id") || (kas?.saldo ? `Saldo tersedia: Rp ${money(saldoAvailable(kas.saldo))}` : kas && !kas.submittable ? "Kas belum dipetakan di mkgkeu — belum bisa diajukan" : undefined)}>
              {(options?.kas || []).map((k) => (
                <MenuItem key={k.id} value={String(k.id)}>
                  {k.name}{k.saldo ? ` — saldo Rp ${money(saldoAvailable(k.saldo))}` : ""}{k.submittable ? "" : " (belum dipetakan)"}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField fullWidth size="small" type="date" label="Tanggal *" InputLabelProps={{ shrink: true }} value={values.trx_date} onChange={set("trx_date")} error={Boolean(fieldError("trx_date"))} helperText={fieldError("trx_date")} />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Cabang" value={values.cabang_id} onChange={set("cabang_id")} disabled={!values.bisnis_id}>
              <MenuItem value="">—</MenuItem>
              {(options?.cabang || []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nama}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth size="small" label="Penerima / toko" value={values.penerima} onChange={set("penerima")} inputProps={{ maxLength: 150 }} />
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField fullWidth size="small" label="Uraian *" value={values.uraian} onChange={set("uraian")} inputProps={{ maxLength: 500 }} error={Boolean(fieldError("uraian"))} helperText={fieldError("uraian")} />
          </Grid>
        </Grid>

        <Typography variant="subtitle1" mt={3} mb={1}>Rincian biaya</Typography>
        {fieldError("lines") ? <Alert severity="error" sx={{ mb: 1 }}>{fieldError("lines")}</Alert> : null}
        <Stack spacing={1.5}>
          {values.lines.map((line, i) => {
            const coa = coaOptions.find((c) => String(c.id) === String(line.coa_id)) || null;
            const err = (field) => lineError(i + 1, field);
            return (
              <Grid container spacing={1.5} key={i} alignItems="flex-start" data-testid={`pcx-line-${i}`}>
                <Grid item xs={12} md={3.5}>
                  <Autocomplete size="small" options={coaOptions} value={coa} getOptionLabel={(c) => `${c.alias || c.kode} — ${c.nama}`}
                    isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setLine(i, { coa_id: c ? String(c.id) : "" })}
                    renderInput={(p) => <TextField {...p} label="Akun beban *" error={Boolean(err("coa_id"))} helperText={err("coa_id") || undefined} />} disabled={!values.bisnis_id} />
                </Grid>
                <Grid item xs={12} md={2.5}>
                  <TextField fullWidth size="small" label="Keterangan" value={line.uraian} onChange={(e) => setLine(i, { uraian: e.target.value })} inputProps={{ maxLength: 255 }} />
                </Grid>
                <Grid item xs={4} md={1}>
                  <TextField fullWidth size="small" label="Qty *" value={line.qty} onChange={(e) => setLine(i, { qty: e.target.value })}
                    error={Boolean(err("qty"))} helperText={err("qty") ? "Qty > 0" : undefined} inputProps={{ inputMode: "decimal", "data-testid": `pcx-qty-${i}` }} />
                </Grid>
                <Grid item xs={8} md={1.5}>
                  <TextField select fullWidth size="small" label="Satuan *" value={satuanOptions.some((o) => o.nilai === line.satuan) ? line.satuan : ""}
                    onChange={(e) => setLine(i, { satuan: e.target.value })} disabled={!satuanOptions.length}
                    error={Boolean(err("satuan"))} helperText={err("satuan") ? "Pilih satuan" : undefined} inputProps={{ "data-testid": `pcx-satuan-${i}` }}>
                    {satuanOptions.map((o) => <MenuItem key={o.nilai} value={o.nilai}>{o.teks}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={6} md={1.75}>
                  <TextField fullWidth size="small" label="Harga *" value={line.harga} onChange={(e) => setLine(i, { harga: e.target.value })}
                    error={Boolean(err("harga"))} helperText={err("harga") ? "Harga > 0" : undefined} inputProps={{ inputMode: "decimal", "data-testid": `pcx-harga-${i}` }} />
                </Grid>
                <Grid item xs={5} md={1.25}>
                  <TextField fullWidth size="small" label="Subtotal" value={money(lineSubtotal(line))} InputProps={{ readOnly: true }}
                    inputProps={{ style: { textAlign: "right" }, "data-testid": `pcx-subtotal-${i}` }} sx={{ "& .MuiInputBase-root": { bgcolor: "action.hover" } }} />
                </Grid>
                <Grid item xs={1} md={0.5}>
                  <Tooltip title="Hapus baris">
                    <span>
                      <IconButton color="error" disabled={values.lines.length === 1} onClick={() => setValues((prev) => ({ ...prev, lines: prev.lines.filter((_, idx) => idx !== i) }))}><Trash size={18} /></IconButton>
                    </span>
                  </Tooltip>
                </Grid>
              </Grid>
            );
          })}
        </Stack>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mt={1.5}>
          <Button startIcon={<Add />} onClick={() => setValues((prev) => ({ ...prev, lines: [...prev.lines, emptyLine()] }))} disabled={values.lines.length >= 50}>Tambah baris</Button>
          <Typography variant="h5" data-testid="pcx-total" color={saldoCheck.insufficient ? "error.main" : undefined}>Total Rp {money(total)}</Typography>
        </Stack>
        {saldoCheck.insufficient ? (
          <Alert severity="error" sx={{ mt: 2 }} data-testid="pcx-saldo-error">
            <AlertTitle>Total pengeluaran melebihi saldo kas kecil</AlertTitle>
            Total Rp {money(total)}, saldo tersedia Rp {money(saldoCheck.available)}, <b>kurang Rp {money(saldoCheck.shortfall)}</b>.
            {saldoCheck.inFlight > 0 ? ` Saldo sudah dikurangi Rp ${money(saldoCheck.inFlight)} pengeluaran lain yang sudah diajukan tetapi belum diterima akuntansi.` : ""}
            {" "}Draf tetap bisa disimpan, tetapi <b>tidak bisa diajukan</b> sampai kas kecil diisi lewat Cashier › Transfer Bank-Kas.
          </Alert>
        ) : kas && kas.submittable && !kas.saldo && total > 0 ? (
          <Alert severity="warning" sx={{ mt: 2 }}>Saldo kas kecil dari mkgkeu tidak terbaca saat ini. Pengajuan tetap bisa dilakukan tanpa pemeriksaan saldo.</Alert>
        ) : null}

        <Stack direction="row" justifyContent="flex-end" spacing={1.5} mt={3}>
          <Button variant="contained" onClick={submit} disabled={!allowed || saving} data-testid="pcx-save">{saving ? "Menyimpan…" : "Simpan Draf"}</Button>
        </Stack>
      </MainCard>
    </>
  );
}
