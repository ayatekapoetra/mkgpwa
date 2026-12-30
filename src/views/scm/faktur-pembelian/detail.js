"use client";

import { useState } from "react";
import Link from "next/link";
import DetailActions from "./DetailActions";
import P2pPanel from "./P2pPanel";
import { useParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { DocumentText, Edit, Gallery, Receipt2 } from "iconsax-react";

import {
  useCorrectionHistory,
  useFakturPembelianDetail,
} from "api/faktur-pembelian";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import BtnBack from "components/BtnBack";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";


import CorrectionFormDialog, { CORRECTION_FIELD_LABEL } from "views/scm/faktur-pembelian/CorrectionFormDialog";

import {
  formatDate,
  INSTALLMENT_LABELS,
  money,
  TOP_TYPE_LABELS,
} from "./utils";

const Field = ({ label, value }) => (
  <Stack spacing={0.25}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={600}>
      {value ?? "—"}
    </Typography>
  </Stack>
);

export default function FakturPembelianDetailPage() {
  const params = useParams();
  const id = params?.id;
  const { row, loading, error, refresh } = useFakturPembelianDetail(id, Boolean(id));
  const { corrections, audits, refresh: refreshHistory } = useCorrectionHistory(
    id,
    Boolean(id),
  );
  const permissions = row?.permissions || {};
  const [correctionOpen, setCorrectionOpen] = useState(false);

  const header = row?.header || null;
  const termins = row?.termins || [];
  const payments = row?.payments || [];
  const logs = row?.reschedule_logs || [];
  const attachments = row?.attachments || [];
  const items = row?.items || [];



  // No. invoice vendor, tanggal faktur, penerima, rekening & bank hanya lewat koreksi (maker-checker).
  // APEXT-001: faktur Invoice Eksternal tidak dikoreksi di sini (server menolak 409 USE_EXT_INVOICE_CANCEL).
  const canRequestCorrection = Boolean(permissions.can_request_correction) && !["manual_ext", "fuel_receipt"].includes(row?.header?.source_type);
  const pendingCorrection = corrections.find((c) => c.status === "MENUNGGU_VERIFIKASI") || null;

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
        Gagal memuat faktur pembelian. {error?.message}
      </Alert>
    );
  }

  return (
    <>
      <Breadcrumbs
        custom
        heading={header.kdfb || "Faktur Pembelian"}
        links={[
          { title: "Home", to: APP_DEFAULT_PATH },
          { title: "Chasier" },
          { title: "Faktur Pembelian", to: "/faktur-pembelian" },
          { title: header.kdfb || String(id) },
        ]}
      />

      <MainCard
        title={<BtnBack href="/faktur-pembelian" />}
        secondary={
          <Stack direction="row" spacing={1} alignItems="center">
            {canRequestCorrection ? (
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<Edit size={16} />}
                onClick={() => setCorrectionOpen(true)}
              >
                Ajukan Koreksi
              </Button>
            ) : null}
            <Chip
              size="small"
              color={Number(header.sisa) > 0 ? "warning" : "success"}
              label={Number(header.sisa) > 0 ? "Belum Lunas" : "Lunas"}
            />
          </Stack>
        }
        content
      >
        <Box
          sx={{
            p: { xs: 2, md: 2.5 },
            borderRadius: 3,
            color: "common.white",
            background: "linear-gradient(135deg, #19324d 0%, #285f78 58%, #2b8b87 100%)",
            boxShadow: "0 16px 36px rgba(25, 50, 77, .18)",
          }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: "rgba(255,255,255,.16)",
                }}
              >
                <Receipt2 size={26} />
              </Box>
              <Box>
                <Typography variant="overline" sx={{ opacity: 0.72, letterSpacing: 1.2 }}>
                  Faktur Pembelian
                </Typography>
                <Typography variant="h4" fontWeight={800}>
                  {header.kdfb || `#${header.id}`}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.78, mt: 0.25 }}>
                  {header.pemasok_nama || "Pemasok tidak tersedia"}
                </Typography>
              </Box>
            </Stack>
            <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
              <Typography variant="caption" sx={{ opacity: 0.72 }}>
                Sisa tagihan
              </Typography>
              <Typography variant="h3" fontWeight={900}>
                Rp {money(header.sisa)}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.78 }}>
                dari Rp {money(header.grandtotal)}
              </Typography>
            </Box>
          </Stack>
        </Box>

        {pendingCorrection && (
          <Alert
            severity="warning"
            sx={{ mt: 2 }}
            action={
              <Button component={Link} href="/faktur-pembelian/koreksi" color="inherit" size="small">
                Buka antrian
              </Button>
            }
          >
            Pengajuan koreksi #{pendingCorrection.id} menunggu persetujuan. Perubahan belum berlaku dan
            faktur belum dapat di-rollback sampai pengajuan diputuskan.
          </Alert>
        )}

        <Grid container spacing={2} mt={1.5}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" mb={1.5}>
                  Informasi Dokumen
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Field
                      label="Sumber"
                      value={
                        header.source_type === "po"
                          ? `PO ${header.no_po || ""}`.trim()
                          : header.source_type === "pd"
                            ? `PD ${header.nopd || ""}`.trim()
                            : header.source_type === "manual_ext"
                              ? `Invoice Masukan${header.partner?.nama ? ` — ${header.partner.nama}` : ""}`
                              : header.source_type === "fuel_receipt"
                                ? "Invoice Masukan (Pembelian BBM)"
                                : "Manual"
                      }
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Field label="No. Invoice Vendor" value={header.kode} />
                      {canRequestCorrection ? (
                        <Tooltip title="Ajukan koreksi No. Invoice Vendor">
                          <IconButton size="small" onClick={() => setCorrectionOpen(true)}>
                            <Edit size={14} />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                    </Stack>
                  </Grid>
                  <Grid item xs={12}>
                    <Field label="Catatan / Narasi" value={header.narasi} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field label="Bisnis Unit" value={header.bisnis_nama} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field label="Cabang" value={header.cabang_nama} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field label="Tanggal Faktur" value={formatDate(header.date_faktur)} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field
                      label="Jatuh Tempo"
                      value={formatDate(header.next_due_date || header.due_date)}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <Field label="Skema" value={TOP_TYPE_LABELS[header.top_type] || header.top_type} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field label="Metode" value={header.metode} />
                  </Grid>
                  <Grid item xs={6}>
                    <Field
                      label="Status Termin"
                      value={INSTALLMENT_LABELS[header.installment_status] || header.installment_status}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <Field
                      label="Umur"
                      value={header.aging_days ? `${header.aging_days} hari` : "—"}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Field
                      label="Rencana Pembayaran"
                      value={header.planned ? header.planned_kdbayar : "Belum direncanakan"}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                  <DocumentText size={18} />
                  <Typography variant="h6">Nilai</Typography>
                </Stack>
                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Grand Total</Typography>
                    <Typography variant="body2" fontWeight={600}>{money(header.grandtotal)}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Potongan</Typography>
                    <Typography variant="body2" fontWeight={600}>{money(header.potongan)}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">PPN</Typography>
                    <Typography variant="body2" fontWeight={600}>{money(header.ppn_rp)}</Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Sisa</Typography>
                    <Typography variant="body2" fontWeight={800} color="warning.main">
                      {money(header.sisa)}
                    </Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card variant="outlined" sx={{ mt: 2 }}>
          <CardContent>
            <Typography variant="h6" mb={1.5}>
              Item Faktur
            </Typography>
            <Box sx={{ overflowX: "auto" }}>
              <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <Box component="thead">
                  <Box component="tr">
                    {["Barang", "COA", "Qty", "Satuan", "Harga", "PPN", "Subtotal"].map((h) => (
                      <Box
                        component="th"
                        key={h}
                        sx={{ textAlign: "left", p: 1, borderBottom: "1px solid", borderColor: "divider" }}
                      >
                        {h}
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Box component="tbody">
                  {items.map((it) => (
                    <Box component="tr" key={it.id}>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                        {it.barang_kode ? `${it.barang_kode} — ` : ""}
                        {it.barang_nama || it.description || "—"}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                        {it.kode_coa || "—"}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                        {it.qty}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                        {it.stn || "—"}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider", textAlign: "right" }}>
                        {money(it.harga_stn)}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider", textAlign: "right" }}>
                        {money(it.ppn_rp)}
                      </Box>
                      <Box component="td" sx={{ p: 1, borderBottom: "1px solid", borderColor: "divider", textAlign: "right" }}>
                        {money(it.subtotal)}
                      </Box>
                    </Box>
                  ))}
                  {!items.length ? (
                    <Box component="tr">
                      <Box component="td" colSpan={7} sx={{ p: 2, textAlign: "center", color: "text.secondary" }}>
                        Tidak ada item.
                      </Box>
                    </Box>
                  ) : null}
                </Box>
              </Box>
            </Box>
          </CardContent>
        </Card>

        <Grid container spacing={2} mt={0.5}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" mb={1.5}>Termin</Typography>
                {termins.length ? (
                  <Stack spacing={1}>
                    {termins.map((t) => (
                      <Stack key={t.id} direction="row" justifyContent="space-between">
                        <Typography variant="body2">
                          Termin {t.termin_no} ({t.termin_type})
                        </Typography>
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" fontWeight={600}>{money(t.nominal)}</Typography>
                          <Chip size="small" label={t.status} />
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Faktur ini tidak memiliki termin.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" mb={1.5}>Riwayat Pembayaran</Typography>
                {payments.length ? (
                  <Stack spacing={1}>
                    {payments.map((p) => (
                      <Stack key={`${p.payment_id}-${p.kdbayar}`} direction="row" justifyContent="space-between">
                        <Stack>
                          <Typography variant="body2" fontWeight={600}>{p.kdbayar}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(p.date_paid || p.trx_date)} · {p.tipe_paid || "—"}
                          </Typography>
                        </Stack>
                        <Stack alignItems="flex-end">
                          <Typography variant="body2">{money(p.nilai)}</Typography>
                          <Chip
                            size="small"
                            color={p.status === "posted" ? "success" : "warning"}
                            label={p.status === "posted" ? "Posted" : "Rencana"}
                          />
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada pembayaran.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" mb={1.5}>Riwayat Penjadwalan Ulang</Typography>
                {logs.length ? (
                  <Stack spacing={1}>
                    {logs.map((l) => (
                      <Stack key={l.id} spacing={0.25}>
                        <Typography variant="body2">
                          {formatDate(l.old_due_date)} → {formatDate(l.new_due_date)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {l.reason || "—"} · {l.rescheduled_at || "—"}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada perubahan jatuh tempo.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                  <Gallery size={18} />
                  <Typography variant="h6">Lampiran</Typography>
                </Stack>
                {attachments.length ? (
                  <Stack spacing={1}>
                    {attachments.map((a) => (
                      <Box
                        key={a.id}
                        component="a"
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ color: "primary.main", fontSize: 13 }}
                      >
                        {a.name || `Lampiran ${a.id}`}
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada lampiran.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        <P2pPanel poId={header.reff_po} fakturId={header.id || id} />
      </MainCard>

      <CorrectionFormDialog
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        faktur={header}
        onSuccess={async () => {
          await Promise.all([refresh(), refreshHistory()]);
        }}
      />

      {(corrections.length > 0 || audits.length > 0) && (
        <Card variant="outlined" sx={{ mt: 2, borderRadius: 2.5 }}>
          <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
              <DocumentText size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={800}>
                  Riwayat Koreksi
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Pengajuan, keputusan, dan jejak audit faktur ini
                </Typography>
              </Box>
            </Stack>
            <Divider sx={{ mb: 2 }} />

            {corrections.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Belum ada pengajuan koreksi.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {corrections.map((c) => (
                  <Box
                    key={c.id}
                    sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: "divider" }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      flexWrap="wrap"
                      gap={1}
                    >
                      <Typography variant="body2" fontWeight={700}>
                        #{c.id} ·{" "}
                        {c.tipe_koreksi === "FULL" ? "Koreksi nominal (lama)" : "Koreksi data faktur"}
                      </Typography>
                      <Chip
                        size="small"
                        label={
                          c.status === "MENUNGGU_VERIFIKASI"
                            ? "Menunggu verifikasi"
                            : c.status === "DISETUJUI"
                              ? "Disetujui"
                              : "Ditolak"
                        }
                        color={
                          c.status === "MENUNGGU_VERIFIKASI"
                            ? "warning"
                            : c.status === "DISETUJUI"
                              ? "success"
                              : "error"
                        }
                      />
                    </Stack>
                    <Typography variant="body2" sx={{ mt: 0.75 }}>
                      {c.alasan}
                    </Typography>
                    {Array.isArray(c.perubahan) && c.perubahan.map((p) => (
                      <Typography key={p.field} variant="caption" display="block" sx={{ overflowWrap: "anywhere" }}>
                        {CORRECTION_FIELD_LABEL[p.field] || p.field}: {p.sebelum ?? "—"} → {p.sesudah ?? "—"}
                      </Typography>
                    ))}
                    {c.alasan_penolakan && (
                      <Typography variant="caption" color="error" display="block" sx={{ mt: 0.5 }}>
                        Alasan penolakan: {c.alasan_penolakan}
                      </Typography>
                    )}
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                      sx={{ mt: 0.5 }}
                    >
                      Diajukan: {c.requested_by_nama || `#${c.requested_by}`}
                      {c.approved_at
                        ? ` · Diputuskan: ${c.approved_by_nama || `#${c.approved_by}`}`
                        : ""}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}

            {audits.length > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Audit trail
                </Typography>
                <Stack spacing={0.75} sx={{ mt: 1 }}>
                  {audits.map((a) => (
                    <Stack
                      key={a.id}
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      flexWrap="wrap"
                    >
                      <Chip size="small" variant="outlined" label={a.aksi} />
                      <Typography variant="caption" color="text.secondary">
                        {a.actor_name || `#${a.actor_id}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(a.created_at)}
                      </Typography>
                      {a.catatan && (
                        <Typography variant="caption" color="text.secondary">
                          · {a.catatan}
                        </Typography>
                      )}
                    </Stack>
                  ))}
                </Stack>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <DetailActions key={id} id={id} header={header} permissions={permissions} refresh={refresh} />

    </>
  );
}
