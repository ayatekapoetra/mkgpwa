'use client';

import { useEffect, useState } from 'react';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';

// Dialog ubah sonding (PRD R7): nilai baru + alasan wajib.
export default function ReasonDialog({ open, tank, value, onValue, onClose, onConfirm, validate, error, saving }) {
  const [alasan, setAlasan] = useState('');
  const [reasonError, setReasonError] = useState('');

  useEffect(() => {
    if (open) {
      setAlasan('');
      setReasonError('');
    }
  }, [open]);

  const submit = async () => {
    const found = validate(alasan);
    setReasonError(found);
    if (found) return;
    await onConfirm(alasan.trim());
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>Ubah sonding {tank?.kode}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label={tank?.inputMode === 'liter' ? 'Liter sonding' : 'Tinggi sonding (cm)'}
            value={value}
            onChange={(e) => onValue(e.target.value)}
            inputProps={{ inputMode: 'decimal' }}
            error={!!error}
            helperText={error || ' '}
            disabled={saving}
            fullWidth
          />
          <TextField
            label="Alasan perubahan *"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            error={!!reasonError}
            helperText={reasonError || 'Tercatat di riwayat (nilai lama \u2192 baru).'}
            disabled={saving}
            multiline
            minRows={2}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={submit} disabled={saving}>
          {saving ? 'Menyimpan\u2026' : 'Simpan perubahan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
