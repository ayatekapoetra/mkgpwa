"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, AlertTitle, Box, Button, ButtonBase, CircularProgress, Divider, Grid, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { Add, EmptyWallet } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { usePublicBisnis } from "api/bisnis-unit";
import { savePettyCash, uploadPettyCashAttachments, usePettyCashAccess, usePettyCashDetail, usePettyCashOptions } from "api/petty-cash";
import { unitsForNewDocument } from "utils/business-unit-policy";
import PdDivisionField from "views/accounting/pengajuan-dana/division-field";
import ProofPicker, { PROOF_MAX_FILES } from "views/cashier/transfer-bank-kas/proof-picker";
import { JournalPreview, MONO, ReadinessList, Section, SummaryRow } from "views/cashier/transfer-bank-kas/form-parts";
import { terbilang } from "views/cashier/transfer-bank-kas/utils";
import { ExpenseLine, KasSlot, SaldoMeter } from "./parts";
import {
  MAX_LINES,
  URAIAN_MAX,
  balanceStatus,
  emptyLine,
  formatDate,
  formFromDoc,
  journalPreview,
  lineSubtotal,
  money,
  payloadFromForm,
  readiness,
  today
} from "./utils";

const EMPTY = { bisnis_id: "", kas_id: "", cabang_id: "", division_code: "", trx_date: today(), penerima: "", uraian: "", lines: [emptyLine()] };
const BASE = "/petty-cash-expenses";

/** PRD-KEU-ENT-001 §18 — form buat/ubah draf Petty Cash Expenses. */
export default function PettyCashForm() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { permissions } = usePettyCashAccess();
  const { doc, loading: docLoading } = usePettyCashDetail(id);
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [notas, setNotas] = useState([]);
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
  const savedNotas = doc?.files?.length || 0;
  const notaCount = savedNotas + notas.length;
  const coaById = (cid) => coaOptions.find((c) => String(c.id) === String(cid)) || null;
  const journals = journalPreview({
    lines: values.lines.map((l) => {
      const c = coaById(l.coa_id);
      return { code: c ? c.alias || c.kode : "—", name: c?.nama, amount: lineSubtotal(l) };
    }),
    // Kas belum dipetakan: keu_coa_code hanya usulan master kas, belum tentu akun jurnalnya.
    kas: kas ? { code: (kas.submittable && String(kas.keu_mapping?.keu_coa_code || "").trim()) || "—", name: kas.name } : undefined
  });
  const checklist = readiness({ values, kas, total, notaCount });
  const blocking = checklist.filter((c) => c.state === "error").length;
  const pending = checklist.filter((c) => c.state === "todo" && c.key !== "nota").length;

  const submit = async () => {
    setSaving(true);
    setErrors([]);
    try {
      const body = payloadFromForm(values);
      if (id) body.expected_revision = doc?.revision;
      const { rows } = await savePettyCash(id, body);
      const docId = rows?.id || id;
      const kode = rows?.kode || doc?.kode || "";
      // Nota diunggah setelah draf ada (endpoint lampiran butuh id). Gagal unggah tidak membatalkan draf.
      let uploadError = null;
      if (notas.length && docId) {
        try {
          await uploadPettyCashAttachments(docId, notas);
        } catch (err) {
          uploadError = err;
        }
      }
      if (uploadError) {
        openNotification({ open: true, title: "Nota belum terunggah", message: `Draf ${kode} tersimpan, tetapi foto nota gagal diunggah: ${uploadError.message}. Unggah ulang di halaman detail.`, alert: { color: "warning" } });
      } else {
        const note = notas.length ? ` dengan ${notas.length} foto nota` : "";
        openNotification({ open: true, title: "Berhasil", message: `Draf ${kode} tersimpan${note}. ${notaCount ? "Periksa lalu Ajukan." : "Lampirkan foto nota lalu Ajukan."}`, alert: { color: "success" } });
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
  if (id && doc && doc.status !== "DRAFT") return <Alert severity="warning">Hanya dokumen Draft yang dapat diubah.</Alert>;
  const allowed = id ? permissions.can_update : permissions.can_create;
  const generalError = errors.find((e) => !e.field && !e.line_no);
  const fieldErrorCount = errors.filter((e) => e.field || e.line_no).length;

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${doc?.kode || "draf"}` : "Catat Pengeluaran Kas Kecil"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Petty Cash Expenses", to: BASE }, { title: id ? "Ubah" : "Buat" }]} />
      {!allowed ? <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki hak membuat/mengubah pengeluaran kas kecil.</Alert> : null}
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={id ? `${BASE}/${id}` : BASE} />}
            secondary={<Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>{id ? <Box component="span" sx={{ fontFamily: MONO }}>{doc?.kode}</Box> : "Draf baru"} · belum diajukan</Typography>}>
            <Section step={1} title="Bisnis unit & tanggal">
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField select fullWidth size="small" label="Bisnis unit *" value={values.bisnis_id} error={Boolean(fieldError("bisnis_id"))} helperText={fieldError("bisnis_id")}
                    onChange={(e) => setValues((prev) => ({ ...prev, bisnis_id: e.target.value, kas_id: "", cabang_id: "", division_code: "", lines: prev.lines.map((l) => ({ ...l, coa_id: "" })) }))}>
                    {unitsForNewDocument(units, values.bisnis_id).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <PdDivisionField bisnisId={values.bisnis_id} value={values.division_code} error={fieldError("division_code")} touched={Boolean(values.bisnis_id)} setFieldValue={setDivisionValue} size="small" compact />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" type="date" label="Tanggal pengeluaran *" InputLabelProps={{ shrink: true }} value={values.trx_date} onChange={set("trx_date")}
                    error={Boolean(fieldError("trx_date"))} helperText={fieldError("trx_date")} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth size="small" label="Cabang" value={values.cabang_id} onChange={set("cabang_id")} disabled={!values.bisnis_id}
                    InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="">Tanpa cabang</MenuItem>
                    {(options?.cabang || []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nama}</MenuItem>)}
                  </TextField>
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={2} title="Kas kecil" description="Saldo tersedia = saldo mkgkeu dikurangi pengajuan lain yang belum diterima akuntansi.">
              <KasSlot rows={options?.kas || []} value={kas} onChange={(v) => setValues((prev) => ({ ...prev, kas_id: v }))} disabled={!values.bisnis_id} error={fieldError("kas_id")} />
            </Section>
            <Divider />

            <Section step={3} title="Keterangan">
              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <TextField fullWidth size="small" multiline minRows={2} label="Uraian *" value={values.uraian} onChange={set("uraian")} inputProps={{ maxLength: URAIAN_MAX }}
                    error={Boolean(fieldError("uraian"))} helperText={fieldError("uraian") || `${String(values.uraian || "").length}/${URAIAN_MAX} · tampil di jurnal mkgkeu`} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField fullWidth size="small" label="Penerima / toko" value={values.penerima} onChange={set("penerima")} inputProps={{ maxLength: 150 }} helperText="Opsional" />
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={4} title="Rincian biaya" description="Satu baris per jenis biaya. Subtotal = qty × harga; setiap baris menjadi satu baris debit di jurnal."
              action={<Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap", mt: "3px" }}>{values.lines.length}/{MAX_LINES} baris</Typography>}>
              {fieldError("lines") ? <Alert severity="error" sx={{ mb: 1.5 }}>{fieldError("lines")}</Alert> : null}
              <Stack spacing={1.25}>
                {values.lines.map((line, i) => (
                  <ExpenseLine key={i} index={i} line={line} coaOptions={coaOptions} satuanOptions={satuanOptions} disabled={!values.bisnis_id}
                    canRemove={values.lines.length > 1} onChange={(patch) => setLine(i, patch)} err={(field) => lineError(i + 1, field)}
                    onRemove={() => setValues((prev) => ({ ...prev, lines: prev.lines.filter((_, idx) => idx !== i) }))} />
                ))}
                <ButtonBase onClick={() => setValues((prev) => ({ ...prev, lines: [...prev.lines, emptyLine()] }))} disabled={values.lines.length >= MAX_LINES} data-testid="pcx-add-line"
                  sx={{ borderRadius: 1.5, border: "1.5px dashed", borderColor: "divider", color: "text.secondary", py: 1.25, gap: 0.75, typography: "body2", fontWeight: 600,
                    "&:hover": { borderColor: "primary.main", color: "primary.main" }, "&.Mui-disabled": { opacity: 0.5 } }}>
                  <Add size={18} /> Tambah baris
                </ButtonBase>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} mt={2} sx={{ px: 1.75, py: 1.5, borderRadius: 1.5, bgcolor: "action.hover" }}>
                <Box minWidth={0}>
                  <Typography variant="subtitle2">Total pengeluaran</Typography>
                  <Typography variant="caption" color="text.secondary" component="div">{terbilang(total) || "Terisi otomatis dari rincian"}</Typography>
                </Box>
                <Typography variant="h5" data-testid="pcx-total" color={saldoCheck.insufficient ? "error.main" : "text.primary"} sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>Rp {money(total)}</Typography>
              </Stack>
              {saldoCheck.insufficient ? (
                <Alert severity="error" sx={{ mt: 1.5 }} data-testid="pcx-saldo-error">
                  <AlertTitle>Total pengeluaran melebihi saldo kas kecil</AlertTitle>
                  Total Rp {money(total)}, saldo tersedia Rp {money(saldoCheck.available)}, <b>kurang Rp {money(saldoCheck.shortfall)}</b>.
                  {saldoCheck.inFlight > 0 ? ` Saldo sudah dikurangi Rp ${money(saldoCheck.inFlight)} pengeluaran lain yang sudah diajukan tetapi belum diterima akuntansi.` : ""}
                  {" "}Draf tetap bisa disimpan, tetapi <b>tidak bisa diajukan</b> sampai kas kecil diisi lewat Cashier › Transfer Bank-Kas.
                </Alert>
              ) : null}
            </Section>
            <Divider />

            <Section step={5} title="Foto nota"
              description={savedNotas ? `Sudah ada ${savedNotas} nota tersimpan (kelola di halaman detail). File di bawah akan ditambahkan.` : "Wajib ada sebelum diajukan. Bisa juga dilampirkan nanti di halaman detail."}>
              <ProofPicker files={notas} onChange={setNotas} disabled={!allowed || saving} room={Math.max(0, PROOF_MAX_FILES - savedNotas)}
                prompt="Klik atau seret foto nota / kuitansi ke sini" testIdPrefix="pcx" />
            </Section>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
            <Box sx={{ px: 2.5, pt: 2.25, pb: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1.75} spacing={1}>
                <Typography variant="subtitle1">Ringkasan</Typography>
                <Typography variant="caption" color="text.secondary" noWrap>{formatDate(values.trx_date)}</Typography>
              </Stack>
              <Stack direction="row" spacing={1.25} alignItems="center" mb={2}>
                <Box sx={{ width: 30, height: 30, borderRadius: 1, display: "grid", placeItems: "center", flexShrink: 0, border: "1px solid", borderColor: "divider", color: kas ? "text.primary" : "text.disabled" }}>
                  <EmptyWallet size={16} />
                </Box>
                <Box minWidth={0}>
                  <Typography variant="body2" fontWeight={600} noWrap color={kas ? "text.primary" : "text.disabled"}>{kas?.name || "Pilih kas kecil"}</Typography>
                  <Typography variant="caption" color="text.secondary" component="div" noWrap>{values.penerima ? `Dibayar ke ${values.penerima}` : "Penerima belum diisi"}</Typography>
                </Box>
              </Stack>
              <SaldoMeter kas={kas} total={total} />
              <Stack spacing={0.75} mt={2}>
                <SummaryRow label="Baris rincian" value={`${values.lines.length} baris`} muted />
                <SummaryRow label="Total pengeluaran" value={total > 0 ? `Rp ${money(total)}` : null} strong />
              </Stack>
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Typography variant="subtitle2" mb={0.25}>Perkiraan jurnal mkgkeu</Typography>
              <Typography variant="caption" color="text.secondary" component="div" mb={1.25}>Dibuat otomatis berstatus Disetujui saat diajukan; akuntan yang memposting.</Typography>
              <JournalPreview journals={journals} emptyText="Tampil setelah rincian biaya diisi." />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1.25}>
                <Typography variant="subtitle2">Kesiapan diajukan</Typography>
                <Typography variant="caption" color={blocking ? "error.main" : "text.secondary"}>
                  {blocking ? `${blocking} penghalang` : pending ? `${pending} belum diisi` : notaCount ? "Siap diajukan" : "Nota menyusul"}
                </Typography>
              </Stack>
              <ReadinessList items={checklist} testIdFor={(key) => `pcx-ready-${key}`} />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              {generalError ? <Alert severity="error" sx={{ mb: 1.5 }}>{generalError.message}</Alert> : null}
              {fieldErrorCount ? <Typography variant="caption" color="error.main" component="div" mb={1}>Periksa {fieldErrorCount} isian yang ditandai merah.</Typography> : null}
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={!allowed || saving} data-testid="pcx-save">
                {saving ? (notas.length ? "Menyimpan & mengunggah…" : "Menyimpan…") : notas.length ? `Simpan Draf + ${notas.length} Nota` : "Simpan Draf"}
              </Button>
              <Typography variant="caption" color="text.secondary" component="div" textAlign="center" mt={1}>
                Saldo kas kecil belum berubah sampai draf diajukan dari halaman detail.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
