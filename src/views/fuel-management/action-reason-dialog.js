'use client';

import { useEffect, useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';

import { errorMessage } from 'api/fuel-management';
import { validateActionReason } from './accounting-status';

// Dialog aksi yang wajib beralasan (batal verifikasi, tolak/batal opname, buka bulan). onConfirm melempar error = dialog tetap terbuka.
export default function ActionReasonDialog({ open, title, description, confirmLabel, color = 'error', onClose, onConfirm }) {
  const [alasan, setAlasan] = useState('');
  const [found, setFound] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAlasan('');
    setFound('');
    setError('');
  }, [open]);

  const submit = async () => {
    const e = validateActionReason(alasan);
    setFound(e);
    if (e || saving) return;
    setSaving(true);
    setError('');
    try {
      await onConfirm(alasan.trim());
    } catch (err) {
      setError(errorMessage(err, 'Aksi gagal'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {description && <DialogContentText sx={{ mb: 1.5 }}>{description}</DialogContentText>}
        {error && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {error}
          </Alert>
        )}
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={3}
          label="Alasan *"
          value={alasan}
          onChange={(e) => {
            setAlasan(e.target.value);
            setFound('');
          }}
          error={!!found}
          helperText={found || 'Tercatat di riwayat.'}
          disabled={saving}
          sx={{ mt: 0.5 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Kembali
        </Button>
        <Button variant="contained" color={color} onClick={submit} disabled={saving}>
          {saving ? 'Memproses\u2026' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
