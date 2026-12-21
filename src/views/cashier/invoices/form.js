"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import moment from "moment";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { ArrowDown2, Calculator, NoteText, Receipt21, Send2, Wallet3 } from "iconsax-react";

import { createInvoice, invoiceAction, previewInvoice, updateInvoice, useDpCandidates } from "api/ar-invoices";
import { openNotification } from "api/notification";

import { ErrorList, SectionCard } from "./components";
import { newDetail } from "./LineDetails";
import LineItems, { applyRevenueItem, newLine } from "./LineItems";
import NumberField from "./NumberField";
import { formatDate, money, notifyError, notifySuccess, PPH_LABELS, today } from "./utils";
import { divisionAfterEntityChange, divisionsForEntity, entitiesForForm } from "./entity-divisions";

const rawNumber = (v) => (v === null || v === undefined || v === "" ? "" : String(v));
const cleanMessage = (m) => String(m || "").replace(/^Baris \d+:\s*/, "");
/** Nomor baris dari error server: `line_no`, atau awalan "Baris N:" pada pesan. */
const errorLineNo = (e) => Number(e.line_no) || Number(String(e.message || "").match(/^Baris (\d+):/)?.[1]) || null;

const lineFromData = (l) =>
  newLine({
    revenue_item_code: l.revenue_item_code || "",
    service_code: l.service_code || "",
    description: l.description || "",
    qty: rawNumber(l.qty),
    uom: l.uom || "",
    unit_price: rawNumber(l.unit_price),
    sbu_qualification: l.sbu_qualification || "",
    minimum_charge: rawNumber(l.minimum_charge),
    discount: Number(l.discount) ? rawNumber(l.discount) : "",
    gross_up_factor: rawNumber(l.gross_up_factor),
    details: (l.details || []).map((d) => newDetail({ cells: d.cells || {}, amount: rawNumber(d.amount) })),
  });

/** Payload ke server: buang `key` React dan nilai kosong opsional. */
const linesPayload = (lines) =>
  lines.map(({ key, details, ...l }) => ({
    ...l,
    details: (details || []).map((d) => ({ cells: d.cells, amount: d.amount === "-" ? "" : d.amount })),
    minimum_charge: l.minimum_charge || null,
    discount: l.discount || 0,
    gross_up_factor: l.gross_up_factor || null,
    sbu_qualification: l.sbu_qualification || null,
  }));

const CUSTOMER_FIELDS = ["customer_npwp", "customer_nitku", "customer_name", "customer_address"];

function initialState(data) {
  const h = data?.header;
  if (!h) {
    return {
      bisnis_id: "",
      division_code: "",
      pelanggan_id: "",
      customer_name: "",
      customer_npwp: "",
      customer_nitku: "",
      customer_address: "",
      customer_is_pkp: true,
      area_code: "",
      invoice_date: today(),
      payment_term_days: "30",
      due_date: moment().add(30, "days").format("YYYY-MM-DD"),
      billing_type: "NORMAL",
      contract_ref: "",
      contract_value: "",
      work_period_from: "",
      work_period_to: "",
      pph_withheld_by_customer: true,
      notes: "",
      dp_ref_ids: [],
      lines: [newLine()],
    };
  }
  return {
    bisnis_id: h.bisnis_id || "",
    division_code: h.division_code || "",
    pelanggan_id: h.pelanggan_id || "",
    customer_name: h.customer_name || "",
    customer_npwp: h.customer_npwp || "",
    customer_nitku: h.customer_nitku || "",
    customer_address: h.customer_address || "",
    customer_is_pkp: h.customer_is_pkp !== false,
    area_code: h.area_code || "",
    invoice_date: h.invoice_date || today(),
    payment_term_days: String(h.payment_term_days ?? 30),
    due_date: h.due_date || "",
    billing_type: h.billing_type || "NORMAL",
    contract_ref: h.contract_ref || "",
    contract_value: rawNumber(h.contract_value),
    work_period_from: h.work_period_from || "",
    work_period_to: h.work_period_to || "",
    pph_withheld_by_customer: h.pph_withheld_by_customer !== false,
    notes: h.notes || "",
    dp_ref_ids: (data.dp_refs || []).map((d) => d.id),
    lines: data.lines?.length ? data.lines.map(lineFromData) : [newLine()],
  };
}

function TotalRow({ label, value, strong, color, hint }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2}>
      <Box>
        <Typography variant={strong ? "subtitle1" : "body2"} fontWeight={strong ? 700 : 500}>
          {label}
        </Typography>
        {hint ? (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        ) : null}
      </Box>
      <Typography variant={strong ? "h5" : "body2"} fontWeight={strong ? 800 : 600} color={color} sx={{ whiteSpace: "nowrap" }}>
        {money(value)}
      </Typography>
    </Stack>
  );
}

const accordionSx = { border: "1px solid", borderColor: "divider", borderRadius: 2, "&:before": { display: "none" }, boxShadow: "none" };

export default function InvoiceForm({ mode = "create", initialData = null, options }) {
  const router = useRouter();
  const isEdit = mode === "edit";
  const invoiceId = initialData?.header?.id || null;
  const [form, setForm] = useState(() => initialState(initialData));
  const [dueTouched, setDueTouched] = useState(isEdit);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const requestRef = useRef(0);

  const revenueItems = options.revenue_items || [];
  const customer = options.customers.find((c) => String(c.id) === String(form.pelanggan_id)) || null;
  const entity = options.entities.find((e) => String(e.id) === String(form.bisnis_id)) || null;
  // PRD-KEU-ENT-001: entitas yang menerima invoice baru & divisi milik entitas terpilih.
  const entityOptions = entitiesForForm(options, invoiceId ? form.bisnis_id : null);
  const divisionOptions = divisionsForEntity(options, entity);
  const divisionLocked = Boolean(entity?.fixed_division_code);
  const needsContract = form.billing_type !== "NORMAL";
  const needsDp = ["TERMIN", "PELUNASAN"].includes(form.billing_type);
  const { rows: dpCandidates, loading: dpLoading } = useDpCandidates(
    { bisnis_id: form.bisnis_id, pelanggan_id: form.pelanggan_id, exclude_id: invoiceId },
    needsDp,
  );

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Jatuh tempo otomatis = tanggal invoice + termin (selama belum diubah manual).
  useEffect(() => {
    if (dueTouched || !form.invoice_date) return;
    const days = Number(form.payment_term_days) || 0;
    set("due_date", moment(form.invoice_date).add(days, "days").format("YYYY-MM-DD"));
  }, [form.invoice_date, form.payment_term_days, dueTouched]);

  // Pratinjau pajak dari backend (debounce).
  const payloadKey = JSON.stringify({ ...form, lines: linesPayload(form.lines), id: invoiceId });
  const hasPricedLine = form.lines.some((l) => (l.revenue_item_code || l.service_code) && l.unit_price !== "");
  useEffect(() => {
    if (!form.invoice_date || !hasPricedLine) {
      setPreview(null);
      return undefined;
    }
    const ticket = ++requestRef.current;
    setPreviewing(true);
    const timer = setTimeout(async () => {
      try {
        const result = await previewInvoice(JSON.parse(payloadKey));
        if (ticket === requestRef.current) {
          setPreview(result);
          setPreviewError(null);
        }
      } catch (error) {
        if (ticket === requestRef.current) setPreviewError(error);
      } finally {
        if (ticket === requestRef.current) setPreviewing(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [payloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectCustomer = (value) => {
    setForm((prev) => {
      const prevCustomer = options.customers.find((c) => String(c.id) === String(prev.pelanggan_id));
      const areaWasAuto = !prev.area_code || (prevCustomer && prevCustomer.area_code === prev.area_code);
      const entityIds = entitiesForForm(options, null).map((e) => String(e.id));
      return {
        ...prev,
        pelanggan_id: value?.id ?? "",
        customer_name: value?.nama || "",
        customer_npwp: value?.npwp16 || "",
        customer_nitku: value?.nitku || "",
        customer_address: value?.alamat_tagih || "",
        area_code: areaWasAuto ? value?.area_code || "" : prev.area_code,
        ...(() => {
          if (prev.bisnis_id || !value || !entityIds.includes(String(value.bisnis_id))) return {};
          const next = options.entities.find((e) => String(e.id) === String(value.bisnis_id));
          return { bisnis_id: value.bisnis_id, division_code: divisionAfterEntityChange(options, next, prev.division_code) };
        })(),
        dp_ref_ids: [],
      };
    });
  };

  const changeLine = (index, patch) =>
    setForm((prev) => ({ ...prev, lines: prev.lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) }));

  const selectItem = (index, item) =>
    setForm((prev) => {
      const current = prev.lines[index];
      const prevItem = revenueItems.find((i) => i.code === current.revenue_item_code);
      const nextBilling = item?.billing_type && prev.billing_type === "NORMAL" ? item.billing_type : prev.billing_type;
      return {
        ...prev,
        division_code:
          prev.division_code ||
          (item?.division_code && divisionOptions.some((d) => d.code === item.division_code) ? item.division_code : ""),
        billing_type: nextBilling,
        dp_ref_ids: nextBilling === prev.billing_type ? prev.dp_ref_ids : [],
        lines: prev.lines.map((l, i) => (i === index ? applyRevenueItem(l, item, prevItem) : l)),
      };
    });

  const addLine = () => setForm((prev) => ({ ...prev, lines: [...prev.lines, newLine()] }));
  const removeLine = (index) => setForm((prev) => ({ ...prev, lines: prev.lines.length > 1 ? prev.lines.filter((_, i) => i !== index) : prev.lines }));

  const allErrors = useMemo(() => [...(saveError?.errors || []), ...(preview?.errors || [])], [saveError, preview]);
  const { fieldErrors, lineErrors } = useMemo(() => {
    const fields = {};
    const byLine = {};
    for (const e of allErrors) {
      const lineNo = errorLineNo(e);
      if (lineNo) {
        const message = cleanMessage(e.message);
        byLine[lineNo] = byLine[lineNo] || [];
        if (!byLine[lineNo].includes(message)) byLine[lineNo].push(message);
      } else if (e.field && !fields[e.field]) fields[e.field] = cleanMessage(e.message);
    }
    return { fieldErrors: fields, lineErrors: byLine };
  }, [allErrors]);
  const customerHasError = CUSTOMER_FIELDS.some((f) => fieldErrors[f]);

  const save = async (submitAfter) => {
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { ...form, lines: linesPayload(form.lines), ...(isEdit ? { version_no: initialData?.header?.version_no } : {}) };
      const saved = isEdit ? await updateInvoice(invoiceId, payload) : await createInvoice(payload);
      const id = saved?.header?.id || invoiceId;
      if (submitAfter) {
        try {
          await invoiceAction(id, "submit");
          notifySuccess(openNotification, "Invoice disimpan dan diajukan untuk persetujuan");
        } catch (error) {
          notifyError(openNotification, error, "Draft tersimpan, tetapi belum dapat diajukan");
        }
      } else {
        notifySuccess(openNotification, isEdit ? "Draft invoice diperbarui" : "Draft invoice dibuat");
      }
      router.push(`/invoices/${id}`);
    } catch (error) {
      setSaveError(error);
      if ((error.errors || []).some((e) => CUSTOMER_FIELDS.includes(e.field))) setCustomerOpen(true);
      notifyError(openNotification, error);
    } finally {
      setSaving(false);
    }
  };

  const totals = preview?.totals;
  const warnings = preview?.warnings || [];
  const errors = preview?.errors || [];
  // Prefiks nomor: entitas (CV Makkuraga Tama → MT) atau divisi (MTKR/MTKD/…).
  const numberPrefix = entity?.invoice_prefix || options.divisions.find((d) => d.code === form.division_code)?.prefix;
  const keyword = form.billing_type === "UANG_MUKA" ? "uang muka" : form.billing_type === "PELUNASAN" ? "pelunasan" : null;

  return (
    <Grid container spacing={2.5}>
      <Grid item xs={12} lg={8}>
        <Stack spacing={2}>
          {initialData?.header?.reject_reason ? (
            <Alert severity="warning">
              Ditolak oleh {initialData.header.rejected_by_name || "approver"}: {initialData.header.reject_reason}
            </Alert>
          ) : null}
          {saveError ? <ErrorList error={saveError} /> : null}

          <SectionCard title="Informasi Invoice" subtitle="Penerbit, pelanggan, termin pembayaran, dan periode kerja" icon={<NoteText size={20} />}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Entitas Penerbit"
                  value={form.bisnis_id}
                  onChange={(e) => {
                    const next = options.entities.find((x) => String(x.id) === String(e.target.value)) || null;
                    setForm((prev) => ({
                      ...prev,
                      bisnis_id: e.target.value,
                      division_code: divisionAfterEntityChange(options, next, prev.division_code),
                      dp_ref_ids: [],
                    }));
                  }}
                  error={Boolean(fieldErrors.bisnis_id)}
                  helperText={fieldErrors.bisnis_id}
                >
                  {entityOptions.map((e) => (
                    <MenuItem key={e.id} value={e.id}>
                      {e.initial} — {e.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Divisi"
                  value={form.division_code}
                  onChange={(e) => set("division_code", e.target.value)}
                  disabled={divisionLocked}
                  error={Boolean(fieldErrors.division_code)}
                  helperText={
                    fieldErrors.division_code ||
                    (divisionLocked ? "Otomatis sesuai entitas" : !form.bisnis_id ? "Pilih entitas penerbit dulu" : undefined)
                  }
                >
                  {divisionOptions.map((d) => (
                    <MenuItem key={d.code} value={d.code}>
                      {d.prefix} — {d.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={8}>
                <Autocomplete
                  options={options.customers}
                  value={customer}
                  onChange={(_, value) => selectCustomer(value)}
                  getOptionLabel={(o) => (o ? `${o.nama}${o.abbr ? ` (${o.abbr})` : ""}` : "")}
                  isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                  renderInput={(p) => (
                    <TextField
                      {...p}
                      required
                      label="Pelanggan"
                      error={Boolean(fieldErrors.pelanggan_id)}
                      helperText={fieldErrors.pelanggan_id || (customer ? `NPWP ${customer.npwp16 || "belum ada"}` : "")}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  required
                  label="Kode Area"
                  value={form.area_code}
                  onChange={(e) => set("area_code", e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5))}
                  error={Boolean(fieldErrors.area_code)}
                  helperText={fieldErrors.area_code || `Nomor: …/${numberPrefix || "MTK?"}-${form.area_code || "AREA"}/…`}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth required type="date" label="Tanggal Invoice" InputLabelProps={{ shrink: true }} value={form.invoice_date} onChange={(e) => set("invoice_date", e.target.value)} />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField
                  fullWidth
                  label="Termin (hari)"
                  value={form.payment_term_days}
                  onChange={(e) => {
                    setDueTouched(false);
                    set("payment_term_days", e.target.value.replace(/\D/g, "").slice(0, 3));
                  }}
                  inputProps={{ inputMode: "numeric" }}
                />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField
                  fullWidth
                  type="date"
                  label="Jatuh Tempo"
                  InputLabelProps={{ shrink: true }}
                  value={form.due_date}
                  onChange={(e) => {
                    setDueTouched(true);
                    set("due_date", e.target.value);
                  }}
                  error={Boolean(fieldErrors.due_date)}
                  helperText={fieldErrors.due_date}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField fullWidth type="date" label="Periode Kerja dari" InputLabelProps={{ shrink: true }} value={form.work_period_from} onChange={(e) => set("work_period_from", e.target.value)} />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="date"
                  label="Periode Kerja sampai"
                  InputLabelProps={{ shrink: true }}
                  value={form.work_period_to}
                  onChange={(e) => set("work_period_to", e.target.value)}
                  error={Boolean(fieldErrors.work_period_to)}
                  helperText={fieldErrors.work_period_to}
                />
              </Grid>
            </Grid>
          </SectionCard>

          <SectionCard title="Item Invoice" subtitle="Nilai sebelum PPN — PPN & PPh dihitung otomatis dari total" icon={<Receipt21 size={20} />}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Jenis Tagihan"
                  value={form.billing_type}
                  onChange={(e) => setForm((prev) => ({ ...prev, billing_type: e.target.value, dp_ref_ids: [] }))}
                >
                  {options.billing_types.map((b) => (
                    <MenuItem key={b.code} value={b.code}>
                      {b.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  sx={{ mt: { sm: 1 } }}
                  control={<Switch checked={form.pph_withheld_by_customer} onChange={(e) => set("pph_withheld_by_customer", e.target.checked)} />}
                  label="Pelanggan memotong PPh"
                />
              </Grid>
              {needsContract ? (
                <>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      required
                      label="No. Kontrak / PO Pelanggan"
                      value={form.contract_ref}
                      onChange={(e) => set("contract_ref", e.target.value)}
                      error={Boolean(fieldErrors.contract_ref)}
                      helperText={fieldErrors.contract_ref}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <NumberField
                      fullWidth
                      required
                      label="Nilai Kontrak (DPP)"
                      value={form.contract_value}
                      onChange={(v) => set("contract_value", v)}
                      error={Boolean(fieldErrors.contract_value)}
                      helperText={fieldErrors.contract_value}
                    />
                  </Grid>
                </>
              ) : null}
              <Grid item xs={12}>
                <LineItems
                  lines={form.lines}
                  options={options}
                  divisionCode={form.division_code}
                  lineErrors={lineErrors}
                  previewLines={preview?.lines}
                  previewing={previewing}
                  keyword={keyword}
                  onChangeLine={changeLine}
                  onSelectItem={selectItem}
                  onAdd={addLine}
                  onRemove={removeLine}
                />
              </Grid>
              {fieldErrors.lines ? (
                <Grid item xs={12}>
                  <Typography variant="caption" color="error">
                    {fieldErrors.lines}
                  </Typography>
                </Grid>
              ) : null}
            </Grid>
          </SectionCard>

          {needsDp ? (
            <SectionCard title="Uang Muka Acuan" subtitle="DPP & PPh uang muka yang dipilih dipotong dari invoice ini" icon={<Wallet3 size={20} />}>
              {!form.bisnis_id || !form.pelanggan_id ? (
                <Alert severity="info">Pilih entitas dan pelanggan terlebih dahulu.</Alert>
              ) : dpLoading ? (
                <CircularProgress size={22} />
              ) : !dpCandidates.length ? (
                <Alert severity="warning">Belum ada invoice uang muka yang disetujui untuk pelanggan & entitas ini.</Alert>
              ) : (
                <Stack divider={<Divider flexItem />}>
                  {dpCandidates.map((dp) => {
                    const checked = form.dp_ref_ids.map(String).includes(String(dp.id));
                    return (
                      <FormControlLabel
                        key={dp.id}
                        disabled={Boolean(dp.used_by && !checked)}
                        control={
                          <Checkbox
                            checked={checked}
                            onChange={(e) =>
                              set("dp_ref_ids", e.target.checked ? [...form.dp_ref_ids, dp.id] : form.dp_ref_ids.filter((id) => String(id) !== String(dp.id)))
                            }
                          />
                        }
                        label={
                          <Box py={0.5}>
                            <Typography variant="body2" fontWeight={600}>
                              {dp.invoice_no} · DPP {money(dp.dpp)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(dp.invoice_date)}
                              {dp.contract_ref ? ` · Kontrak ${dp.contract_ref}` : ""}
                              {dp.used_by ? ` · dipakai di ${dp.used_by}` : ""}
                            </Typography>
                          </Box>
                        }
                      />
                    );
                  })}
                </Stack>
              )}
              {fieldErrors.dp_ref_ids ? (
                <Typography variant="caption" color="error">
                  {fieldErrors.dp_ref_ids}
                </Typography>
              ) : null}
            </SectionCard>
          ) : null}

          <Accordion disableGutters sx={accordionSx} expanded={customerOpen || customerHasError} onChange={(_, open) => setCustomerOpen(open)}>
            <AccordionSummary expandIcon={<ArrowDown2 size={18} />}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700} color={customerHasError ? "error" : undefined}>
                  Data Pajak Pelanggan
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Terisi otomatis dari master pelanggan — ubah bila perlu
                </Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <FormControlLabel control={<Switch checked={form.customer_is_pkp} onChange={(e) => set("customer_is_pkp", e.target.checked)} />} label="Pelanggan PKP" />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="NPWP (16 digit)"
                    value={form.customer_npwp}
                    onChange={(e) => set("customer_npwp", e.target.value.replace(/\D/g, "").slice(0, 16))}
                    error={Boolean(fieldErrors.customer_npwp)}
                    helperText={fieldErrors.customer_npwp || `${form.customer_npwp.length}/16`}
                    inputProps={{ inputMode: "numeric" }}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="NITKU (22 digit)"
                    value={form.customer_nitku}
                    onChange={(e) => set("customer_nitku", e.target.value.replace(/\D/g, "").slice(0, 22))}
                    error={Boolean(fieldErrors.customer_nitku)}
                    helperText={fieldErrors.customer_nitku || `${form.customer_nitku.length}/22 · kosong = NPWP + 000000`}
                    inputProps={{ inputMode: "numeric" }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" label="Nama di Faktur" value={form.customer_name} onChange={(e) => set("customer_name", e.target.value)} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" multiline label="Alamat Penagihan" value={form.customer_address} onChange={(e) => set("customer_address", e.target.value)} />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          <Accordion disableGutters sx={accordionSx} defaultExpanded={Boolean(form.notes || (form.contract_ref && !needsContract))}>
            <AccordionSummary expandIcon={<ArrowDown2 size={18} />}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  Keterangan Tambahan
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Opsional — no. kontrak & catatan internal
                </Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                {!needsContract ? (
                  <Grid item xs={12}>
                    <TextField fullWidth size="small" label="No. Kontrak / PO Pelanggan" value={form.contract_ref} onChange={(e) => set("contract_ref", e.target.value)} />
                  </Grid>
                ) : null}
                <Grid item xs={12}>
                  <TextField fullWidth size="small" multiline minRows={2} label="Catatan Internal" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        </Stack>
      </Grid>

      <Grid item xs={12} lg={4}>
        <Box sx={{ position: { lg: "sticky" }, top: { lg: 88 } }}>
          <SectionCard title="Ringkasan Pajak" subtitle="Dihitung server — DPP 2 desimal, PPN & PPh dibulatkan per rupiah" icon={<Calculator size={20} />}>
            <Stack spacing={1.25}>
              {previewing ? (
                <Typography variant="caption" color="text.secondary">
                  Menghitung…
                </Typography>
              ) : null}
              {previewError ? <Alert severity="error">{previewError.message}</Alert> : null}
              {!totals ? (
                <Typography variant="body2" color="text.secondary">
                  Pilih jenis jasa dan isi harga satuan untuk melihat perhitungan.
                </Typography>
              ) : (
                <>
                  {totals.dp_deduction ? (
                    <>
                      <TotalRow label="Nilai pekerjaan" value={totals.gross_dpp} />
                      <TotalRow label="Dikurangi uang muka" value={-totals.dp_deduction} color="error.main" />
                    </>
                  ) : null}
                  <TotalRow label="DPP" value={totals.dpp} />
                  <TotalRow label="DPP Nilai Lain" value={totals.dpp_other} hint={totals.dpp_factor ? `${totals.dpp_factor} × DPP` : null} />
                  <TotalRow label={`PPN ${Math.round((totals.ppn_rate || 0) * 100)}%`} value={totals.ppn} />
                  <Divider />
                  <TotalRow label="Total Tagihan" value={totals.total_billed} strong color="primary.main" />
                  {Object.entries(totals.pph_by_type || {}).map(([type, amount]) => (
                    <TotalRow key={type} label={`${PPH_LABELS[type] || type} dipotong`} value={-amount} color="error.main" />
                  ))}
                  <TotalRow label="Estimasi Diterima" value={totals.est_received} strong />
                </>
              )}
              {errors.length ? (
                <Alert severity="error" sx={{ mt: 1 }}>
                  <Typography variant="subtitle2" mb={0.5}>
                    Perlu dilengkapi sebelum diajukan
                  </Typography>
                  {errors.slice(0, 8).map((e, i) => (
                    <Typography key={`${e.code}-${i}`} variant="caption" display="block">
                      • {e.message}
                    </Typography>
                  ))}
                </Alert>
              ) : null}
              {warnings.length ? (
                <Alert severity="warning">
                  {warnings.map((w, i) => (
                    <Typography key={`${w.code}-${i}`} variant="caption" display="block">
                      • {w.message}
                    </Typography>
                  ))}
                </Alert>
              ) : null}
              {entity ? (
                <Typography variant="caption" color="text.secondary">
                  Diterbitkan oleh {entity.name}
                  {entity.company_code ? ` (${entity.company_code})` : ""}. Nomor final dibuat saat disetujui.
                </Typography>
              ) : null}
              <Stack spacing={1} pt={1}>
                <Button variant="outlined" onClick={() => save(false)} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
                  Simpan Draft
                </Button>
                <Button variant="contained" onClick={() => save(true)} disabled={saving || errors.length > 0 || !totals} startIcon={<Send2 size={18} />}>
                  Simpan & Ajukan
                </Button>
              </Stack>
            </Stack>
          </SectionCard>
        </Box>
      </Grid>
    </Grid>
  );
}
