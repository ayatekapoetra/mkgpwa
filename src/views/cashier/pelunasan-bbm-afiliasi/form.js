"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Alert, Autocomplete, Box, Button, CircularProgress, Divider, Grid, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { refreshFuelSettlement, saveFuelSettlement, uploadFuelSettlementAttachments, useFuelSettlementAccess, useFuelSettlementDetail, useFuelSettlementOptions } from "api/pelunasan-bbm-afiliasi";
import { AmountInput, JournalPreview, MONO, ReadinessList, Section, SummaryRow, WalletSlot } from "../transfer-bank-kas/form-parts";
import ProofPicker, { PROOF_MAX_FILES } from "../transfer-bank-kas/proof-picker";
import { DebtLines, MethodPicker, RentPicker } from "./parts";
import { BASE, TITLE, allocateOldest, emptyForm, findPair, formFromDoc, formatDate, journalPreview, linesTotal, methodLabel, money, pairKey, parseAmount, payloadFromForm, readiness, rentPph, sum, unreadable } from "./utils";

const byId = (rows, id) => (rows || []).find((r) => String(r.id) === String(id)) || null;
const coaLabel = (c) => `${c.alias || c.kode} — ${c.nama}`;
const NARRATION_MAX = 500;
const readyTestId = (key) => `pba-ready-${key}`;

/** FUEL-ACC-001 §15 — form buat/ubah draf Pelunasan BBM Afiliasi. */
export default function PelunasanForm() {
  const router = useRouter();
  const { id } = useParams() || {};
  const query = useSearchParams();
  const { permissions, readiness: feature, loading: accessLoading } = useFuelSettlementAccess();
  const { doc, loading: docLoading, error: docError } = useFuelSettlementDetail(id);
  const [values, setValues] = useState(() => ({ ...emptyForm(), debtor_company: query?.get("debtor") || "", creditor_company: query?.get("creditor") || "" }));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [proofs, setProofs] = useState([]);
  const loadedRef = useRef(false);
  const { options, loading: optionsLoading, error: optionsError } = useFuelSettlementOptions(values.debtor_company, values.creditor_company, permissions.can_read);

  useEffect(() => {
    if (id && doc && !loadedRef.current) {
      loadedRef.current = true;
      setValues(formFromDoc(doc));
    }
  }, [id, doc]);

  // Isian diubah → pesan penolakan sebelumnya tidak berlaku lagi.
  useEffect(() => setErrors([]), [values]);

  const pairs = useMemo(() => options?.pairs || [], [options]);
  const pair = findPair(pairs, values);
  // Biasanya hanya ada satu pasangan PT (MKG → MTK): langsung dipilih.
  useEffect(() => {
    if (!id && pairs.length && !pair) {
      const first = pairs.find((p) => p.sisa > 0) || pairs[0];
      setValues((prev) => ({ ...prev, debtor_company: first.debtor_company, creditor_company: first.creditor_company }));
    }
  }, [id, pairs, pair]);

  const set = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));
  const setField = (field, value) => setValues((prev) => ({ ...prev, [field]: value }));
  const fieldError = (field) => errors.find((e) => e.field === field)?.message;

  const paid = values.method === "BAYAR";
  const { debtor_company: debtor, creditor_company: creditor } = values;
  const debtorBank = paid ? byId(options?.debtor_banks, values.debtor_bank_id) : null;
  const creditorBank = paid ? byId(options?.creditor_banks, values.creditor_bank_id) : null;
  const rents = options?.rent_invoices || [];
  const rent = paid ? null : rents.find((r) => r.faktur_id && String(r.faktur_id) === String(values.faktur_id)) || null;
  const feeCoas = useMemo(() => (options?.fee_coas || []).filter((c) => debtorBank && String(c.bisnis_id) === String(debtorBank.bisnis_id)), [options, debtorBank]);
  const feeCoa = byId(feeCoas, values.fee_coa_id);
  const total = linesTotal(values.lines);
  const fee = paid ? parseAmount(values.fee_amount) : 0;
  const pph = rentPph(rent, total);
  const proofCount = proofs.length + (doc?.files?.length || 0);
  const remaining = sum([pair?.sisa, -total]);
  const cashOut = sum([total, fee]);
  const journals = journalPreview({ method: values.method, debtor, creditor, amount: total, fee, pph, debtorBankName: debtorBank?.name, creditorBankName: creditorBank?.name, feeCoaName: feeCoa?.nama });
  const checklist = readiness({ values, pair, debtorBank, creditorBank, rent, proofCount });
  const blocking = checklist.filter((c) => c.state === "error").length;
  const pending = checklist.filter((c) => c.state === "todo" && c.key !== "proof").length;

  // Biaya admin diisi → sarankan akun beban bawaan (Beban Administrasi Bank) milik bisnis unit rekening pengirim.
  const defaultFeeCoa = debtorBank ? options?.default_fee_coas?.[debtorBank.bisnis_id] : null;
  useEffect(() => {
    if (fee > 0 && !values.fee_coa_id && defaultFeeCoa) setValues((prev) => ({ ...prev, fee_coa_id: String(defaultFeeCoa) }));
  }, [fee, values.fee_coa_id, defaultFeeCoa]);

  const pickBank = (side) => (value) => setValues((prev) => {
    const next = { ...prev, [`${side}_bank_id`]: value };
    const before = byId(options?.debtor_banks, prev.debtor_bank_id);
    const after = byId(options?.debtor_banks, value);
    // Akun biaya admin harus milik bisnis unit yang sama dengan rekening pengirim.
    if (side === "debtor" && String(before?.bisnis_id) !== String(after?.bisnis_id)) next.fee_coa_id = "";
    return next;
  });
  /** Pilih invoice sewa: bila nilai belum diisi, isi dari bulan terlama sampai batas invoice. */
  const pickRent = (value) => setValues((prev) => {
    const picked = rents.find((r) => String(r.faktur_id) === value);
    return { ...prev, faktur_id: value, lines: linesTotal(prev.lines) > 0 || !pair ? prev.lines : allocateOldest(pair.periods, picked?.max || 0) };
  });
  const fillAll = () => pair && setField("lines", allocateOldest(pair.periods, paid || !rent ? null : rent.max));

  const submit = async () => {
    const broken = [
      ...(Object.values(values.lines).some(unreadable) ? [{ field: "lines", message: "Ada nilai pelunasan yang tidak terbaca" }] : []),
      ...(paid && unreadable(values.fee_amount) ? [{ field: "fee_amount", message: "Nilai tidak terbaca" }] : [])
    ];
    if (broken.length) return setErrors(broken);
    setSaving(true);
    setErrors([]);
    try {
      const body = payloadFromForm(values);
      if (id) body.expected_revision = doc?.revision;
      const { rows } = await saveFuelSettlement(id, body);
      const docId = rows?.id || id;
      const kode = rows?.kode || doc?.kode || "";
      // Bukti diunggah setelah draf ada (endpoint lampiran butuh id). Gagal unggah tidak membatalkan draf.
      let uploadError = null;
      if (proofs.length && docId) {
        try {
          await uploadFuelSettlementAttachments(docId, proofs);
        } catch (err) {
          uploadError = err;
        }
      }
      await refreshFuelSettlement(docId);
      if (uploadError) {
        openNotification({ open: true, title: "Bukti belum terunggah", message: `Draf ${kode} tersimpan, tetapi bukti gagal diunggah: ${uploadError.message}. Unggah ulang di halaman detail.`, alert: { color: "warning" } });
      } else {
        openNotification({ open: true, title: "Berhasil", message: `Draf ${kode} tersimpan. ${paid && !proofCount ? "Lampirkan bukti transfer lalu Ajukan." : "Periksa lalu Ajukan."}`, alert: { color: "success" } });
      }
      router.push(`${BASE}/${docId}`);
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [{ code: err.code, message: err.message }]);
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setSaving(false);
    }
  };

  if (accessLoading || (id && docLoading) || (!options && optionsLoading)) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (id && (docError || !doc)) return <Alert severity="error">{docError?.message || "Pelunasan tidak ditemukan"}</Alert>;
  if (id && doc.status !== "DRAFT") return <Alert severity="warning">Hanya pelunasan Draft yang dapat diubah.</Alert>;
  const allowed = id ? permissions.can_update : permissions.can_create;
  if (!allowed) return <Alert severity="warning">Anda tidak memiliki hak {id ? "mengubah" : "membuat"} {TITLE}.</Alert>;
  if (optionsError) return <Alert severity="error">Gagal memuat pilihan form. {optionsError.message}</Alert>;
  if (feature && !feature.ready) return <Alert severity="info">{feature.message}</Alert>;
  if (!id && !pairs.length) return <Alert severity="info">Belum ada utang solar antar-PT. Utang muncul setelah akuntan memposting Proses HPP BBM di mkgkeu.</Alert>;

  const generalErrors = errors.filter((e) => !e.field);
  const fieldErrorCount = errors.filter((e) => e.field).length;

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${doc?.kode || "draf"}` : "Buat Pelunasan"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: TITLE, to: BASE }, { title: id ? "Ubah" : "Buat" }]} />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <MainCard content={false} title={<BtnBack href={id ? `${BASE}/${id}` : BASE} />}
            secondary={<Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>{id ? <Box component="span" sx={{ fontFamily: MONO }}>{doc?.kode}</Box> : "Draf baru"} · belum diajukan</Typography>}>
            <Section step={1} title="Cara pelunasan" description="Satu dokumen satu cara. Untuk gabungan, buat dua dokumen.">
              <MethodPicker value={values.method} onChange={(m) => setField("method", m)} />
            </Section>
            <Divider />

            <Section step={2} title="PT & tanggal">
              <Grid container spacing={2}>
                <Grid item xs={12} md={7}>
                  <TextField select fullWidth size="small" label="Yang berutang → pemilik solar *" value={pair ? pairKey(pair) : ""} disabled={Boolean(id)} error={Boolean(fieldError("debtor_company"))} helperText={fieldError("debtor_company")} InputLabelProps={{ shrink: true }}
                    onChange={(e) => { const p = pairs.find((x) => pairKey(x) === e.target.value); setValues((prev) => ({ ...emptyForm(), method: prev.method, settlement_date: prev.settlement_date, debtor_company: p.debtor_company, creditor_company: p.creditor_company })); }}>
                    {pairs.map((p) => <MenuItem key={pairKey(p)} value={pairKey(p)}>{p.debtor_name} → {p.creditor_name}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={5}>
                  <TextField fullWidth size="small" type="date" label="Tanggal pelunasan *" InputLabelProps={{ shrink: true }} value={values.settlement_date} onChange={set("settlement_date")}
                    error={Boolean(fieldError("settlement_date"))} helperText={fieldError("settlement_date") || (paid ? "Tanggal uang ditransfer" : "Tanggal pemotongan disepakati")} inputProps={{ "data-testid": "pba-date" }} />
                </Grid>
              </Grid>
            </Section>
            <Divider />

            {paid ? null : (
              <>
                <Section step={3} title="Invoice sewa yang dipotong" description="Hanya sewa yang sudah dicatat sebagai invoice di kedua PT dengan nomor yang sama.">
                  <RentPicker rents={rents} value={values.faktur_id} onChange={pickRent} error={fieldError("faktur_id")} />
                </Section>
                <Divider />
              </>
            )}

            <Section step={paid ? 3 : 4} title="Utang solar yang dilunasi" description="Boleh sebagian dan boleh beberapa bulan sekaligus."
              action={pair?.sisa > 0 ? <Button size="small" variant="outlined" onClick={fillAll} disabled={!paid && !rent} data-testid="pba-fill">{paid ? "Lunasi semua" : "Isi sampai batas invoice"}</Button> : null}>
              <DebtLines periods={pair?.periods || []} lines={values.lines} onChange={(period, v) => setValues((prev) => ({ ...prev, lines: { ...prev.lines, [period]: v } }))} />
              {errors.filter((e) => e.field === "lines").map((e) => <Typography key={e.message} variant="caption" color="error.main" component="div" mt={1}>{e.message}</Typography>)}
            </Section>
            <Divider />

            {paid ? (
              <>
                <Section step={4} title="Rekening" description="Pilih rekening sesuai bukti transfer.">
                  <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, alignItems: "stretch" }}>
                    <WalletSlot side="source" type="BANK" label={`Rekening ${debtor}`} rows={options?.debtor_banks || []} value={debtorBank} takenId="" onChange={pickBank("debtor")} disabled={!pair} error={fieldError("debtor_bank_id")} delta={-cashOut} testId="pba-debtor-bank" />
                    <WalletSlot side="target" type="BANK" label={`Rekening ${creditor}`} rows={options?.creditor_banks || []} value={creditorBank} takenId="" onChange={pickBank("creditor")} disabled={!pair} error={fieldError("creditor_bank_id")} delta={total} testId="pba-creditor-bank" />
                  </Box>
                  <Grid container spacing={2} mt={0.5}>
                    <Grid item xs={12} md={5}>
                      <AmountInput size="small" label="Biaya admin bank" value={values.fee_amount} onChange={(v) => setField("fee_amount", v)} error={fieldError("fee_amount") || (unreadable(values.fee_amount) ? "Nilai tidak terbaca" : undefined)} testId="pba-fee" helper={`Ditanggung ${debtor || "pengirim"}`} />
                    </Grid>
                    {fee > 0 ? (
                      <Grid item xs={12} md={7}>
                        <Box mt={{ md: 3.25 }}>
                          <Autocomplete size="small" options={feeCoas} value={feeCoa} getOptionLabel={coaLabel} isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)} onChange={(_, c) => setField("fee_coa_id", c ? String(c.id) : "")} disabled={!debtorBank}
                            renderInput={(p) => <TextField {...p} label="Akun biaya admin *" InputLabelProps={{ ...p.InputLabelProps, shrink: true }} error={Boolean(fieldError("fee_coa_id"))} helperText={fieldError("fee_coa_id") || (!debtorBank ? "Pilih rekening pengirim dulu" : null)} />} />
                        </Box>
                      </Grid>
                    ) : null}
                  </Grid>
                </Section>
                <Divider />
              </>
            ) : null}

            <Section step={5} title="Keterangan">
              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <TextField fullWidth size="small" multiline minRows={2} label="Catatan" value={values.narration} onChange={set("narration")} inputProps={{ maxLength: NARRATION_MAX }} error={Boolean(fieldError("narration"))} helperText={fieldError("narration") || "Opsional"} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField fullWidth size="small" label={paid ? "No. referensi bank" : "No. kesepakatan"} value={values.reference} onChange={set("reference")} inputProps={{ maxLength: 100 }} helperText="Opsional" />
                </Grid>
              </Grid>
            </Section>
            <Divider />

            <Section step={6} title={paid ? "Bukti transfer" : "Dokumen pendukung"}
              description={id && doc?.files?.length ? `Sudah ada ${doc.files.length} lampiran tersimpan (kelola di halaman detail). File di bawah akan ditambahkan.` : paid ? "Wajib ada sebelum diajukan. Bisa juga dilampirkan nanti di halaman detail." : "Opsional, misalnya kesepakatan potong sewa."}>
              <ProofPicker files={proofs} onChange={setProofs} disabled={saving} room={Math.max(0, PROOF_MAX_FILES - (doc?.files?.length || 0))} testIdPrefix="pba" prompt={paid ? "Klik atau seret bukti transfer ke sini" : "Klik atau seret dokumen ke sini"} />
            </Section>
          </MainCard>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ position: { lg: "sticky" }, top: { lg: 96 } }}>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
            <Box sx={{ px: 2.5, pt: 2.25, pb: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1.5}>
                <Typography variant="subtitle1">Ringkasan</Typography>
                <Typography variant="caption" color="text.secondary">{methodLabel(values.method)} · {formatDate(values.settlement_date)}</Typography>
              </Stack>
              <Stack spacing={0.75}>
                <SummaryRow label="Sisa utang solar" value={pair ? money(pair.sisa) : null} muted />
                <SummaryRow label="Dilunasi dokumen ini" value={total > 0 ? `Rp ${money(total)}` : null} strong />
                <SummaryRow label="Sisa sesudahnya" value={pair && total > 0 ? money(remaining) : null} muted />
                <Divider sx={{ my: "6px !important" }} />
                {paid ? (
                  <>
                    <SummaryRow label={`Keluar dari rekening ${debtor}`} value={total > 0 ? money(cashOut) : null} muted />
                    <SummaryRow label={`Masuk ke rekening ${creditor}`} value={total > 0 ? money(total) : null} muted />
                  </>
                ) : (
                  <>
                    <SummaryRow label="Sisa invoice setelah dipotong" value={rent && total > 0 ? money(sum([rent.max, -total])) : null} muted />
                    {pph > 0 ? <SummaryRow label="PPh sewa ikut dicatat" value={money(pph)} muted /> : null}
                  </>
                )}
              </Stack>
              {pph > 0 ? <Typography variant="caption" color="text.secondary" component="div" mt={1}>Invoice lunas, jadi PPh yang dipotong {creditor} ikut menutup piutang {debtor}.</Typography> : null}
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Typography variant="subtitle2" mb={0.25}>Perkiraan jurnal mkgkeu</Typography>
              <Typography variant="caption" color="text.secondary" component="div" mb={1.25}>Terbentuk otomatis di kedua PT setelah disetujui.</Typography>
              <JournalPreview journals={journals} emptyText="Tampil setelah nilai pelunasan diisi." />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={1.25}>
                <Typography variant="subtitle2">Kesiapan diajukan</Typography>
                <Typography variant="caption" color={blocking ? "error.main" : "text.secondary"}>{blocking ? `${blocking} penghalang` : pending ? `${pending} belum diisi` : !paid || proofCount ? "Siap diajukan" : "Bukti menyusul"}</Typography>
              </Stack>
              <ReadinessList items={checklist} testIdFor={readyTestId} />
            </Box>
            <Divider />
            <Box sx={{ px: 2.5, py: 2 }}>
              {generalErrors.map((e) => <Alert key={e.message} severity="error" sx={{ mb: 1.5 }}>{e.message}</Alert>)}
              {fieldErrorCount ? <Typography variant="caption" color="error.main" component="div" mb={1}>Periksa {fieldErrorCount} isian yang ditandai merah.</Typography> : null}
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={saving} data-testid="pba-save">
                {saving ? (proofs.length ? "Menyimpan & mengunggah…" : "Menyimpan…") : proofs.length ? `Simpan Draf + ${proofs.length} Lampiran` : "Simpan Draf"}
              </Button>
              <Typography variant="caption" color="text.secondary" component="div" textAlign="center" mt={1}>
                {paid ? "Saldo kasir dan jurnal" : "Invoice sewa dan jurnal"} baru berubah setelah disetujui.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
