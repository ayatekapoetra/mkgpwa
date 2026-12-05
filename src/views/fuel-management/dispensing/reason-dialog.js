'use client';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';

// Dialog alasan wajib (hapus oleh admin, R7). onConfirm(alasan) mengembalikan promise; error ditampilkan di dalam dialog.
export default function ReasonDialog({ open, title, text, confirmLabel = 'Hapus', onClose, onConfirm }) {
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!alasan.trim()) {
      setError('Alasan wajib diisi');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onConfirm(alasan.trim());
      setAlasan('');
    } catch (err) {
      setError(err?.response?.data?.diagnostic?.message || err?.message || 'Aksi gagal');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>{text}</DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {error}
          </Alert>
        )}
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={2}
          label="Alasan *"
          value={alasan}
          onChange={(e) => {
            setAlasan(e.target.value);
            setError('');
          }}
          inputProps={{ maxLength: 500 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" color="error" onClick={submit} disabled={busy}>
          {busy ? 'Memproses…' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
