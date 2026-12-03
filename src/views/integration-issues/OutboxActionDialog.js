'use client';

import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { CloseCircle, RepeatCircle, Send2, TickCircle } from 'iconsax-react';

import { bulkIntegrationOutbox, dispatchIntegrationOutbox, requeueIntegrationIssue } from 'api/integration-issues';
import { getErrorMessage, translateError } from './presentation';

const MODES = {
  dispatch: {
    title: 'Kirim sekarang',
    icon: Send2,
    color: 'primary',
    intro: 'Data dikirim ke Accounting saat ini juga tanpa menunggu jadwal antrean. Payload dan kunci idempotensi tidak berubah, jadi aman dari jurnal ganda.',
    reasonLabel: 'Catatan (opsional)',
    reasonRequired: false
  },
  requeue: {
    title: 'Kirim ulang',
    icon: RepeatCircle,
    color: 'warning',
    intro: 'Data dimasukkan kembali ke antrean dan dikirim otomatis. Pastikan penyebab penolakan (mapping, konfigurasi, atau versi Accounting) sudah diperbaiki agar tidak gagal lagi.',
    reasonLabel: 'Alasan kirim ulang',
    reasonRequired: true
  }
};

/**
 * Dialog konfirmasi aksi outbox untuk satu atau banyak baris.
 * rows: [{ id, document: { number }, event: { label } }]
 */
export default function OutboxActionDialog({ open, mode = 'dispatch', rows = [], onClose, onDone }) {
  const config = MODES[mode] || MODES.dispatch;
  const Icon = config.icon;
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setConfirmed(false);
      setResult(null);
      setError('');
    }
  }, [open, mode]);

  const ready = rows.length > 0 && (!config.reasonRequired || (reason.trim() && confirmed));

  const submit = async () => {
    if (!ready) return;
    setSubmitting(true);
    setError('');
    try {
      if (rows.length === 1) {
        const id = rows[0].id;
        const response = mode === 'requeue' ? await requeueIntegrationIssue(id, reason.trim()) : await dispatchIntegrationOutbox(id, reason.trim());
        const status = response?.rows?.status;
        const ok = mode === 'requeue' || status === 'DELIVERED';
        const message = response?.rows?.error ? translateError(response.rows.error) : response?.diagnostic?.message;
        setResult({ succeeded: ok ? 1 : 0, failed: ok ? 0 : 1, results: [{ id, ok, status, message }] });
      } else {
        const response = await bulkIntegrationOutbox(mode, rows.map((row) => row.id), reason.trim());
        setResult(response?.rows || { succeeded: 0, failed: rows.length, results: [] });
      }
      onDone?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Aksi gagal diproses'));
    } finally {
      setSubmitting(false);
    }
  };

  const byId = new Map(rows.map((row) => [row.id, row]));

  return (
    <Dialog open={open} onClose={() => !submitting && onClose?.()} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ width: 40, height: 40, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${config.color}.lighter`, color: `${config.color}.main` }}>
            <Icon size={22} variant="Bulk" />
          </Box>
          <Box>
            <Typography variant="h5">{config.title}</Typography>
            <Typography variant="caption" color="text.secondary">{rows.length} data outbox</Typography>
          </Box>
        </Stack>
      </DialogTitle>
      {submitting && <LinearProgress color={config.color} />}
      <DialogContent dividers>
        {result ? (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1}>
              <Chip color="success" icon={<TickCircle size={16} />} label={`${result.succeeded} berhasil`} />
              {result.failed > 0 && <Chip color="error" icon={<CloseCircle size={16} />} label={`${result.failed} gagal`} />}
            </Stack>
            <Stack spacing={1} sx={{ maxHeight: 320, overflowY: 'auto' }}>
              {(result.results || []).map((item) => {
                const row = byId.get(item.id);
                return (
                  <Stack key={item.id} direction="row" spacing={1.5} alignItems="flex-start" sx={{ p: 1.25, borderRadius: 2, bgcolor: item.ok ? 'success.lighter' : 'error.lighter' }}>
                    <Box sx={{ color: item.ok ? 'success.main' : 'error.main', pt: 0.25 }}>{item.ok ? <TickCircle size={18} variant="Bold" /> : <CloseCircle size={18} variant="Bold" />}</Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700}>#{item.id} · {row?.document?.number || row?.document?.id || row?.event?.label || '-'}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                        {item.ok
                          ? mode === 'requeue' ? 'Masuk antrean, dikirim otomatis dalam ±1 menit.' : 'Diterima Accounting.'
                          : translateError(item.message) || `Status akhir: ${item.status || '-'}`}
                      </Typography>
                    </Box>
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Alert severity={mode === 'requeue' ? 'warning' : 'info'} variant="outlined">{config.intro}</Alert>
            <Stack direction="row" gap={0.75} flexWrap="wrap">
              {rows.slice(0, 12).map((row) => (
                <Chip key={row.id} size="small" variant="outlined" label={`#${row.id} ${row.document?.number || row.event?.label || ''}`.trim()} />
              ))}
              {rows.length > 12 && <Chip size="small" label={`+${rows.length - 12} lainnya`} />}
            </Stack>
            <TextField
              autoFocus
              fullWidth
              multiline
              minRows={2}
              required={config.reasonRequired}
              label={config.reasonLabel}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              inputProps={{ maxLength: 800 }}
              helperText={`${reason.length}/800 · tercatat di riwayat audit`}
            />
            {config.reasonRequired && (
              <FormControlLabel
                control={<Checkbox checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />}
                label="Penyebab kegagalan sudah diperbaiki dan data boleh dikirim ulang."
              />
            )}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {result ? (
          <Button variant="contained" onClick={() => onClose?.()}>Selesai</Button>
        ) : (
          <>
            <Button color="secondary" disabled={submitting} onClick={() => onClose?.()}>Batal</Button>
            <Button variant="contained" color={config.color} disabled={!ready || submitting} onClick={submit} startIcon={<Icon size={18} />}>
              {submitting ? 'Memproses…' : `${config.title}${rows.length > 1 ? ` (${rows.length})` : ''}`}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
