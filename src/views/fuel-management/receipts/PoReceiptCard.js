'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { closePo, errorMessage } from 'api/fuel-management';
import { RECEIPT_LIST_PATH, fmtL, formatDate, formatDateTime, receiptStatusChip, terimaChip } from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const STATUS_COLOR = { MENUNGGU: 'warning.main', TERVERIFIKASI: 'success.main', DITOLAK: 'error.main', DRAFT: 'text.secondary' };

function Line({ label, value, bold }) {
  return (
    <Stack direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: bold ? 700 : 600 }}>
        {value}
      </Typography>
    </Stack>
  );
}

// Kartu status penerimaan PO + daftar kedatangan + Tutup PO. Dipakai di Detail Penerimaan dan Detail PO Solar.
// summary = normalizePoSummary(...); canClose = hasil canClosePo(...).
export default function PoReceiptCard({ summary, canClose, onChanged, currentId, title, showFootnote = true }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [alasanError, setAlasanError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!summary) return null;
  const chip = terimaChip(summary.status_terima);

  const onClose = async () => {
    if (!alasan.trim()) {
      setAlasanError('Alasan penutupan wajib diisi');
      return;
    }
    setBusy(true);
    try {
      await closePo(summary.id, alasan.trim());
      notify('success', 'PO ditutup.');
      setOpen(false);
      setAlasan('');
      if (onChanged) await onChanged();
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal menutup PO'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <MainCard data-testid="po-receipt-card">
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="h5">{title || `PO ${summary.nomor || ''}`}</Typography>
        <Chip size="small" color={chip.color} label={chip.label} variant="light" />
      </Stack>
      <Line label="Qty PO" value={fmtL(summary.qty_liter)} />
      <Line label="Diterima (terverifikasi)" value={fmtL(summary.terverifikasi)} />
      <Line label="Menunggu verifikasi" value={fmtL(summary.menunggu)} />
      <Line label="Sisa" value={fmtL(summary.sisa)} bold />
      {summary.status_terima === 'DITUTUP' && summary.alasan_tutup && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Ditutup: {summary.alasan_tutup}
          {summary.ditutup_at ? ` · ${formatDateTime(summary.ditutup_at)}` : ''}
        </Typography>
      )}

      <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.5 }}>
        Kedatangan
      </Typography>
      {!summary.arrivals.length && (
        <Typography variant="body2" color="text.secondary">
          Belum ada kedatangan.
        </Typography>
      )}
      {summary.arrivals.map((a) => (
        <Stack
          key={a.id}
          direction="row"
          spacing={1}
          alignItems="center"
          justifyContent="space-between"
          sx={{ py: 0.4, fontWeight: String(a.id) === String(currentId) ? 700 : 400 }}
          data-testid="po-receipt-arrival"
        >
          <Button size="small" onClick={() => router.push(`${RECEIPT_LIST_PATH}/${a.id}`)} sx={{ minWidth: 0, p: 0, textAlign: 'left' }}>
            {a.nomor}
          </Button>
          <Typography variant="caption">{formatDate(a.tanggal_terima)}</Typography>
          <Typography variant="caption">{fmtL(a.total_masuk)}</Typography>
          <Typography variant="caption" sx={{ color: STATUS_COLOR[a.status] || 'text.secondary', fontWeight: 600 }}>
            {receiptStatusChip(a.status).label.replace('Menunggu verifikasi', 'Menunggu')}
          </Typography>
        </Stack>
      ))}

      {canClose && (
        <Button fullWidth variant="outlined" color="error" sx={{ mt: 1.5 }} onClick={() => setOpen(true)}>
          Tutup PO (alasan)
        </Button>
      )}
      {showFootnote && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Status otomatis: Diterima penuh bila total terverifikasi ≥ qty PO; tetap boleh menerima sampai PO ditutup manual.
        </Typography>
      )}

      <Dialog open={open} onClose={() => !busy && setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Tutup PO {summary.nomor}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>PO yang ditutup tidak bisa menerima solar lagi dan tidak dapat dibuka kembali. Alasan wajib diisi.</DialogContentText>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Alasan penutupan *"
            value={alasan}
            onChange={(e) => {
              setAlasan(e.target.value);
              setAlasanError('');
            }}
            error={!!alasanError}
            helperText={alasanError || ' '}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" color="error" onClick={onClose} disabled={busy}>
            {busy ? 'Memproses…' : 'Tutup PO'}
          </Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
