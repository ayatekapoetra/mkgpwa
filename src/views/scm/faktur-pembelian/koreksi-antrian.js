"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Pagination,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { ArrowRight2, CloseCircle, DocumentText, InfoCircle, Refresh, ShieldTick, TickCircle } from "iconsax-react";

import {
  approveInvoiceCorrection,
  correctionErrorMessage,
  rejectInvoiceCorrection,
  useCorrectionQueue,
} from "api/faktur-pembelian";
import { openNotification } from "api/notification";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";
import { formatRelative } from "views/integration-issues/presentation";

import { CORRECTION_FIELD_LABEL } from "./CorrectionFormDialog";
import { money } from "./utils";

const PER_PAGE = 20;

const STATUS_TABS = [
  { value: "MENUNGGU_VERIFIKASI", label: "Menunggu", color: "warning" },
  { value: "DISETUJUI", label: "Disetujui", color: "success" },
  { value: "DITOLAK", label: "Ditolak", color: "error" },
];
const STATUS_META = Object.fromEntries(STATUS_TABS.map((t) => [t.value, t]));

const dateTimeId = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
};

const shown = (value) => (value === null || value === undefined || value === "" ? "—" : String(value));

/* -------------------------------------------------------------------------- */
/* Header: fungsi & dampak                                                     */
/* -------------------------------------------------------------------------- */

function InfoColumn({ icon, title, color, children }) {
  return (
    <Stack spacing={1} sx={{ height: "100%" }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Box sx={{ color, display: "flex" }}>{icon}</Box>
        <Typography variant="subtitle2" fontWeight={700}>
          {title}
        </Typography>
      </Stack>
      <Box component="ul" sx={{ m: 0, pl: 2.5, "& li": { mb: 0.5 } }}>
        {children}
      </Box>
    </Stack>
  );
}

function FeatureHeader({ canApprove }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5, mb: 2 }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1.5} mb={2}>
          <Box>
            <Typography variant="h5" fontWeight={800}>
              Antrian Koreksi Faktur
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 760 }}>
              Tempat memverifikasi pengajuan perubahan data dokumen faktur pembelian. Perubahan yang diajukan dari
              halaman detail faktur <b>belum berlaku</b> sampai disetujui di sini oleh user lain (pembuat ≠ penyetuju).
            </Typography>
          </Box>
          <Box>
            <Chip
              icon={<ShieldTick size={16} />}
              color={canApprove ? "success" : "default"}
              variant={canApprove ? "filled" : "outlined"}
              label={canApprove ? "Anda dapat menyetujui" : "Hanya dapat melihat"}
            />
          </Box>
        </Stack>

        <Grid container spacing={2.5}>
          <Grid item xs={12} md={4}>
            <InfoColumn icon={<DocumentText size={18} />} title="Yang dikoreksi di sini" color="primary.main">
              <li><Typography variant="body2">No. invoice vendor &amp; tanggal faktur (dokumen pajak)</Typography></li>
              <li><Typography variant="body2">Penerima, no. rekening, dan bank (tujuan pembayaran)</Typography></li>
            </InfoColumn>
          </Grid>
          <Grid item xs={12} md={4}>
            <InfoColumn icon={<TickCircle size={18} />} title="Dampak bila disetujui" color="success.main">
              <li><Typography variant="body2">Data faktur langsung diperbarui dan tercatat di audit trail.</Typography></li>
              <li><Typography variant="body2">Pembayaran yang dibuat setelahnya memakai rekening/bank/penerima baru.</Typography></li>
              <li><Typography variant="body2"><b>Nilai faktur dan jurnal di AkunApp tidak berubah.</b></Typography></li>
            </InfoColumn>
          </Grid>
          <Grid item xs={12} md={4}>
            <InfoColumn icon={<InfoCircle size={18} />} title="Perlu diketahui" color="warning.main">
              <li><Typography variant="body2">Bila ditolak, faktur tetap seperti semula; alasan penolakan tampil di detail faktur.</Typography></li>
              <li><Typography variant="body2">Selama menunggu, faktur tidak dapat di-rollback.</Typography></li>
              <li><Typography variant="body2">Catatan &amp; jatuh tempo diedit langsung. Nominal salah → Rollback faktur lalu buat ulang.</Typography></li>
            </InfoColumn>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Kartu pengajuan                                                              */
/* -------------------------------------------------------------------------- */

function ChangesTable({ row }) {
  if (row.tipe_koreksi === "FULL") {
    return (
      <Alert severity="error" variant="outlined">
        Pengajuan koreksi nominal (format lama) — tidak dapat disetujui lagi. Tolak pengajuan ini, lalu lakukan Rollback
        faktur dan buat ulang dengan nilai yang benar.
      </Alert>
    );
  }
  const changes = Array.isArray(row.perubahan) ? row.perubahan : [];
  if (!changes.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Rincian perubahan tidak tersedia.
      </Typography>
    );
  }
  return (
    <Box sx={{ overflowX: "auto", border: 1, borderColor: "divider", borderRadius: 1.5 }}>
      <Table size="small" sx={{ minWidth: 420 }}>
        <TableHead>
          <TableRow sx={{ "& th": { bgcolor: "action.hover", fontWeight: 700, fontSize: 12 } }}>
            <TableCell sx={{ width: "28%" }}>Data</TableCell>
            <TableCell sx={{ width: "33%" }}>Sebelum</TableCell>
            <TableCell sx={{ width: 32 }} />
            <TableCell>Sesudah</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {changes.map((c) => (
            <TableRow key={c.field} sx={{ "&:last-child td": { borderBottom: 0 } }}>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {CORRECTION_FIELD_LABEL[c.field] || c.field}
                </Typography>
              </TableCell>
              <TableCell sx={{ color: "text.secondary", textDecoration: c.sebelum ? "line-through" : "none", overflowWrap: "anywhere" }}>
                {shown(c.sebelum)}
              </TableCell>
              <TableCell sx={{ color: "text.disabled", px: 0 }}>
                <ArrowRight2 size={14} />
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "success.dark", overflowWrap: "anywhere" }}>{shown(c.sesudah)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

function CorrectionCard({ row, canApprove, busy, onApprove, onReject }) {
  const status = STATUS_META[row.status] || { label: row.status, color: "default" };
  const pending = row.status === "MENUNGGU_VERIFIKASI";
  const inactive = row.faktur_aktif === "N";
  const own = Boolean(row.is_own_request);
  const canDecide = canApprove && !own;

  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 2, borderLeft: 4, borderLeftColor: `${status.color === "default" ? "grey" : status.color}.main` }}
    >
      <CardContent sx={{ p: { xs: 1.75, md: 2.25 }, "&:last-child": { pb: { xs: 1.75, md: 2.25 } } }}>
        <Stack spacing={1.75}>
          {/* Baris judul */}
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography
                  variant="subtitle1"
                  fontWeight={800}
                  component={Link}
                  href={`/faktur-pembelian/${row.faktur_id}`}
                  sx={{ color: "primary.main", textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
                >
                  {row.faktur_kode || `Faktur #${row.faktur_id}`}
                </Typography>
                <Chip size="small" color={status.color} label={status.label} />
                {inactive && <Chip size="small" variant="outlined" color="error" label="Faktur sudah di-rollback" />}
                {own && <Chip size="small" variant="outlined" color="info" label="Pengajuan Anda" />}
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }} noWrap>
                {row.pemasok_nama || "Pemasok tidak tersedia"} · Rp {money(row.faktur_grandtotal)}
              </Typography>
            </Box>
            <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                Pengajuan #{row.id}
              </Typography>
              <Typography variant="body2">
                <b>{row.requested_by_nama || `User #${row.requested_by}`}</b>
              </Typography>
              <Tooltip title={dateTimeId(row.requested_at)}>
                <Typography variant="caption" color="text.secondary">
                  {formatRelative(row.requested_at)}
                </Typography>
              </Tooltip>
            </Box>
          </Stack>

          <ChangesTable row={row} />

          {/* Alasan */}
          <Box sx={{ bgcolor: "action.hover", borderRadius: 1.5, px: 1.5, py: 1 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              Alasan pengajuan
            </Typography>
            <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
              {row.alasan || "—"}
            </Typography>
          </Box>

          {row.status === "DITOLAK" && row.alasan_penolakan && (
            <Alert severity="error" icon={<CloseCircle size={18} />}>
              <b>Alasan penolakan:</b> {row.alasan_penolakan}
            </Alert>
          )}

          {/* Footer: keputusan / aksi */}
          {!pending ? (
            <Typography variant="caption" color="text.secondary">
              {status.label} oleh <b>{row.approved_by_nama || (row.approved_by ? `User #${row.approved_by}` : "—")}</b> ·{" "}
              {dateTimeId(row.approved_at)}
            </Typography>
          ) : (
            <>
              <Divider />
              <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} justifyContent="flex-end">
                {!canDecide && (
                  <Typography variant="caption" color="text.secondary" sx={{ alignSelf: "center", mr: "auto" }}>
                    {own
                      ? "Ini pengajuan Anda — harus diputuskan oleh user lain yang memiliki izin Approve."
                      : "Butuh izin Approve pada menu Antrian Koreksi Faktur untuk memutuskan."}
                  </Typography>
                )}
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<CloseCircle size={16} />}
                  disabled={!canDecide || busy}
                  onClick={() => onReject(row)}
                >
                  Tolak
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<TickCircle size={16} />}
                  disabled={!canDecide || busy || row.tipe_koreksi === "FULL" || inactive}
                  onClick={() => onApprove(row)}
                >
                  Setujui
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Halaman                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Antrian approval koreksi faktur (PRD-APINV-002 AC-14).
 *
 * Hak setujui/tolak = izin Approve pada menu "Antrian Koreksi Faktur" (dikirim server
 * sebagai permissions.can_approve_correction). Backend menolak self-approval (BR-08).
 */
export default function KoreksiAntrianPage() {
  const [status, setStatus] = useState("MENUNGGU_VERIFIKASI");
  const [page, setPage] = useState(1);
  const { rows, counts, lastPage, permissions, loading, validating, error, refresh } = useCorrectionQueue({
    status,
    page,
    limit: PER_PAGE,
  });

  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const canApprove = Boolean(permissions?.can_approve_correction);

  const notify = (color, title, message) => openNotification({ open: true, title, message, alert: { color } });
  // Error ditampilkan lebih lama agar pesan, saran, dan kode sempat dibaca.
  const notifyError = (title, err) =>
    openNotification({ open: true, title, message: correctionErrorMessage(err), alert: { color: "error" }, autoHideDuration: 10000 });

  const handleApprove = async () => {
    if (!approveTarget) return;
    try {
      setBusy(true);
      await approveInvoiceCorrection(approveTarget.id, {});
      notify("success", "Berhasil", "Koreksi disetujui dan diterapkan ke faktur.");
      setApproveTarget(null);
      await refresh();
    } catch (err) {
      notifyError(`Gagal menyetujui koreksi ${approveTarget.faktur_kode || ""}`.trim(), err);
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    try {
      setBusy(true);
      await rejectInvoiceCorrection(rejectTarget.id, rejectReason.trim());
      notify("success", "Berhasil", "Pengajuan koreksi ditolak. Data faktur tidak berubah.");
      setRejectTarget(null);
      setRejectReason("");
      await refresh();
    } catch (err) {
      notifyError(`Gagal menolak koreksi ${rejectTarget.faktur_kode || ""}`.trim(), err);
    } finally {
      setBusy(false);
    }
  };

  const emptyText = {
    MENUNGGU_VERIFIKASI: "Tidak ada pengajuan koreksi yang menunggu persetujuan.",
    DISETUJUI: "Belum ada pengajuan koreksi yang disetujui.",
    DITOLAK: "Belum ada pengajuan koreksi yang ditolak.",
  }[status];

  return (
    <>
      <Breadcrumbs
        custom
        heading="Antrian Koreksi Faktur"
        links={[
          { title: "Home", to: APP_DEFAULT_PATH },
          { title: "Faktur Pembelian", to: "/faktur-pembelian" },
          { title: "Antrian Koreksi" },
        ]}
      />

      <FeatureHeader canApprove={canApprove} />

      <MainCard content={false}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
        >
          <Tabs
            value={status}
            onChange={(_, value) => {
              setStatus(value);
              setPage(1);
            }}
            variant="scrollable"
            allowScrollButtonsMobile
          >
            {STATUS_TABS.map((tab) => (
              <Tab
                key={tab.value}
                value={tab.value}
                label={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <span>{tab.label}</span>
                    <Chip
                      size="small"
                      color={status === tab.value ? tab.color : "default"}
                      label={Number(counts?.[tab.value] || 0).toLocaleString("id-ID")}
                      sx={{ height: 20, "& .MuiChip-label": { px: 0.75, fontSize: 11 } }}
                    />
                  </Stack>
                }
              />
            ))}
          </Tabs>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ py: { xs: 1, sm: 0 } }}>
            <Button component={Link} href="/faktur-pembelian" size="small">
              Ke daftar faktur
            </Button>
            <Tooltip title="Muat ulang">
              <span>
                <IconButton onClick={() => refresh()} disabled={validating}>
                  <Refresh size={18} />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>
        {validating && !loading && <LinearProgress />}

        <Box sx={{ p: { xs: 1.5, md: 2 } }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Gagal memuat antrian: {error?.message}
            </Alert>
          )}

          {loading ? (
            <Stack spacing={2}>
              {[0, 1].map((i) => (
                <Skeleton key={i} variant="rounded" height={220} />
              ))}
            </Stack>
          ) : rows.length === 0 ? (
            <Stack alignItems="center" spacing={1} sx={{ py: 6, color: "text.secondary" }}>
              <TickCircle size={36} />
              <Typography color="text.secondary">{emptyText}</Typography>
              {status === "MENUNGGU_VERIFIKASI" && (
                <Typography variant="caption" color="text.secondary" textAlign="center">
                  Pengajuan dibuat dari halaman detail faktur melalui tombol <b>Ajukan Koreksi</b>.
                </Typography>
              )}
            </Stack>
          ) : (
            <Stack spacing={2}>
              {rows.map((row) => (
                <CorrectionCard
                  key={row.id}
                  row={row}
                  canApprove={canApprove}
                  busy={busy}
                  onApprove={setApproveTarget}
                  onReject={(target) => {
                    setRejectTarget(target);
                    setRejectReason("");
                  }}
                />
              ))}
            </Stack>
          )}

          {lastPage > 1 && (
            <Stack alignItems="center" sx={{ mt: 2 }}>
              <Pagination count={lastPage} page={page} onChange={(_, value) => setPage(value)} />
            </Stack>
          )}
        </Box>
      </MainCard>

      <Dialog open={Boolean(approveTarget)} onClose={() => !busy && setApproveTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Setujui koreksi {approveTarget?.faktur_kode}?</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2">Perubahan berikut langsung diterapkan ke faktur dan dicatat di audit trail:</Typography>
            {approveTarget && <ChangesTable row={approveTarget} />}
            <Alert severity="info">
              Nilai faktur dan jurnal di AkunApp tidak berubah. Pembayaran yang dibuat setelah ini memakai data
              rekening/bank/penerima yang baru.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveTarget(null)} disabled={busy}>
            Batal
          </Button>
          <Button onClick={handleApprove} variant="contained" color="success" disabled={busy}>
            {busy ? <CircularProgress size={16} /> : "Setujui"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(rejectTarget)} onClose={() => !busy && setRejectTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Tolak koreksi {rejectTarget?.faktur_kode}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Data faktur tidak akan berubah. Alasan penolakan ditampilkan ke pengaju di halaman detail faktur.
            </Typography>
            <TextField
              fullWidth
              multiline
              minRows={3}
              required
              autoFocus
              label="Alasan penolakan"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              inputProps={{ maxLength: 2000 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)} disabled={busy}>
            Batal
          </Button>
          <Button onClick={handleReject} variant="contained" color="error" disabled={busy || !rejectReason.trim()}>
            {busy ? <CircularProgress size={16} /> : "Tolak"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
