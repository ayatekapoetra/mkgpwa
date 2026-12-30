"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Alert, Autocomplete, Box, Button, Checkbox, CircularProgress, Divider, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography
} from "@mui/material";
import { Add, Send2, Trash } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import { openNotification } from "api/notification";
import { useMitraBisnis, useMitraEquipments } from "api/mitra-bisnis";
import {
  previewInvoiceEksternal, saveInvoiceEksternal, useInvoiceEksternalAccess, useInvoiceEksternalDetail, useInvoiceEksternalOptions
} from "api/invoice-eksternal";
import {
  PEMASOK_JENIS, emptyLine, formFromInvoice, fuelHeaderFromPick, fundHeaderFromCandidate, isFuelJenis, isFundJenis, isPurchaseJenis, money, payloadFromForm, purchaseHeaderFromCandidate, today
} from "./utils";
import PurchaseSection from "./purchase-section";
import PoSearch from "./po-search";
import PdSearch from "./pd-search";
import PdInfoCard from "./pd-info-card";
import { FuelReceiptPicker, FuelReceiptsCard, FuelTaxFields } from "./fuel-section";
import { unitsForNewDocument } from "utils/business-unit-policy";
import PdDivisionField from "views/accounting/pengajuan-dana/division-field";
import JournalPreview from "./journal-preview";

const EMPTY = {
  jenis: "SEWA_DT", bisnis_id: "", division_code: "", cabang_id: "", partner_id: "", partner_rekening_id: "", no_invoice_vendor: "",
  tgl_invoice: today(), tgl_terima: today(), periode_awal: "", periode_akhir: "", top_hari: "", due_date: "", ap_coa_id: "", uraian: "",
  is_ppn: "N", ppn_rate: "11.00", no_faktur_pajak: "", tgl_faktur_pajak: "", ppn_rp_override: "", ppn_override_reason: "",
  pph_type: "NONE", pph_rate: "", pph_none_reason: "", lines: [emptyLine()],
  // PRD-P2PAP-001 Tahap 1 (jenis PEMBELIAN_PO)
  pemasok_id: "", po_id: "", faktur_id: "", variance_reason: "", purchase_lines: [],
  // PRD-APEXT-002 (jenis PENGAJUAN_DANA): data pajak pemasok diisi di invoice; fund_info hanya untuk tampilan.
  pemasok_jenis: "", pemasok_npwp: "", pemasok_nik: "", fund_info: null,
  // FUEL-ACC-001 (jenis PEMBELIAN_BBM): receipts & fuel_info untuk tampilan; yang dikirim hanya id penerimaan.
  receipts: [], fuel_info: null, tagihan: "", pph22_rp_override: "", pph_rp_override: "",
};

function TotalRow({ label, value, bold, color }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2" color={color || "text.secondary"}>{label}</Typography>
      <Typography variant="body2" fontWeight={bold ? 700 : 500} color={color}>{value}</Typography>
    </Stack>
  );
}

/**
 * Form buat/ubah draf Invoice Masukan. Nilai total hanya pratinjau dari server (POST /preview).
 * Jenis Purchase Order: langkah 1 cari PO (Cari / Enter) → PT, cabang, pemasok, akun hutang terisi dari PO;
 * langkah 2 lengkapi data invoice pemasok, item yang ditagih, dan pajak.
 * Jenis Pengajuan Dana (PRD-APEXT-002): langkah 1 pilih faktur PD metode kredit → PT, cabang, pemasok, rekening,
 * divisi, dan baris awal dari PD; langkah 2 sesuaikan baris dengan invoice resmi pemasok + data pajak pemasok.
 * Jenis Pembelian BBM (FUEL-ACC-001): langkah 1 pilih penerimaan solar; langkah 2 isi nomor tagihan dan angka yang beda dari PO.
 */
export default function InvoiceEksternalForm() {
  const router = useRouter();
  const { id } = useParams() || {};
  const { permissions } = useInvoiceEksternalAccess();
  const { invoice, loading: invoiceLoading } = useInvoiceEksternalDetail(id);
  // PRD-APEXT-002: dari detail Faktur Pembelian (?jenis=PENGAJUAN_DANA&faktur_id=…) → faktur PD langsung dipilih.
  const searchParams = useSearchParams();
  const presetFakturId = !id && searchParams?.get("jenis") === "PENGAJUAN_DANA" ? searchParams.get("faktur_id") : null;
  const [values, setValues] = useState(() => (presetFakturId ? { ...EMPTY, jenis: "PENGAJUAN_DANA" } : EMPTY));
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [candidate, setCandidate] = useState(null);
  const [fuelPicking, setFuelPicking] = useState(false);
  const loadedRef = useRef(false);

  const { options } = useInvoiceEksternalOptions(values.bisnis_id, true);
  // Mitra internal group (hutang mitra biasa) ikut tampil, kecuali entitas PT yang sedang dipilih (tidak menagih dirinya sendiri).
  const { data: mitraAll = [] } = useMitraBisnis({ with_rekening: "Y" });
  const mitraRows = useMemo(
    () => mitraAll.filter((m) => !(m.is_internal === "Y" && values.bisnis_id && String(m.bisnis_unit_id) === String(values.bisnis_id))),
    [mitraAll, values.bisnis_id],
  );
  const partner = useMemo(() => mitraAll.find((m) => String(m.id) === String(values.partner_id)) || null, [mitraAll, values.partner_id]);
  const isInternalPartner = partner?.is_internal === "Y";
  // Mitra internal group: unit internal miliknya juga boleh (pihak ke-3: hanya unit external).
  const { rows: units, loading: unitsLoading, error: unitsError } = useMitraEquipments(values.partner_id || null, { group: isInternalPartner ? undefined : "external", bisnis_id: values.bisnis_id || undefined });

  useEffect(() => {
    if (invoice && !loadedRef.current) {
      loadedRef.current = true;
      setValues(formFromInvoice(invoice));
    }
  }, [invoice]);

  const jenis = useMemo(() => (options?.jenis || []).find((j) => j.value === values.jenis) || null, [options, values.jenis]);
  const purchase = isPurchaseJenis(values.jenis);
  const fund = isFundJenis(values.jenis);
  const fuel = isFuelJenis(values.jenis);
  const supplier = purchase || fund || fuel;
  const lineCoas = options?.line_coas || [];
  const apCoaOptions = options?.ap_coas || [];
  // Unit = milik mitra (mas_partner_equipment aktif), group external, milik PT terpilih / tanpa PT (FR-I05 no.5).
  const unitsEmptyText = unitsError
    ? `Gagal memuat unit: ${unitsError?.response?.data?.diagnostic?.error || unitsError?.diagnostic?.error || unitsError?.message || "periksa koneksi"}`
    : !values.bisnis_id
      ? "Pilih PT terlebih dahulu"
      : `${partner?.nama || "Mitra"} tidak punya unit ${isInternalPartner ? "" : "eksternal "}aktif di PT ini`;
  const coaByAlias = (alias) => lineCoas.find((c) => c.alias === alias) || null;

  const set = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));
  const setLine = (index, patch) => setValues((prev) => ({ ...prev, lines: prev.lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) }));

  // Default akun saat PT/jenis dipilih (saran — user bebas mengubah).
  useEffect(() => {
    if (!options || !jenis || isPurchaseJenis(jenis.value) || isFundJenis(jenis.value) || isFuelJenis(jenis.value)) return; // PO/PD/BBM: akun dari server / kategori pemasok
    setValues((prev) => {
      const next = { ...prev };
      if (!prev.ap_coa_id) {
        const ap = (options.ap_coas || []).find((c) => c.alias === jenis.default_ap_alias);
        if (ap) next.ap_coa_id = String(ap.id);
      }
      if (jenis.default_line_alias) {
        const lineCoa = (options.line_coas || []).find((c) => c.alias === jenis.default_line_alias);
        if (lineCoa) next.lines = prev.lines.map((l) => (l.coa_id ? l : { ...l, coa_id: String(lineCoa.id) }));
      }
      return next;
    });
  }, [options, jenis]);

  const pickJenis = (e) => {
    const next = e.target.value;
    setCandidate(null);
    setPreview(null);
    setFuelPicking(false);
    // Ganti jenis = mulai ulang; PT dipertahankan untuk jenis mitra (Pembelian PO mengambil PT dari PO).
    setValues((prev) => ({ ...EMPTY, jenis: next, bisnis_id: isPurchaseJenis(next) || isFundJenis(next) || isFuelJenis(next) ? "" : prev.bisnis_id }));
  };
  // PRD-APEXT-002: faktur PD dipilih → header & baris dari PD.
  const pickFund = (c) => {
    setServerErrors([]);
    setValues((prev) => fundHeaderFromCandidate(prev, c, (() => {
      const b = (options?.bisnis || []).find((x) => String(x.id) === String(c?.bisnis_id));
      return b ? `${b.kode} — ${b.nama}` : "";
    })()));
  };
  const changeFund = () => {
    setPreview(null);
    setValues((prev) => fundHeaderFromCandidate({ ...prev, uraian: "", no_invoice_vendor: prev.no_invoice_vendor }, null));
  };
  const pickReceipts = (group, receipts, bisnisLabel) => {
    setServerErrors([]);
    setPreview(null);
    setFuelPicking(false);
    setValues((prev) => fuelHeaderFromPick(prev, group, receipts, bisnisLabel));
  };
  const pickCandidate = (c) => {
    setCandidate(c);
    setServerErrors([]);
    setValues((prev) => purchaseHeaderFromCandidate({ ...prev, top_hari: "", due_date: "" }, c));
  };
  const changePo = () => {
    setCandidate(null);
    setPreview(null);
    setValues((prev) => ({ ...prev, ...purchaseHeaderFromCandidate(prev, null), bisnis_id: "", cabang_id: "", pemasok_id: "", top_hari: "", due_date: "", variance_reason: "" }));
  };

  const setDivisionValue = useCallback((name, value) => setValues((prev) => (prev[name] === value ? prev : { ...prev, [name]: value })), []);

  const pickPartner = (m) => {
    setValues((prev) => {
      const rek = (m?.rekening || []).find((r) => r.is_default === "Y") || (m?.rekening || [])[0];
      return {
        ...prev,
        partner_id: m ? String(m.id) : "",
        partner_rekening_id: rek ? String(rek.id) : "",
        top_hari: m ? String(m.top_hari ?? "") : prev.top_hari,
        pph_type: m?.pph_default || prev.pph_type,
        is_ppn: m?.is_pkp === "Y" ? prev.is_ppn : "N",
        lines: prev.lines.map((l) => ({ ...l, equipment_id: "" })),
      };
    });
  };

  // Pratinjau server (debounce). Purchase Order / Pengajuan Dana: baru dihitung setelah PO / faktur PD dipilih.
  const waitingPo = (purchase && !values.po_id) || (fund && !values.faktur_id) || (fuel && (fuelPicking || !values.receipts.length));
  useEffect(() => {
    if (waitingPo) return undefined;
    const timer = setTimeout(async () => {
      try {
        setPreview(await previewInvoiceEksternal({ ...payloadFromForm(values), id: id || undefined }));
      } catch (err) {
        setPreview({ errors: [{ code: err.code, message: err.message }] });
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [values, id, waitingPo]);

  const submit = async () => {
    setSaving(true);
    setServerErrors([]);
    try {
      const body = payloadFromForm(values);
      if (id) body.expected_revision = invoice?.revision;
      const saved = await saveInvoiceEksternal(id, body);
      openNotification({ open: true, title: "Berhasil", message: `Draf ${saved?.kode || ""} tersimpan`, alert: { color: "success" } });
      router.push(`/invoice-eksternal/${saved?.id || id}`);
    } catch (err) {
      setServerErrors(err.errors?.length ? err.errors : [{ code: err.code, message: err.message }]);
      openNotification({ open: true, title: "Gagal", message: err.message, alert: { color: "error" } });
    } finally {
      setSaving(false);
    }
  };

  if (id && invoiceLoading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
  if (id && invoice && invoice.status !== "DRAFT") return <Alert severity="warning">Hanya invoice Draft yang dapat diubah.</Alert>;
  const allowed = id ? permissions.can_update : permissions.can_create;
  const errors = preview?.errors || [];
  const fieldError = (field) => errors.find((e) => e.field === field && !e.line_no)?.message;
  const lineError = (lineNo) => errors.filter((e) => e.line_no === lineNo).map((e) => e.message).join("; ");
  const lineFieldError = (lineNo, field) => errors.filter((e) => e.line_no === lineNo && e.field === field).map((e) => e.message).join("; ");

  return (
    <>
      <Breadcrumbs custom heading={id ? `Ubah ${invoice?.kode || "draf"}` : "Buat Invoice Masukan"} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Invoice Masukan", to: "/invoice-eksternal" }, { title: id ? "Ubah" : "Buat" }]} />
      <MainCard title={<BtnBack href={id ? `/invoice-eksternal/${id}` : "/invoice-eksternal"} />}>
        {!allowed ? <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki hak membuat/mengubah Invoice Masukan.</Alert> : null}
        <Grid container spacing={2}>
          <Grid item xs={12} md={supplier ? 4 : 3}>
            <TextField select fullWidth size="small" label="Jenis invoice *" value={values.jenis} onChange={pickJenis} disabled={Boolean(id)}>
              {(options?.jenis || []).map((j) => <MenuItem key={j.value} value={j.value}>{j.label}</MenuItem>)}
            </TextField>
          </Grid>
          {!supplier ? (<>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="PT *" value={values.bisnis_id} error={Boolean(fieldError("bisnis_id"))} helperText={fieldError("bisnis_id")}
              onChange={(e) => setValues((prev) => ({ ...prev, bisnis_id: e.target.value, division_code: "", cabang_id: "", ap_coa_id: "", lines: prev.lines.map((l) => ({ ...l, coa_id: "", equipment_id: "" })) }))}>
              {(id ? options?.bisnis || [] : unitsForNewDocument(options?.bisnis, values.bisnis_id)).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.kode} — {b.nama}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            {/* PRD-KEU-ENT-001: Divisi setelah PT — MKG otomatis Rental; MTK wajib (beban sewa masuk divisi ini). */}
            <PdDivisionField
              bisnisId={values.bisnis_id}
              value={values.division_code}
              error={fieldError("division_code")}
              touched={Boolean(values.bisnis_id)}
              setFieldValue={setDivisionValue}
              size="small"
              compact
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField select fullWidth size="small" label="Cabang" value={values.cabang_id} onChange={set("cabang_id")} disabled={!values.bisnis_id}>
              <MenuItem value="">—</MenuItem>
              {(options?.cabang || []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nama}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={4}>
            <Autocomplete
              size="small"
              options={mitraRows}
              value={partner}
              getOptionLabel={(m) => `${m.kode || ""} ${m.nama}${m.is_internal === "Y" ? " (internal group)" : ""}`}
              isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
              onChange={(_, m) => pickPartner(m)}
              renderInput={(p) => <TextField {...p} label="Mitra *" error={Boolean(fieldError("partner_id"))} helperText={fieldError("partner_id") || (partner ? `${partner.jenis || ""} · ${partner.npwp || partner.nik || "tanpa NPWP"} · PKP ${partner.is_pkp === "Y" ? "Ya" : "Tidak"}` : "")} />}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Rekening tujuan *" value={values.partner_rekening_id} onChange={set("partner_rekening_id")} disabled={!partner}
              error={Boolean(fieldError("partner_rekening_id"))} helperText={fieldError("partner_rekening_id") || (partner && !(partner.rekening || []).length ? "Mitra belum punya rekening — lengkapi di Master Mitra" : "")}>
              {(partner?.rekening || []).map((r) => <MenuItem key={r.id} value={String(r.id)}>{r.nm_bank} {r.no_rekening} a.n {r.an}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={4}><TextField fullWidth size="small" label="No invoice mitra *" value={values.no_invoice_vendor} onChange={set("no_invoice_vendor")} error={Boolean(fieldError("no_invoice_vendor"))} helperText={fieldError("no_invoice_vendor")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl invoice *" InputLabelProps={{ shrink: true }} value={values.tgl_invoice} onChange={set("tgl_invoice")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl terima" InputLabelProps={{ shrink: true }} value={values.tgl_terima} onChange={set("tgl_terima")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label={`Periode awal${jenis?.requires_equipment ? " *" : ""}`} InputLabelProps={{ shrink: true }} value={values.periode_awal} onChange={set("periode_awal")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label={`Periode akhir${jenis?.requires_equipment ? " *" : ""}`} InputLabelProps={{ shrink: true }} value={values.periode_akhir} onChange={set("periode_akhir")} error={Boolean(fieldError("periode_akhir") || fieldError("periode_awal"))} helperText={fieldError("periode_akhir") || fieldError("periode_awal")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="number" label="TOP (hari)" value={values.top_hari} onChange={set("top_hari")} /></Grid>
          <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Jatuh tempo" InputLabelProps={{ shrink: true }} value={values.due_date || preview?.due_date || ""} onChange={set("due_date")} error={Boolean(fieldError("due_date"))} helperText={fieldError("due_date") || (values.due_date ? "" : "Otomatis tgl invoice + TOP")} /></Grid>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Akun hutang (kredit) *" value={values.ap_coa_id} onChange={set("ap_coa_id")} disabled={!values.bisnis_id} error={Boolean(fieldError("ap_coa_id"))} helperText={fieldError("ap_coa_id")}>
              {apCoaOptions.map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.alias} — {c.nama}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={8}><TextField fullWidth size="small" label="Uraian" value={values.uraian} onChange={set("uraian")} /></Grid>
          </>) : null}
        </Grid>

        {purchase && waitingPo ? (
          <Box sx={{ mt: 3 }}><PoSearch onPick={pickCandidate} disabled={!allowed} /></Box>
        ) : null}

        {purchase && !waitingPo ? (
          <Box sx={{ mt: 2 }}>
            <PurchaseSection values={values} setValues={setValues} preview={preview} fieldError={fieldError} lineError={lineError} lineFieldError={lineFieldError}
              candidate={candidate} editing={Boolean(id)} onChangePo={changePo}>
              <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">Data invoice pemasok</Typography></Divider>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}><TextField fullWidth size="small" autoFocus={!id} label="No invoice pemasok *" value={values.no_invoice_vendor} onChange={set("no_invoice_vendor")} error={Boolean(fieldError("no_invoice_vendor"))} helperText={fieldError("no_invoice_vendor") || "Sesuai dokumen invoice dari pemasok"} /></Grid>
                <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl invoice *" InputLabelProps={{ shrink: true }} value={values.tgl_invoice} onChange={set("tgl_invoice")} error={Boolean(fieldError("tgl_invoice"))} helperText={fieldError("tgl_invoice")} /></Grid>
                <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl terima" InputLabelProps={{ shrink: true }} value={values.tgl_terima} onChange={set("tgl_terima")} /></Grid>
                <Grid item xs={6} md={2}><TextField fullWidth size="small" type="number" label="TOP (hari)" value={values.top_hari} onChange={set("top_hari")} helperText={values.top_hari === "" ? "Default pemasok" : ""} /></Grid>
                <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Jatuh tempo" InputLabelProps={{ shrink: true }} value={values.due_date || preview?.due_date || ""} onChange={set("due_date")} error={Boolean(fieldError("due_date"))} helperText={fieldError("due_date") || (values.due_date ? "" : "Otomatis tgl invoice + TOP")} /></Grid>
                <Grid item xs={12}><TextField fullWidth size="small" label="Uraian" value={values.uraian} onChange={set("uraian")} /></Grid>
              </Grid>
            </PurchaseSection>
          </Box>
        ) : null}

        {fund && waitingPo ? (
          <Box sx={{ mt: 3 }}><PdSearch onPick={pickFund} disabled={!allowed} fakturId={presetFakturId} /></Box>
        ) : null}

        {fund && !waitingPo ? (
          <Box sx={{ mt: 2 }}>
            <PdInfoCard
              info={values.fund_info && {
                ...values.fund_info,
                bisnis_label: values.fund_info.bisnis_label || (() => { const b = (options?.bisnis || []).find((x) => String(x.id) === String(values.bisnis_id)); return b ? `${b.kode} — ${b.nama}` : ""; })(),
                cabang_label: values.fund_info.cabang_label || (options?.cabang || []).find((c) => String(c.id) === String(values.cabang_id))?.nama || "",
                dpp: values.fund_info.dpp ?? preview?.pd_dpp ?? null,
                gross: values.fund_info.gross ?? preview?.pd_gross ?? null,
              }}
              divisionCode={preview?.division_code || values.division_code}
              onChange={changeFund}
              editing={Boolean(id)}
            />
            {fieldError("faktur_id") ? <Alert severity="error" sx={{ mt: 1.5 }}>{fieldError("faktur_id")}</Alert> : null}
            <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">Data invoice pemasok</Typography></Divider>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}><TextField fullWidth size="small" autoFocus={!id} label="No invoice pemasok *" value={values.no_invoice_vendor} onChange={set("no_invoice_vendor")} error={Boolean(fieldError("no_invoice_vendor"))} helperText={fieldError("no_invoice_vendor") || "Sesuai dokumen invoice dari pemasok"} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl invoice *" InputLabelProps={{ shrink: true }} value={values.tgl_invoice} onChange={set("tgl_invoice")} error={Boolean(fieldError("tgl_invoice"))} helperText={fieldError("tgl_invoice")} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl terima" InputLabelProps={{ shrink: true }} value={values.tgl_terima} onChange={set("tgl_terima")} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="number" label="TOP (hari)" value={values.top_hari} onChange={set("top_hari")} helperText={values.top_hari === "" ? "Default pemasok" : ""} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Jatuh tempo" InputLabelProps={{ shrink: true }} value={values.due_date || preview?.due_date || ""} onChange={set("due_date")} error={Boolean(fieldError("due_date"))} helperText={fieldError("due_date") || (values.due_date ? "" : "Otomatis tgl invoice + TOP")} /></Grid>
              <Grid item xs={12} md={4}>
                <TextField select fullWidth size="small" label="Akun hutang (kredit) *" value={values.ap_coa_id || (preview?.ap_coa_id ? String(preview.ap_coa_id) : "")} onChange={set("ap_coa_id")} error={Boolean(fieldError("ap_coa_id"))}
                  helperText={fieldError("ap_coa_id") || "Default dari kategori pemasok; tanpa kategori = 21018 Utang Pihak Ke-3"}>
                  {apCoaOptions.map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.alias} — {c.nama}</MenuItem>)}
                </TextField>
              </Grid>
              {fieldError("division_code") ? (
                <Grid item xs={12} md={3}>
                  <PdDivisionField bisnisId={values.bisnis_id} value={values.division_code} error={fieldError("division_code")} touched setFieldValue={setDivisionValue} size="small" compact />
                </Grid>
              ) : null}
              <Grid item xs={12} md={fieldError("division_code") ? 5 : 8}><TextField fullWidth size="small" label="Uraian" value={values.uraian} onChange={set("uraian")} /></Grid>
            </Grid>
          </Box>
        ) : null}

        {fuel && waitingPo ? (
          <Box sx={{ mt: 3 }}>
            <FuelReceiptPicker initial={values.receipts} info={values.fuel_info} bisnis={options?.bisnis || []} disabled={!allowed} onPick={pickReceipts}
              onCancel={values.receipts.length ? () => setFuelPicking(false) : undefined} />
          </Box>
        ) : null}

        {fuel && !waitingPo ? (
          <Box sx={{ mt: 2 }}>
            <FuelReceiptsCard info={values.fuel_info} receipts={values.receipts} onChange={allowed ? () => setFuelPicking(true) : undefined}
              error={errors.filter((e) => e.field === "receipt_ids").map((e) => e.message).join("; ")} />
            <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">Data tagihan pemasok</Typography></Divider>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}><TextField fullWidth size="small" autoFocus={!id} label="No invoice pemasok *" value={values.no_invoice_vendor} onChange={set("no_invoice_vendor")} error={Boolean(fieldError("no_invoice_vendor"))} helperText={fieldError("no_invoice_vendor") || "Sesuai dokumen tagihan pemasok"} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl invoice *" InputLabelProps={{ shrink: true }} value={values.tgl_invoice} onChange={set("tgl_invoice")} error={Boolean(fieldError("tgl_invoice"))} helperText={fieldError("tgl_invoice")} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Tgl terima" InputLabelProps={{ shrink: true }} value={values.tgl_terima} onChange={set("tgl_terima")} error={Boolean(fieldError("tgl_terima"))} helperText={fieldError("tgl_terima")} /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="number" label="TOP (hari)" value={values.top_hari} onChange={set("top_hari")} helperText="Dari PO" /></Grid>
              <Grid item xs={6} md={2}><TextField fullWidth size="small" type="date" label="Jatuh tempo" InputLabelProps={{ shrink: true }} value={values.due_date || preview?.due_date || ""} onChange={set("due_date")} error={Boolean(fieldError("due_date"))} helperText={fieldError("due_date") || (values.due_date ? "" : "Otomatis tgl invoice + TOP")} /></Grid>
              <Grid item xs={12}><TextField fullWidth size="small" label="Uraian" value={values.uraian} onChange={set("uraian")} error={Boolean(fieldError("uraian"))} helperText={fieldError("uraian")} /></Grid>
            </Grid>
          </Box>
        ) : null}

        {!purchase && !fuel && !waitingPo ? (<>
        <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">Baris tagihan</Typography></Divider>
        {fund ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            Baris awal disalin dari Pengajuan Dana (tanpa baris PPN). Sesuaikan qty/harga dengan invoice resmi pemasok; subtotal tidak boleh melebihi nilai PD.
          </Alert>
        ) : null}
        {partner && values.bisnis_id && !unitsLoading && (unitsError || !(units || []).length) ? (
          <Alert severity={unitsError ? "error" : "warning"} sx={{ mb: 2 }}>
            {unitsEmptyText}.{!unitsError && jenis?.requires_equipment ? " Daftarkan unitnya di master Equipment (pemilik = mitra ini, group external) atau pilih PT lain." : ""}
          </Alert>
        ) : null}
        <Stack spacing={1.5}>
          {values.lines.map((line, i) => {
            const coa = lineCoas.find((c) => String(c.id) === String(line.coa_id)) || null;
            const unit = (units || []).find((u) => String(u.equipment_id) === String(line.equipment_id)) || null;
            const sub = preview?.lines?.[i]?.subtotal;
            const err = lineError(i + 1);
            return (
              <Box key={i} sx={{ p: 1.5, border: "1px solid", borderColor: err ? "error.light" : "divider", borderRadius: 1 }}>
                <Grid container spacing={1} alignItems="center">
                  <Grid item xs={12} md={fund ? 4 : 5}>
                    <Autocomplete size="small" options={lineCoas} value={coa} getOptionLabel={(c) => `${c.alias} — ${c.nama}`} isOptionEqualToValue={(a, b) => a.id === b.id}
                      onChange={(_, c) => setLine(i, { coa_id: c ? String(c.id) : "" })} renderInput={(p) => <TextField {...p} label="Akun debit *" />} disabled={!values.bisnis_id} />
                  </Grid>
                  {!fund ? <Grid item xs={12} md={2}>
                    <Autocomplete size="small" options={units || []} value={unit} getOptionLabel={(u) => `${u.kode} ${u.nama || ""}`} isOptionEqualToValue={(a, b) => a.equipment_id === b.equipment_id}
                      loading={unitsLoading} loadingText="Memuat unit…" noOptionsText={unitsEmptyText}
                      onChange={(_, u) => setLine(i, { equipment_id: u ? String(u.equipment_id) : "" })}
                      renderInput={(p) => <TextField {...p} label={`Unit${jenis?.requires_equipment ? " *" : ""}`} placeholder={!partner ? "Pilih mitra dulu" : undefined} />} disabled={!partner} />
                  </Grid> : null}
                  <Grid item xs={12} md={fund ? 4 : 3}><TextField fullWidth size="small" label="Uraian *" value={line.uraian} onChange={(e) => setLine(i, { uraian: e.target.value })} /></Grid>
                  <Grid item xs={4} md={1}>
                    <TextField select fullWidth size="small" label="Satuan" value={line.satuan} onChange={(e) => setLine(i, { satuan: e.target.value })}
                      helperText={line.satuan_asal && line.satuan_asal.toUpperCase() !== line.satuan ? `PD: ${line.satuan_asal}` : undefined}>
                      {(options?.satuan || ["JAM", "HARI", "BULAN", "RIT", "UNIT", "LS"]).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={4} md={1}><TextField fullWidth size="small" label="Qty *" value={line.qty} onChange={(e) => setLine(i, { qty: e.target.value })} /></Grid>
                  <Grid item xs={4} md={2}><TextField fullWidth size="small" label="Harga *" value={line.harga} onChange={(e) => setLine(i, { harga: e.target.value })} /></Grid>
                  {!fund ? <>
                  <Grid item xs={6} md={2}><TextField fullWidth size="small" label="HM/KM awal" value={line.hm_awal} onChange={(e) => setLine(i, { hm_awal: e.target.value })} /></Grid>
                  <Grid item xs={6} md={2}><TextField fullWidth size="small" label="HM/KM akhir" value={line.hm_akhir} onChange={(e) => setLine(i, { hm_akhir: e.target.value })} /></Grid>
                  </> : null}
                  <Grid item xs={6} md={1.5}>
                    <Stack direction="row" alignItems="center"><Checkbox size="small" checked={line.kena_ppn === "Y"} onChange={(e) => setLine(i, { kena_ppn: e.target.checked ? "Y" : "N" })} /><Typography variant="body2">Kena PPN</Typography></Stack>
                  </Grid>
                  <Grid item xs={6} md={1.5}>
                    <Stack direction="row" alignItems="center"><Checkbox size="small" checked={line.kena_pph === "Y"} onChange={(e) => setLine(i, { kena_pph: e.target.checked ? "Y" : "N" })} /><Typography variant="body2">Kena PPh</Typography></Stack>
                  </Grid>
                  <Grid item xs={8} md={fund ? 6.5 : 2.5}><Typography variant="body2" textAlign="right">Subtotal: <b>{sub ? money(sub) : "—"}</b></Typography></Grid>
                  <Grid item xs={4} md={.5} textAlign="right">
                    <Tooltip title="Hapus baris"><span><IconButton color="error" disabled={values.lines.length === 1} onClick={() => setValues((prev) => ({ ...prev, lines: prev.lines.filter((_, j) => j !== i) }))}><Trash size={18} /></IconButton></span></Tooltip>
                  </Grid>
                  {err ? <Grid item xs={12}><Typography variant="caption" color="error">{err}</Typography></Grid> : null}
                </Grid>
              </Box>
            );
          })}
          <Box>
            <Button size="small" startIcon={<Add />} onClick={() => setValues((prev) => {
              const def = jenis?.default_line_alias ? coaByAlias(jenis.default_line_alias) : null;
              return { ...prev, lines: [...prev.lines, emptyLine(def ? String(def.id) : "")] };
            })}>Tambah baris</Button>
          </Box>
        </Stack>
        </>) : null}

        {!waitingPo ? (<>
        <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">{fuel ? "Nilai tagihan dan pajak" : "Pajak"}</Typography></Divider>
        <Grid container spacing={2}>
          <Grid item xs={12} md={7}>
            {fuel ? <FuelTaxFields values={values} setValues={setValues} preview={preview} fieldError={fieldError} /> : (
            <Grid container spacing={2}>
              <Grid item xs={6} md={4}>
                <TextField select fullWidth size="small" label="PPN" value={values.is_ppn} onChange={set("is_ppn")} disabled={!supplier && partner?.is_pkp !== "Y"}
                  helperText={!supplier && partner && partner.is_pkp !== "Y" ? "Mitra bukan PKP" : fund && values.is_ppn === "Y" ? "Invoice ber-PPN = pemasok PKP" : ""}>
                  <MenuItem value="N">Tanpa PPN</MenuItem>
                  <MenuItem value="Y">Dengan PPN</MenuItem>
                </TextField>
              </Grid>
              {values.is_ppn === "Y" ? (
                <>
                  <Grid item xs={6} md={2}><TextField fullWidth size="small" label="Tarif %" value={values.ppn_rate} onChange={set("ppn_rate")} /></Grid>
                  <Grid item xs={6} md={3}><TextField fullWidth size="small" label="No faktur pajak" value={values.no_faktur_pajak} onChange={set("no_faktur_pajak")} /></Grid>
                  <Grid item xs={6} md={3}><TextField fullWidth size="small" type="date" label="Tgl faktur pajak" InputLabelProps={{ shrink: true }} value={values.tgl_faktur_pajak} onChange={set("tgl_faktur_pajak")} /></Grid>
                  <Grid item xs={6} md={4}><TextField fullWidth size="small" label="PPN sesuai faktur pajak (opsional)" value={values.ppn_rp_override} onChange={set("ppn_rp_override")} helperText="Isi bila beda ≤ Rp 1.000 dari hitungan" /></Grid>
                  {values.ppn_rp_override ? <Grid item xs={12} md={8}><TextField fullWidth size="small" label="Alasan perubahan PPN *" value={values.ppn_override_reason} onChange={set("ppn_override_reason")} /></Grid> : null}
                </>
              ) : null}
              <Grid item xs={6} md={4}>
                <TextField select fullWidth size="small" label="PPh dipotong" value={values.pph_type} onChange={set("pph_type")}>
                  {(options?.pph || []).map((p) => <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>)}
                </TextField>
              </Grid>
              {["PPH4_2", "PPH21"].includes(values.pph_type) ? (
                <Grid item xs={6} md={3}><TextField fullWidth size="small" label="Tarif PPh % *" value={values.pph_rate} onChange={set("pph_rate")} error={Boolean(fieldError("pph_rate"))} helperText={fieldError("pph_rate")} /></Grid>
              ) : null}
              {fund ? (<>
                {/* PRD-APEXT-002 K3: master pemasok tidak menyimpan data pajak — diisi dari invoice/faktur pajak pemasok. */}
                <Grid item xs={12}><Typography variant="caption" color="text.secondary">Data pajak pemasok (wajib bila memotong PPh; tanpa NPWP/NIK → tarif PPh 23 menjadi 4%)</Typography></Grid>
                <Grid item xs={6} md={4}>
                  <TextField select fullWidth size="small" label={`Jenis WP pemasok${values.pph_type !== "NONE" ? " *" : ""}`} value={values.pemasok_jenis} onChange={set("pemasok_jenis")}
                    error={Boolean(fieldError("pemasok_jenis"))} helperText={fieldError("pemasok_jenis")}>
                    <MenuItem value="">—</MenuItem>
                    {PEMASOK_JENIS.map((j) => <MenuItem key={j.value} value={j.value}>{j.label}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={6} md={4}><TextField fullWidth size="small" label="NPWP pemasok" value={values.pemasok_npwp} onChange={set("pemasok_npwp")} inputProps={{ inputMode: "numeric", maxLength: 16 }} error={Boolean(fieldError("pemasok_npwp"))} helperText={fieldError("pemasok_npwp") || "15/16 digit angka"} /></Grid>
                {values.pemasok_jenis === "PERSEORANGAN" ? (
                  <Grid item xs={6} md={4}><TextField fullWidth size="small" label="NIK pemasok" value={values.pemasok_nik} onChange={set("pemasok_nik")} inputProps={{ inputMode: "numeric", maxLength: 16 }} error={Boolean(fieldError("pemasok_nik"))} helperText={fieldError("pemasok_nik") || "16 digit angka"} /></Grid>
                ) : null}
              </>) : null}
              {values.pph_type === "NONE" && partner?.pph_default && partner.pph_default !== "NONE" && jenis?.requires_equipment ? (
                <Grid item xs={12} md={5}><TextField fullWidth size="small" label="Alasan tanpa PPh *" value={values.pph_none_reason} onChange={set("pph_none_reason")} /></Grid>
              ) : null}
            </Grid>
            )}
          </Grid>
          <Grid item xs={12} md={5}>
            <Box sx={{ p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
              <Typography variant="subtitle2" mb={1}>Ringkasan (pratinjau server)</Typography>
              {fund && preview?.pd_dpp != null ? <TotalRow label="Nilai Pengajuan Dana (DPP, batas)" value={money(preview.pd_dpp)} /> : null}
              <TotalRow label={fuel ? "Harga solar sebelum pajak" : "Subtotal"} value={money(preview?.subtotal)} color={fund && preview?.pd_dpp != null && Number(preview?.subtotal) > Number(preview.pd_dpp) ? "error.main" : undefined} />
              <TotalRow label={`PPN ${preview?.ppn_rate && Number(preview.ppn_rate) ? `${preview.ppn_rate}%` : ""}`} value={money(preview?.ppn_rp)} />
              {fuel ? <TotalRow label="PPh 22" value={money(preview?.pph22_rp)} /> : <TotalRow label="Total tagihan" value={money(preview?.grandtotal)} bold />}
              <TotalRow label={`PPh dipotong ${preview?.pph_type && preview.pph_type !== "NONE" ? `${preview.pph_type} ${preview.pph_rate}%` : ""}${preview?.pph_tanpa_npwp === "Y" ? " (tanpa NPWP)" : ""}`} value={`− ${money(preview?.pph_rp)}`} />
              <Divider sx={{ my: 1 }} />
              {Number(preview?.dp_applied) > 0 ? <TotalRow label="Potong uang muka (DP)" value={`− ${money(preview?.dp_applied)}`} /> : null}
              <TotalRow label={fuel ? "Total tagihan (dibayar ke pemasok)" : supplier ? "Netto dibayar ke pemasok" : "Netto dibayar ke mitra"} value={`Rp ${money(preview?.netto_bayar)}`} bold color="primary.main" />
              {fuel && Math.abs(Number(preview?.price_variance || 0)) >= 1 ? <TotalRow label={Number(preview.price_variance) > 0 ? "Lebih mahal dari harga PO" : "Lebih murah dari harga PO"} value={money(Math.abs(Number(preview.price_variance)))} /> : null}
              {preview?.recognition_mode === "ACCRUAL_DO" && Number(preview?.p2p_unmatched_lines) > 0 ? (
                <Alert severity="info" sx={{ mt: 2 }}>
                  {preview.p2p_unmatched_lines} baris belum bisa ditagih: qty melebihi qty yang sudah DO. Buat DO dulu untuk item itu, atau kurangi qty. Pratinjau jurnal tampil setelah semua baris valid.
                </Alert>
              ) : null}
              {preview?.recognition_mode === "ACCRUAL_DO" ? <JournalPreview rows={preview?.journal_preview} dpApplied={preview?.dp_applied} /> : null}
            </Box>
          </Grid>
        </Grid>

        {(serverErrors.length ? serverErrors : errors).length ? (
          <Alert severity={serverErrors.length ? "error" : "info"} sx={{ mt: 3 }}>
            <Typography variant="subtitle2">{serverErrors.length ? "Draf belum dapat disimpan:" : "Yang perlu dilengkapi:"}</Typography>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {(serverErrors.length ? serverErrors : errors).slice(0, 12).map((e, i) => <li key={i}><Typography variant="body2">{e.message}</Typography></li>)}
            </ul>
          </Alert>
        ) : null}
        {(preview?.warnings || []).map((w, i) => <Alert key={i} severity="warning" sx={{ mt: 1 }}>{w.message}</Alert>)}
        </>) : null}

        <Stack direction="row" spacing={1.5} justifyContent="flex-end" mt={3}>
          <Button variant="outlined" color="secondary" onClick={() => router.push(id ? `/invoice-eksternal/${id}` : "/invoice-eksternal")}>Batal</Button>
          {!waitingPo ? <Button variant="contained" startIcon={<Send2 />} onClick={submit} disabled={!allowed || saving}>{saving ? "Menyimpan…" : "Simpan draf"}</Button> : null}
        </Stack>
      </MainCard>
    </>
  );
}
