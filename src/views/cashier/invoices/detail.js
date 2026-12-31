"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  CloseCircle,
  DocumentText,
  DocumentUpload,
  Edit2,
  MoneyRecive,
  NoteText,
  Receipt21,
  Send2,
  ShieldTick,
  TaskSquare,
  TickCircle,
  Trash,
  ArrowRotateLeft,
  Clock,
} from "iconsax-react";

import { deleteInvoice, invoiceAction, removeAttachment, useInvoiceDetail, useInvoiceOptions, voidPayment } from "api/ar-invoices";
import { openNotification } from "api/notification";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import BtnBack from "components/BtnBack";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";

import { AttachmentRow, ConfirmActionDialog, Field, ReasonDialog, SectionCard, StatusChip } from "./components";
import { AttachmentDialog, BupotDialog, EfakturDialog, PaymentDialog } from "./dialogs";
import WorkflowGuide from "./WorkflowGuide";
import AccountingCard from "./AccountingCard";
import { DetailsView } from "./LineDetails";
import {
  BILLING_LABELS,
  BUPOT_META,
  cleanMessage,
  EFAKTUR_META,
  formatDate,
  formatDateTime,
  LOG_LABELS,
  money,
  notifyError,
  notifySuccess,
  PPH_LABELS,
  STATUS_META,
} from "./utils";

const cellSx = { padding: "8px 10px", borderBottom: "1px solid", borderColor: "divider", verticalAlign: "top", fontSize: 13 };

function nextStepHint(header, permissions) {
  if (!header) return null;
  switch (header.status) {
    case "DRAFT":
      return { severity: "info", text: "Lengkapi rincian & lampiran pendukung, lalu ajukan untuk persetujuan." };
    case "SUBMITTED":
      return permissions.self_approve_blocked
        ? { severity: "warning", text: "Menunggu persetujuan pengguna lain — pembuat invoice tidak dapat menyetujui invoicenya sendiri." }
        : { severity: "warning", text: "Menunggu persetujuan. Setelah disetujui, nomor invoice final diterbitkan." };
    case "APPROVED":
    case "PARTIALLY_PAID":
    case "PAID": {
      const todo = [];
      if (header.ppn > 0 && !["ISSUED", "REPLACED"].includes(header.efaktur_status)) todo.push("unggah faktur pajak");
      if (header.status !== "PAID") todo.push("catat pembayaran");
      if (header.pph_total > 0 && header.bupot_status === "PENDING") todo.push("unggah bukti potong");
      if (header.bupot_status === "MISMATCH") todo.push("perbaiki bukti potong yang selisih");
      return todo.length
        ? { severity: "info", text: `Langkah berikutnya: ${todo.join(", ")}. Invoice selesai otomatis bila lunas dan dokumen pajak lengkap.` }
        : null;
    }
    case "CLOSED":
      return { severity: "success", text: `Invoice selesai ${formatDateTime(header.closed_at)} — lunas dan dokumen pajak lengkap.` };
    case "CANCELLED":
      return {
        severity: "error",
        text: `Dibatalkan oleh ${header.cancelled_by_name || "—"} (${formatDateTime(header.cancelled_at)}): ${header.cancel_reason || "—"}${
          header.efaktur_status === "CANCELLED" ? ". Pastikan faktur pajak juga dibatalkan di Coretax." : ""
        }`,
      };
    default:
      return null;
  }
}

function StatusStepper({ steps = [] }) {
  const activeIndex = Math.max(0, steps.findIndex((s) => s.state === "active"));
  return (
    <Box sx={{ overflowX: "auto", pb: 1 }}>
      <Stepper alternativeLabel activeStep={activeIndex} sx={{ minWidth: 640 }}>
        {steps.map((step) => (
          <Step key={step.key} completed={step.state === "done"} active={step.state === "active"}>
            <StepLabel
              error={step.key === "CANCELLED"}
              optional={
                step.state === "skipped" ? (
                  <Typography variant="caption" color="text.secondary">
                    Tidak berlaku
                  </Typography>
                ) : null
              }
              sx={step.state === "skipped" ? { opacity: 0.55 } : undefined}
            >
              {step.label}
            </StepLabel>
          </Step>
        ))}
      </Stepper>
    </Box>
  );
}

function TotalLine({ label, value, strong, color }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant={strong ? "subtitle1" : "body2"} fontWeight={strong ? 700 : 500}>
        {label}
      </Typography>
      <Typography variant={strong ? "subtitle1" : "body2"} fontWeight={strong ? 800 : 600} color={color} sx={{ whiteSpace: "nowrap" }}>
        {money(value)}
      </Typography>
    </Stack>
  );
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const { data, loading, error, refresh } = useInvoiceDetail(id, Boolean(id));
  const { options } = useInvoiceOptions(Boolean(data));
  const [dialog, setDialog] = useState(null);
  const [payload, setPayload] = useState(null);
  const [removing, setRemoving] = useState(false);

  const header = data?.header;
  const permissions = data?.permissions || {};
  const close = () => {
    setDialog(null);
    setPayload(null);
  };
  const onSaved = async (_result, message) => {
    close();
    notifySuccess(openNotification, message);
    await refresh();
  };
  const runAction = async (action, body = {}, message) => {
    await invoiceAction(header.id, action, body);
    await onSaved(null, message);
  };

  if (loading) {
    return (
      <Box py={8} display="flex" justifyContent="center">
        <CircularProgress />
      </Box>
    );
  }
  if (error || !header) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        Gagal memuat invoice. {error?.message || error?.diagnostic?.error}
      </Alert>
    );
  }

  const hint = nextStepHint(header, permissions);
  const supporting = data.attachments.filter((a) => !["FAKTUR_PAJAK", "BUKTI_POTONG"].includes(a.doc_type));
  const efakturFile = data.attachments.find((a) => a.doc_type === "FAKTUR_PAJAK");
  const bupotFile = data.attachments.find((a) => a.doc_type === "BUKTI_POTONG");
  const efMeta = EFAKTUR_META[header.efaktur_status] || EFAKTUR_META.NOT_ISSUED;
  const bpMeta = BUPOT_META[header.bupot_status] || BUPOT_META.PENDING;
  const division = options.divisions.find((d) => d.code === header.division_code);
  const serviceName = (code) => options.service_codes.find((s) => s.code === code)?.name;
  const revenueItemName = (code) => (code ? (options.revenue_items || []).find((i) => i.code === code)?.name || code : null);
  const detailColumnsOf = (code) => (options.revenue_items || []).find((i) => i.code === code)?.detail_columns;
  const afterApproval = ["APPROVED", "PARTIALLY_PAID", "PAID", "CLOSED", "CANCELLED"].includes(header.status);

  const handleRemoveAttachment = async (file) => {
    setRemoving(true);
    try {
      await removeAttachment(header.id, file.id);
      await onSaved(null, "Lampiran dihapus");
    } catch (err) {
      notifyError(openNotification, err);
    } finally {
      setRemoving(false);
    }
  };

  const actions = (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end">
      {permissions.can_edit ? (
        <Button size="small" variant="outlined" startIcon={<Edit2 size={16} />} component={Link} href={`/invoices/${header.id}/edit`}>
          Ubah
        </Button>
      ) : null}
      {permissions.can_delete ? (
        <Button size="small" color="error" variant="outlined" startIcon={<Trash size={16} />} onClick={() => setDialog("delete")}>
          Hapus
        </Button>
      ) : null}
      {permissions.can_submit ? (
        <Button size="small" variant="contained" startIcon={<Send2 size={16} />} onClick={() => setDialog("submit")}>
          Ajukan
        </Button>
      ) : null}
      {permissions.can_withdraw ? (
        <Button size="small" variant="outlined" startIcon={<ArrowRotateLeft size={16} />} onClick={() => setDialog("withdraw")}>
          Tarik Pengajuan
        </Button>
      ) : null}
      {permissions.can_reject ? (
        <Button size="small" color="error" variant="outlined" startIcon={<CloseCircle size={16} />} onClick={() => setDialog("reject")}>
          Tolak
        </Button>
      ) : null}
      {permissions.can_approve ? (
        <Button size="small" color="success" variant="contained" startIcon={<TickCircle size={16} />} onClick={() => setDialog("approve")}>
          Setujui
        </Button>
      ) : null}
      {permissions.self_approve_blocked ? (
        <Tooltip title="Pembuat invoice tidak dapat menyetujui invoicenya sendiri">
          <span>
            <Button size="small" variant="contained" color="success" disabled startIcon={<TickCircle size={16} />}>
              Setujui
            </Button>
          </span>
        </Tooltip>
      ) : null}
      {permissions.can_cancel ? (
        <Button size="small" color="error" startIcon={<CloseCircle size={16} />} onClick={() => setDialog("cancel")}>
          Batalkan
        </Button>
      ) : null}
    </Stack>
  );

  return (
    <>
      <Breadcrumbs
        custom
        heading={header.display_no}
        links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Invoices", to: "/invoices" }, { title: header.display_no }]}
      />

      <MainCard title={<BtnBack href="/invoices" />} secondary={actions} content>
        <Stack spacing={2.5}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={1.5}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h4">{header.display_no}</Typography>
                <StatusChip status={header.status} size="medium" />
                <Chip size="small" variant="outlined" label={BILLING_LABELS[header.billing_type] || header.billing_type} />
                {header.is_overdue ? <Chip size="small" color="error" label={`Lewat ${header.overdue_days} hari`} /> : null}
              </Stack>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {header.customer_name} · {header.bisnis_initial} {division ? `· ${division.prefix}` : ""} · Area {header.area_code}
              </Typography>
            </Box>
            <Box textAlign={{ md: "right" }}>
              <Typography variant="caption" color="text.secondary">
                Total Tagihan
              </Typography>
              <Typography variant="h4" color="primary.main">
                Rp {money(header.total_billed)}
              </Typography>
            </Box>
          </Stack>

          <StatusStepper steps={data.steps} />
          {hint ? <Alert severity={hint.severity}>{hint.text}</Alert> : null}
          {header.status === "DRAFT" && header.reject_reason ? (
            <Alert severity="warning">
              Ditolak oleh {header.rejected_by_name || "approver"} ({formatDateTime(header.rejected_at)}): {header.reject_reason}
            </Alert>
          ) : null}
          {header.warnings?.length && !["CLOSED", "CANCELLED"].includes(header.status) ? (
            <Alert severity="warning">
              {header.warnings.map((w, i) => (
                <Typography key={`${w.code}-${i}`} variant="body2">
                  • {cleanMessage(w.message)}
                </Typography>
              ))}
            </Alert>
          ) : null}

          <Grid container spacing={2.5}>
            <Grid item xs={12} lg={8}>
              <Stack spacing={2}>
                <SectionCard title="Informasi Invoice" icon={<NoteText size={20} />}>
                  <Grid container spacing={2}>
                    <Grid item xs={6} md={3}><Field label="Entitas" value={header.bisnis_name} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Divisi" value={division ? `${division.prefix} — ${division.name}` : header.division_code} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Tanggal Invoice" value={formatDate(header.invoice_date)} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Jatuh Tempo" value={`${formatDate(header.due_date)} (${header.payment_term_days} hari)`} /></Grid>
                    <Grid item xs={6} md={3}><Field label="No. Kontrak / PO" value={header.contract_ref} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Nilai Kontrak" value={header.contract_value ? money(header.contract_value) : null} /></Grid>
                    <Grid item xs={6} md={3}>
                      <Field label="Periode Kerja" value={header.work_period_from ? `${formatDate(header.work_period_from)} – ${formatDate(header.work_period_to)}` : null} />
                    </Grid>
                    <Grid item xs={6} md={3}><Field label="Pelanggan memotong PPh" value={header.pph_withheld_by_customer ? "Ya" : "Tidak"} /></Grid>
                    <Grid item xs={12}><Divider /></Grid>
                    <Grid item xs={12} md={4}><Field label="Pelanggan" value={`${header.customer_name || "—"}${header.customer_is_pkp ? " · PKP" : " · Non-PKP"}`} /></Grid>
                    <Grid item xs={6} md={4}><Field label="NPWP" value={header.customer_npwp} /></Grid>
                    <Grid item xs={6} md={4}><Field label="NITKU" value={header.customer_nitku} /></Grid>
                    <Grid item xs={12}><Field label="Alamat Penagihan" value={header.customer_address} /></Grid>
                    {header.notes ? (
                      <Grid item xs={12}><Field label="Catatan" value={header.notes} /></Grid>
                    ) : null}
                    <Grid item xs={12}><Divider /></Grid>
                    <Grid item xs={6} md={3}><Field label="Dibuat" value={`${header.created_by_name || "—"} · ${formatDateTime(header.created_at)}`} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Diajukan" value={header.submitted_at ? `${header.submitted_by_name || "—"} · ${formatDateTime(header.submitted_at)}` : null} /></Grid>
                    <Grid item xs={6} md={3}><Field label="Disetujui" value={header.approved_at ? `${header.approved_by_name || "—"} · ${formatDateTime(header.approved_at)}` : null} /></Grid>
                    <Grid item xs={6} md={3}><Field label="No. Draft" value={header.draft_no} /></Grid>
                  </Grid>
                </SectionCard>

                <SectionCard title="Nilai Invoice" icon={<Receipt21 size={20} />}>
                  {data.lines.length === 1 ? (
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}><Field label="Jenis Jasa" value={revenueItemName(data.lines[0].revenue_item_code)} /></Grid>
                      <Grid item xs={12} md={6}>
                        <Field label="Kode Jasa (pajak)" value={`${data.lines[0].service_code}${serviceName(data.lines[0].service_code) ? ` — ${serviceName(data.lines[0].service_code)}` : ""}`} />
                      </Grid>
                      <Grid item xs={12} md={6}><Field label="Uraian" value={data.lines[0].description} /></Grid>
                      <Grid item xs={6} md={3}>
                        <Field label="Qty × Harga" value={`${money(data.lines[0].qty)} ${data.lines[0].uom || ""} × ${money(data.lines[0].unit_price)}`} />
                      </Grid>
                      <Grid item xs={6} md={3}><Field label="Nilai (DPP)" value={money(data.lines[0].line_base)} emphasize /></Grid>
                      <Grid item xs={6} md={3}>
                        <Field
                          label="PPh"
                          value={data.lines[0].pph_amount ? `${money(data.lines[0].pph_amount)} (${PPH_LABELS[data.lines[0].pph_type] || data.lines[0].pph_type} ${(data.lines[0].pph_rate * 100).toLocaleString("id-ID")}%)` : "—"}
                        />
                      </Grid>
                      {data.lines[0].sbu_qualification ? (
                        <Grid item xs={6} md={3}><Field label="Kualifikasi SBU" value={data.lines[0].sbu_qualification.replace(/_/g, " ")} /></Grid>
                      ) : null}
                      {data.lines[0].is_reimbursement ? (
                        <Grid item xs={6} md={3}><Field label="Jenis" value="Penggantian biaya (reimburse)" /></Grid>
                      ) : null}
                      {data.lines[0].details?.length ? (
                        <Grid item xs={12}>
                          <DetailsView columns={detailColumnsOf(data.lines[0].revenue_item_code)} details={data.lines[0].details} />
                        </Grid>
                      ) : null}
                    </Grid>
                  ) : (
                  <Box sx={{ overflowX: "auto" }}>
                    <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& th": { ...cellSx, fontWeight: 700, bgcolor: "action.hover", textAlign: "left", whiteSpace: "nowrap" } }}>
                      <Box component="thead">
                        <Box component="tr">
                          <Box component="th">#</Box>
                          <Box component="th">Jasa & Uraian</Box>
                          <Box component="th" sx={{ textAlign: "right" }}>Qty</Box>
                          <Box component="th" sx={{ textAlign: "right" }}>Harga</Box>
                          <Box component="th" sx={{ textAlign: "right" }}>Nilai (DPP)</Box>
                          <Box component="th" sx={{ textAlign: "right" }}>PPh</Box>
                        </Box>
                      </Box>
                      <Box component="tbody">
                        {data.lines.map((line) => (
                          <Fragment key={line.id || line.line_no}>
                          <Box component="tr">
                            <Box component="td" sx={cellSx}>{line.line_no}</Box>
                            <Box component="td" sx={cellSx}>
                              <Typography variant="body2" fontWeight={600}>{line.description}</Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {line.revenue_item_code ? `${revenueItemName(line.revenue_item_code)} · ` : ""}
                                {line.service_code}
                                {serviceName(line.service_code) ? ` — ${serviceName(line.service_code)}` : ""}
                              </Typography>
                              <Stack direction="row" spacing={0.5} mt={0.5} flexWrap="wrap" useFlexGap>
                                {line.minimum_charge ? <Chip size="small" variant="outlined" label={`Min. ${money(line.minimum_charge)}`} /> : null}
                                {line.discount ? <Chip size="small" variant="outlined" label={`Diskon ${money(line.discount)}`} /> : null}
                                {line.gross_up_factor ? <Chip size="small" variant="outlined" label={`Gross-up ${String(line.gross_up_factor).replace(".", ",")}`} /> : null}
                                {line.is_reimbursement ? <Chip size="small" color="info" variant="outlined" label="Reimburse" /> : null}
                                {line.sbu_qualification ? <Chip size="small" variant="outlined" label={line.sbu_qualification.replace(/_/g, " ")} /> : null}
                              </Stack>
                            </Box>
                            <Box component="td" sx={{ ...cellSx, textAlign: "right", whiteSpace: "nowrap" }}>
                              {money(line.qty)} {line.uom}
                            </Box>
                            <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>{money(line.unit_price)}</Box>
                            <Box component="td" sx={{ ...cellSx, textAlign: "right", fontWeight: 700 }}>{money(line.line_base)}</Box>
                            <Box component="td" sx={{ ...cellSx, textAlign: "right", whiteSpace: "nowrap" }}>
                              {line.pph_amount ? (
                                <>
                                  {money(line.pph_amount)}
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    {PPH_LABELS[line.pph_type] || line.pph_type} {(line.pph_rate * 100).toLocaleString("id-ID")}%
                                  </Typography>
                                </>
                              ) : (
                                "—"
                              )}
                            </Box>
                          </Box>
                          {line.details?.length ? (
                            <Box component="tr">
                              <Box component="td" sx={cellSx} />
                              <Box component="td" colSpan={5} sx={{ ...cellSx, pt: 0 }}>
                                <DetailsView columns={detailColumnsOf(line.revenue_item_code)} details={line.details} />
                              </Box>
                            </Box>
                          ) : null}
                          </Fragment>
                        ))}
                      </Box>
                    </Box>
                  </Box>
                  )}
                  {data.dp_refs.length ? (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      Memotong uang muka:{" "}
                      {data.dp_refs.map((d, i) => (
                        <span key={d.id}>
                          {i ? ", " : ""}
                          <Link href={`/invoices/${d.id}`}>{d.invoice_no}</Link> (DPP {money(d.dpp)})
                        </span>
                      ))}
                    </Alert>
                  ) : null}
                </SectionCard>

                <SectionCard
                  title="Pembayaran"
                  subtitle="Penerimaan dari pelanggan"
                  icon={<MoneyRecive size={20} />}
                  action={
                    permissions.can_record_payment ? (
                      <Button size="small" variant="contained" startIcon={<MoneyRecive size={16} />} onClick={() => setDialog("payment")}>
                        Catat Pembayaran
                      </Button>
                    ) : null
                  }
                >
                  {!afterApproval ? (
                    <Typography variant="body2" color="text.secondary">Pembayaran dapat dicatat setelah invoice disetujui.</Typography>
                  ) : !data.payments.length ? (
                    <Typography variant="body2" color="text.secondary">Belum ada pembayaran.</Typography>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.25}>
                      {data.payments.map((p) => (
                        <Stack key={p.id} direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" sx={{ opacity: p.status === "VOID" ? 0.6 : 1 }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Typography variant="body2" fontWeight={700}>
                                {formatDate(p.paid_date)} · {money(p.amount_received)}
                              </Typography>
                              {p.status === "VOID" ? <Chip size="small" color="error" variant="outlined" label="Void" /> : null}
                            </Stack>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {p.bank_name || "—"}
                              {p.reference ? ` · Ref ${p.reference}` : ""}
                              {p.pph_withheld ? ` · PPh dipotong ${money(p.pph_withheld)}` : ""}
                              {p.fee_amount ? ` · Biaya bank ${money(p.fee_amount)}` : ""}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              Dicatat {p.created_by_name || "—"} · {formatDateTime(p.created_at)}
                              {p.status === "VOID" ? ` · Void oleh ${p.voided_by_name || "—"}: ${p.void_reason}` : ""}
                            </Typography>
                            {p.attachments.map((a) => (
                              <AttachmentRow key={a.id} file={a} />
                            ))}
                          </Box>
                          {/* Potongan dari Pelunasan BBM Afiliasi hanya bisa dibatalkan dari dokumen asalnya. */}
                          {p.fuel_settlement_id ? (
                            <Button size="small" component={Link} href={`/pelunasan-bbm-afiliasi/${p.fuel_settlement_id}`} sx={{ alignSelf: "flex-start" }}>
                              Lihat pelunasan
                            </Button>
                          ) : p.status === "POSTED" && permissions.can_void_payment ? (
                            <Button
                              size="small"
                              color="error"
                              sx={{ alignSelf: "flex-start" }}
                              onClick={() => {
                                setPayload(p);
                                setDialog("void");
                              }}
                            >
                              Void
                            </Button>
                          ) : null}
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </SectionCard>

                <SectionCard
                  title="Lampiran Pendukung"
                  subtitle="Kontrak, BAST, timesheet, laporan produksi, dokumen reimburse"
                  icon={<DocumentUpload size={20} />}
                  action={
                    permissions.can_upload_attachment && options.doc_types.some((d) => !d.dedicated && d.statuses.includes(header.status)) ? (
                      <Button size="small" variant="outlined" startIcon={<DocumentUpload size={16} />} onClick={() => setDialog("attachment")}>
                        Unggah
                      </Button>
                    ) : null
                  }
                >
                  {!supporting.length ? (
                    <Typography variant="body2" color="text.secondary">Belum ada lampiran.</Typography>
                  ) : (
                    supporting.map((file) => (
                      <AttachmentRow key={file.id} file={file} removing={removing} onRemove={permissions.can_remove_attachment ? handleRemoveAttachment : null} />
                    ))
                  )}
                </SectionCard>

                <SectionCard title="Riwayat" icon={<Clock size={20} />}>
                  <Stack spacing={1.25}>
                    {data.logs.map((log) => (
                      <Stack key={log.id} direction="row" spacing={1.5}>
                        <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: STATUS_META[log.to_status]?.color === "error" ? "error.main" : "primary.main", mt: 0.9, flexShrink: 0 }} />
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {LOG_LABELS[log.action] || log.action}
                            {log.to_status && log.from_status !== log.to_status ? ` → ${STATUS_META[log.to_status]?.label || log.to_status}` : ""}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {log.actor_name || "sistem"} · {formatDateTime(log.created_at)}
                          </Typography>
                          {log.note ? <Typography variant="caption" display="block">“{log.note}”</Typography> : null}
                          {log.payload?.invoice_no ? <Typography variant="caption" display="block">Nomor: {log.payload.invoice_no}</Typography> : null}
                          {log.payload?.efaktur_no ? <Typography variant="caption" display="block">Faktur: {log.payload.efaktur_no}</Typography> : null}
                          {log.payload?.bupot_no ? <Typography variant="caption" display="block">Bupot: {log.payload.bupot_no}</Typography> : null}
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                </SectionCard>
              </Stack>
            </Grid>

            <Grid item xs={12} lg={4}>
              <Stack spacing={2}>
                <SectionCard title="Ringkasan Tagihan" icon={<TaskSquare size={20} />}>
                  <Stack spacing={1}>
                    {header.dp_deduction ? (
                      <>
                        <TotalLine label="Nilai pekerjaan" value={header.gross_dpp} />
                        <TotalLine label="Dikurangi uang muka" value={-header.dp_deduction} color="error.main" />
                      </>
                    ) : null}
                    <TotalLine label="DPP" value={header.dpp} />
                    <TotalLine label={`DPP Nilai Lain (${header.dpp_factor || "—"})`} value={header.dpp_other} />
                    <TotalLine label={`PPN ${Math.round((header.ppn_rate || 0) * 100)}%`} value={header.ppn} />
                    <Divider />
                    <TotalLine label="Total Tagihan" value={header.total_billed} strong color="primary.main" />
                    {Object.entries(header.pph_by_type || {}).map(([type, amount]) => (
                      <TotalLine key={type} label={`${PPH_LABELS[type] || type}`} value={-amount} color="error.main" />
                    ))}
                    <TotalLine label="Estimasi Diterima" value={header.est_received} />
                    {afterApproval && header.status !== "CANCELLED" ? (
                      <>
                        <Divider />
                        <TotalLine label="Diterima" value={header.paid_amount} />
                        {header.pph_withheld_amount ? <TotalLine label="PPh dipotong pelanggan" value={header.pph_withheld_amount} /> : null}
                        {header.fee_amount ? <TotalLine label="Biaya bank" value={header.fee_amount} /> : null}
                        <TotalLine label="Sisa Tagihan" value={header.outstanding} strong color={header.outstanding > 0 ? "warning.main" : "success.main"} />
                      </>
                    ) : null}
                  </Stack>
                </SectionCard>

                <SectionCard
                  title="Faktur Pajak"
                  subtitle={header.ppn > 0 ? `Kode transaksi ${header.efaktur_transaction_code || "—"}` : "Invoice tanpa PPN"}
                  icon={<DocumentText size={20} />}
                  action={
                    permissions.can_manage_efaktur ? (
                      <Button size="small" variant={header.efaktur_no ? "outlined" : "contained"} onClick={() => setDialog("efaktur")}>
                        {header.efaktur_no ? "Perbarui" : "Unggah"}
                      </Button>
                    ) : null
                  }
                >
                  <Stack spacing={1.25}>
                    <Chip size="small" color={efMeta.color} label={efMeta.label} sx={{ alignSelf: "flex-start" }} />
                    {!afterApproval ? (
                      <Typography variant="body2" color="text.secondary">Diunggah setelah invoice disetujui.</Typography>
                    ) : (
                      <>
                        <Field label="Nomor Faktur" value={header.efaktur_no} />
                        <Stack direction="row" spacing={3}>
                          <Field label="Tanggal" value={header.efaktur_date ? formatDate(header.efaktur_date) : null} />
                          <Field label="Masa SPT" value={header.spt_period} />
                        </Stack>
                        {efakturFile ? <AttachmentRow file={efakturFile} /> : null}
                      </>
                    )}
                  </Stack>
                </SectionCard>

                <SectionCard
                  title="Bukti Potong PPh"
                  subtitle={header.pph_total > 0 ? `PPh invoice ${money(header.pph_total)}` : "Tidak ada PPh yang dipotong"}
                  icon={<ShieldTick size={20} />}
                  action={
                    permissions.can_manage_bupot ? (
                      <Button size="small" variant={header.bupot_no ? "outlined" : "contained"} onClick={() => setDialog("bupot")}>
                        {header.bupot_no ? "Perbarui" : "Unggah"}
                      </Button>
                    ) : null
                  }
                >
                  <Stack spacing={1.25}>
                    <Chip size="small" color={bpMeta.color} label={bpMeta.label} sx={{ alignSelf: "flex-start" }} />
                    {!afterApproval ? (
                      <Typography variant="body2" color="text.secondary">Diunggah setelah invoice disetujui (sebelum atau sesudah pembayaran).</Typography>
                    ) : header.pph_total > 0 ? (
                      <>
                        <Field label="Nomor Bukti Potong" value={header.bupot_no} />
                        <Stack direction="row" spacing={3}>
                          <Field label="Tanggal" value={header.bupot_date ? formatDate(header.bupot_date) : null} />
                          <Field label="Nominal" value={header.bupot_amount !== null ? money(header.bupot_amount) : null} />
                        </Stack>
                        {header.bupot_status === "MISMATCH" ? (
                          <Alert severity="error">Nominal bukti potong selisih lebih dari Rp1.000 dari PPh invoice. Minta pembetulan ke pelanggan.</Alert>
                        ) : null}
                        {bupotFile ? <AttachmentRow file={bupotFile} /> : null}
                      </>
                    ) : null}
                  </Stack>
                </SectionCard>

                <AccountingCard accounting={data.accounting} status={header.status} />

                <WorkflowGuide steps={data.steps} status={header.status} />
              </Stack>
            </Grid>
          </Grid>
        </Stack>
      </MainCard>

      <ConfirmActionDialog
        open={dialog === "submit"}
        title="Ajukan Invoice"
        message="Invoice akan dikunci dan dikirim untuk persetujuan. Perubahan setelah ini harus melalui penolakan atau penarikan pengajuan."
        warnings={header.warnings || []}
        confirmLabel="Ajukan"
        onClose={close}
        onConfirm={() => runAction("submit", {}, "Invoice diajukan untuk persetujuan")}
      />
      <ConfirmActionDialog
        open={dialog === "withdraw"}
        title="Tarik Pengajuan"
        message="Invoice kembali menjadi Draft dan dapat diubah lagi."
        confirmLabel="Tarik"
        onClose={close}
        onConfirm={() => runAction("withdraw", {}, "Pengajuan ditarik")}
      />
      <ConfirmActionDialog
        open={dialog === "approve"}
        title="Setujui Invoice"
        message={`Nomor invoice final akan diterbitkan untuk ${header.bisnis_initial} tahun ${String(header.invoice_date).slice(0, 4)}. Total tagihan Rp ${money(header.total_billed)}.`}
        warnings={header.warnings || []}
        confirmLabel="Setujui & Terbitkan Nomor"
        color="success"
        onClose={close}
        onConfirm={() => runAction("approve", {}, "Invoice disetujui")}
      />
      <ConfirmActionDialog
        open={dialog === "delete"}
        title="Hapus Draft"
        message="Draft invoice akan dihapus dari daftar."
        confirmLabel="Hapus"
        color="error"
        onClose={close}
        onConfirm={async () => {
          await deleteInvoice(header.id);
          notifySuccess(openNotification, "Draft dihapus");
          router.push("/invoices");
        }}
      />
      <ReasonDialog
        open={dialog === "reject"}
        title="Tolak Invoice"
        description="Invoice kembali menjadi Draft. Alasan ditampilkan ke pembuat invoice."
        confirmLabel="Tolak"
        onClose={close}
        onSubmit={(reason) => runAction("reject", { reason }, "Invoice ditolak")}
      />
      <ReasonDialog
        open={dialog === "cancel"}
        title="Batalkan Invoice"
        description={
          header.efaktur_status === "ISSUED" || header.efaktur_status === "REPLACED"
            ? "Faktur pajak sudah terbit — setelah dibatalkan di sini, batalkan juga faktur di Coretax."
            : "Invoice dibatalkan permanen. Nomor invoice yang sudah terbit tidak dipakai ulang."
        }
        confirmLabel="Batalkan Invoice"
        onClose={close}
        onSubmit={(reason) => runAction("cancel", { reason }, "Invoice dibatalkan")}
      />
      <ReasonDialog
        open={dialog === "void"}
        title="Void Pembayaran"
        description={payload ? `Pembayaran ${formatDate(payload.paid_date)} sebesar ${money(payload.amount_received)} akan dibatalkan dan sisa tagihan dihitung ulang.` : ""}
        confirmLabel="Void"
        onClose={close}
        onSubmit={async (reason) => {
          await voidPayment(header.id, payload.id, reason);
          await onSaved(null, "Pembayaran di-void");
        }}
      />
      <EfakturDialog open={dialog === "efaktur"} header={header} onClose={close} onSaved={onSaved} />
      <BupotDialog open={dialog === "bupot"} header={header} onClose={close} onSaved={onSaved} />
      <PaymentDialog open={dialog === "payment"} header={header} banks={options.banks} onClose={close} onSaved={onSaved} />
      <AttachmentDialog open={dialog === "attachment"} header={header} docTypes={options.doc_types} onClose={close} onSaved={onSaved} />
    </>
  );
}
