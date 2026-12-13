"use client";

import NextLink from "next/link";
import moment from "moment";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link as MuiLink,
  Stack,
  Typography,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";

const fmtDate = (v) => (v ? moment(v).format("DD MMM YYYY HH:mm") : "-");

const STEPS = [
  "Hubungi akuntan dan minta jurnal di bawah ini di-reverse di mkgkeu (menu Jurnal › detail › Reverse), sertakan alasan rollback pembayaran.",
  "Setelah di-reverse, buka lagi halaman ini lalu klik \"Rollback Pembayaran\". Sistem otomatis mengambil data reverse terbaru dari akuntansi.",
  "Saat rollback berhasil, PO kembali ke status verify (PD kembali ke approval) dan faktur yang jurnalnya sudah di-reverse dinonaktifkan. Pengajuan ulang akan membentuk faktur dan jurnal baru.",
];

/**
 * Modal informasi: rollback pembayaran ditolak karena jurnal di mkgkeu belum di-reverse.
 * `info` = hasil rollback-check (blockers[], notice_table_ready, sync_error) atau error.details dari DELETE.
 */
export default function RollbackJournalBlockedDialog({ open, onClose, paymentCode, info }) {
  const blockers = Array.isArray(info?.blockers) ? info.blockers : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.25, pb: 1 }}>
        <Box
          sx={{
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            bgcolor: "warning.lighter",
            color: "warning.dark",
          }}
        >
          <LockOutlinedIcon />
        </Box>
        <Box>
          <Typography variant="h5">Rollback belum dapat dilakukan</Typography>
          {paymentCode ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {paymentCode}
            </Typography>
          ) : null}
        </Box>
      </DialogTitle>

      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          Dokumen pembayaran ini sudah tercatat sebagai jurnal di akuntansi (mkgkeu) dan jurnalnya{" "}
          <b>belum di-reverse</b>. Bila pembayaran di-rollback sekarang, data mkgapp dan buku besar akan
          tidak selaras (utang tetap tercatat di akuntansi).
        </Alert>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Jurnal yang harus di-reverse lebih dulu
        </Typography>
        <Stack spacing={1} sx={{ mb: 2 }}>
          {blockers.length ? (
            blockers.map((j) => (
              <Box
                key={j.outbox_id}
                sx={{ border: 1, borderColor: "divider", borderRadius: 2, px: 1.5, py: 1.25 }}
              >
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="body2" fontWeight={600}>
                    {j.label}
                  </Typography>
                  <Chip size="small" color="warning" variant="outlined" label="Belum di-reverse" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {j.document_type}{" "}
                  {j.document_link ? (
                    <MuiLink component={NextLink} href={j.document_link} underline="hover" target="_blank">
                      {j.document_code}
                      <OpenInNewOutlinedIcon sx={{ fontSize: 13, ml: 0.25, verticalAlign: "-2px" }} />
                    </MuiLink>
                  ) : (
                    j.document_code
                  )}
                  {" · "}terkirim ke akuntansi {fmtDate(j.delivered_at)}
                  {" · "}
                  <MuiLink component={NextLink} href={`/integration-issues/${j.outbox_id}`} underline="hover" target="_blank">
                    outbox #{j.outbox_id}
                  </MuiLink>
                </Typography>
              </Box>
            ))
          ) : (
            <Typography variant="body2" color="text.secondary">
              Detail jurnal tidak tersedia. Periksa menu Integration Issues.
            </Typography>
          )}
        </Stack>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Langkah penyelesaian
        </Typography>
        <Box component="ol" sx={{ pl: 2.5, m: 0, "& li": { mb: 0.75 } }}>
          {STEPS.map((text) => (
            <Typography component="li" variant="body2" color="text.secondary" key={text}>
              {text}
            </Typography>
          ))}
        </Box>

        {info?.notice_table_ready === false ? (
          <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
            Tabel data reverse jurnal (accounting_reversal_notices) belum tersedia di database, sehingga status
            reverse tidak dapat dibaca. Hubungi admin sistem.
          </Alert>
        ) : null}
        {info?.sync_error ? (
          <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
            {info.sync_error}. Bila jurnal baru saja di-reverse, coba lagi beberapa saat lagi.
          </Alert>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button component={NextLink} href="/integration-issues?tab=reversal" variant="text">
          Buka Integration Issues
        </Button>
        <Button variant="contained" onClick={onClose}>
          Mengerti
        </Button>
      </DialogActions>
    </Dialog>
  );
}
