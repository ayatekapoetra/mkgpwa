'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { openNotification } from 'api/notification';
import { createOpnames, errorMessage, useOpnameCandidates } from 'api/fuel-management';
import { defaultOpnameDate, fmtDiff, fmtL, initialForm, normalizeCandidates, rowState, validateOpnameForm } from './utils';

function TankRow({ tank, value, error = {}, disabled, onChange }) {
  const s = rowState(tank, value);
  const taken = tank.opname;
  const off = disabled || !!taken || !value.pilih;
  return (
    <Box sx={{ p: 1.5, border: 1, borderColor: error.liter || error.alasan ? 'error.main' : 'divider', borderRadius: 1.5, opacity: value.pilih || taken ? 1 : 0.65 }} data-testid={`opname-row-${tank.tank_id}`}>
      <Grid container spacing={1.5} alignItems="flex-start">
        <Grid item xs={12} md={4}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Checkbox checked={!!value.pilih && !taken} disabled={disabled || !!taken} onChange={(e) => onChange({ pilih: e.target.checked })} inputProps={{ 'aria-label': `Ukur ${tank.kode}` }} sx={{ mt: -0.75, ml: -1 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1">{tank.kode}</Typography>
              <Typography variant="caption" color="text.secondary" component="p">
                {tank.nama}
              </Typography>
              {taken && <Chip size="small" variant="light" color="info" label={`Sudah ada ${taken.nomor}`} sx={{ mt: 0.5 }} />}
            </Box>
          </Stack>
        </Grid>
        <Grid item xs={6} md={2}>
          <Typography variant="caption" color="text.secondary" component="p">
            Liter buku
          </Typography>
          <Typography variant="body2" color={Number(tank.liter_buku) < 0 ? 'error.main' : 'text.primary'}>
            {fmtL(tank.liter_buku)}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            Sonding {tank.liter_sonding === null ? 'belum ada' : fmtL(tank.liter_sonding)}
          </Typography>
        </Grid>
        <Grid item xs={6} md={3}>
          <TextField
            fullWidth
            size="small"
            label="Liter hasil ukur"
            value={value.liter}
            onChange={(e) => onChange({ liter: e.target.value })}
            disabled={off}
            error={!!error.liter}
            helperText={error.liter || undefined}
            InputProps={{ endAdornment: <InputAdornment position="end">L</InputAdornment> }}
            inputProps={{ inputMode: 'decimal' }}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <Typography variant="caption" color="text.secondary" component="p">
            Selisih (hasil ukur dikurangi buku)
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }} color={s.over ? 'error.main' : 'text.primary'}>
            {fmtDiff(s.selisih)}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            Toleransi {fmtL(tank.toleransi_liter)}
          </Typography>
        </Grid>
        {!off && s.needsReason && (
          <Grid item xs={12}>
            <TextField
              fullWidth
              size="small"
              label="Alasan *"
              value={value.alasan}
              onChange={(e) => onChange({ alasan: e.target.value })}
              error={!!error.alasan}
              helperText={error.alasan || (s.over ? 'Selisih melewati toleransi.' : tank.liter_sonding === null ? 'Sonding hari itu belum ada; tulis cara mengukurnya.' : 'Berbeda dari sonding hari itu.')}
            />
          </Grid>
        )}
      </Grid>
    </Box>
  );
}

// Formulir ajukan opname: satu hari, beberapa tangki sekaligus (semua tersimpan atau tidak sama sekali).
export default function OpnameFormDialog({ onClose, onSaved, initialDate }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
  const [tanggal, setTanggal] = useState(initialDate || defaultOpnameDate());
  const { raw, loading, error, mutate } = useOpnameCandidates(tanggal);
  const tanks = useMemo(() => normalizeCandidates(raw), [raw]);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initialForm(tanks));
    setErrors({});
    setFormError('');
  }, [tanks]);

  const change = (id, patch) => {
    setForm((f) => ({ ...f, [id]: { ...f[id], ...patch } }));
    setErrors((e) => ({ ...e, [id]: undefined }));
  };

  const submit = async () => {
    if (saving) return;
    const v = validateOpnameForm(tanks, form);
    setErrors(v.errors);
    setFormError(v.empty ? 'Pilih minimal satu tangki' : '');
    if (v.empty || Object.keys(v.errors).length) return;
    setSaving(true);
    try {
      await createOpnames(tanggal, v.items);
      openNotification({ open: true, title: 'success', message: `Opname ${v.items.length} tangki diajukan.`, alert: { color: 'success' } });
      onSaved();
    } catch (err) {
      setFormError(errorMessage(err, 'Gagal mengajukan opname'));
      mutate();
    } finally {
      setSaving(false);
    }
  };

  const shown = tanks.filter((t) => form[t.tank_id]);
  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="lg" fullWidth fullScreen={fullScreen} scroll="paper">
      <DialogTitle>Ajukan Opname Solar</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <TextField type="date" size="small" label="Hari operasional diukur" value={tanggal} onChange={(e) => setTanggal(e.target.value)} InputLabelProps={{ shrink: true }} disabled={saving} sx={{ minWidth: 220 }} />
            <Typography variant="body2" color="text.secondary">
              Ukur isi tangki saat hari operasional itu tutup (07.00 WITA). Tutup bulan membutuhkan opname hari terakhir bulan.
            </Typography>
          </Stack>
          {loading && <LinearProgress />}
          {error && !loading && <Alert severity="error">{errorMessage(error, 'Gagal memuat tangki')}</Alert>}
          {formError && <Alert severity="error">{formError}</Alert>}
          {!loading && !error && !tanks.length && <Alert severity="info">Tidak ada tangki dengan saldo awal pada hari ini di cabang aktif.</Alert>}
          {shown.map((t) => (
            <TankRow key={t.tank_id} tank={t} value={form[t.tank_id]} error={errors[t.tank_id]} disabled={saving} onChange={(patch) => change(t.tank_id, patch)} />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={submit} disabled={saving || loading || !shown.some((t) => !t.opname)}>
          {saving ? 'Mengajukan\u2026' : 'Ajukan Opname'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
