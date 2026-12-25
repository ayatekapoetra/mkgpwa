'use client';

import { Box, Button, Chip, Dialog, DialogActions, DialogContent, Divider, Stack, Typography, alpha } from '@mui/material';
import { DocumentUpload, Printer, ReceiptText, TickCircle } from 'iconsax-react';

const money = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });

function Row({ label, children }) {
  return (
    <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="baseline" sx={{ py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{label}</Typography>
      <Typography variant="body2" fontWeight={600} textAlign="right" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{children || '—'}</Typography>
    </Stack>
  );
}

function Step({ icon, tone, title, body }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Box sx={{ mt: 0.25, color: `${tone}.main`, display: 'flex' }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600}>{title}</Typography>
        <Typography variant="caption" color="text.secondary">{body}</Typography>
      </Box>
    </Stack>
  );
}

/**
 * Ringkasan setelah "Posting Bayar" berhasil — menggantikan notifikasi singkat: nominal, sumber dana,
 * penerima, faktur yang dilunasi, dan langkah berikutnya (jurnal akuntansi, bukti pembayaran).
 * result: { kdbayar, amount, dateLabel, walletLabel, party, invoices: string[], proofCount }
 */
export default function PostSuccessDialog({ result, onClose, onPrint, printing = false }) {
  const open = Boolean(result);
  const r = result || {};
  const invoices = r.invoices || [];
  const proofs = Number(r.proofCount || 0);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="post-success-title">
      <DialogContent sx={{ pt: 3 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'success.main', bgcolor: (theme) => alpha(theme.palette.success.main, 0.12) }}>
            <TickCircle size={26} variant="Bold" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography id="post-success-title" variant="h5" fontWeight={700}>Pembayaran berhasil diposting</Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }}>
              <Typography variant="caption" color="text.secondary" noWrap>{r.kdbayar}</Typography>
              <Chip size="small" color="success" variant="outlined" label="Sudah Bayar" sx={{ height: 20, fontSize: 11 }} />
            </Stack>
          </Box>
        </Stack>

        <Box sx={{ mt: 2.5, px: 2, py: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">Total dibayar</Typography>
          <Typography variant="h3" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums', letterSpacing: -0.5 }}>Rp {money(r.amount)}</Typography>
        </Box>

        <Box sx={{ mt: 1.5 }}>
          <Row label="Tanggal bayar">{r.dateLabel}</Row>
          <Row label="Dibayar dari">{r.walletLabel}</Row>
          <Row label="Penerima">{r.party}</Row>
          <Row label={invoices.length > 1 ? `Faktur (${invoices.length})` : 'Faktur'}>{invoices.length ? invoices.join(', ') : null}</Row>
        </Box>

        <Divider sx={{ my: 2 }} />
        <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" sx={{ mb: 1.25, textTransform: 'uppercase', letterSpacing: 0.4 }}>Berikutnya</Typography>
        <Stack spacing={1.25}>
          <Step
            icon={<ReceiptText size={18} />}
            tone="primary"
            title="Jurnal kas/bank dikirim ke akuntansi"
            body="Masuk mkgkeu berstatus Disetujui dan menunggu di-post akuntan."
          />
          <Step
            icon={<DocumentUpload size={18} />}
            tone={proofs ? 'success' : 'warning'}
            title={proofs ? `${proofs} bukti pembayaran terlampir` : 'Bukti pembayaran belum diunggah'}
            body={proofs ? 'Bukti tampil di bagian Dokumen Pembayaran.' : 'Unggah bukti transfer di bagian Dokumen Pembayaran.'}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
        <Button variant="outlined" color="secondary" startIcon={<Printer size={16} />} onClick={onPrint} disabled={printing}>
          {printing ? 'Menyiapkan…' : 'Cetak bukti'}
        </Button>
        <Button variant="contained" onClick={onClose} autoFocus>Selesai</Button>
      </DialogActions>
    </Dialog>
  );
}
