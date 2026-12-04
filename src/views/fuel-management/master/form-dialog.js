'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

// Cangkang dialog bersama (Create = Edit): judul, loading, error, tombol Simpan/Batal (anti double-submit).
export default function FormDialog({ open, title, maxWidth = 'md', loading, loadError, onRetry, saving, formError, onClose, onSubmit, submitLabel = 'Simpan', children }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth={maxWidth} fullWidth fullScreen={fullScreen} scroll="paper">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!saving) onSubmit();
        }}
        style={{ display: 'contents' }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          {loading && <LinearProgress sx={{ mb: 2 }} />}
          {loadError && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              action={
                onRetry && (
                  <Button color="inherit" size="small" onClick={onRetry}>
                    Coba lagi
                  </Button>
                )
              }
            >
              {loadError}
            </Alert>
          )}
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}
          {!loading && !loadError && children}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving || loading || !!loadError}>
            {saving ? 'Menyimpan…' : submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
