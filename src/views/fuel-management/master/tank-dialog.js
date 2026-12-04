'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Trash } from 'iconsax-react';

import useDebouncedValue from 'hooks/useDebouncedValue';
import { calcTankPreview } from 'api/fuel-management';
import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { calcLiters, formatNumber, parseDecimal, parsePasteCalibration, validateCalibration, validateTank } from './utils';

const EMPTY = { kode: '', nama: '', kapasitas_liter: '', metode: 'LINEAR', tera_per_cm: '', calibrations: [] };
const numStr = (v) => (v === null || v === undefined || v === '' ? '' : String(Number(v)).replace('.', ','));
const fromRow = (r) => ({
  kode: r?.kode || '',
  nama: r?.nama || '',
  kapasitas_liter: numStr(r?.kapasitas_liter),
  metode: r?.metode === 'TABEL' ? 'TABEL' : 'LINEAR',
  tera_per_cm: numStr(r?.tera_per_cm),
  calibrations: (r?.calibrations || []).map((c) => ({ cm: numStr(c.cm), liter: numStr(c.liter) }))
});

function CalibrationEditor({ points, onChange, kapasitas, errors }) {
  const [paste, setPaste] = useState('');
  const [pasteInfo, setPasteInfo] = useState('');
  const check = useMemo(() => validateCalibration(points, kapasitas), [points, kapasitas]);
  const setCell = (i, key, val) => onChange(points.map((p, idx) => (idx === i ? { ...p, [key]: val } : p)));

  const applyPaste = (text, replace) => {
    const { rows, skipped } = parsePasteCalibration(text);
    if (!rows.length) {
      setPasteInfo('Tidak ada baris valid. Tempel dua kolom (cm, liter) dari Excel.');
      return;
    }
    onChange(replace ? rows : [...points, ...rows]);
    setPasteInfo(`${rows.length} baris ditempel${skipped.length ? `, ${skipped.length} baris dilewati (baris ${skipped.join(', ')})` : ''}.`);
    setPaste('');
  };

  const shownErrors = errors?.rowErrors || check.rowErrors;
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="subtitle2">Tabel kalibrasi (cm → liter)</Typography>
        <Button size="small" onClick={() => onChange([...points, { cm: '', liter: '' }])}>
          + Tambah baris
        </Button>
        {points.length > 0 && (
          <Button size="small" color="error" onClick={() => onChange([])}>
            Kosongkan
          </Button>
        )}
      </Stack>
      <TextField
        size="small"
        multiline
        minRows={2}
        maxRows={6}
        label="Tempel dari Excel"
        placeholder={'cm\tliter\n0\t0\n10\t281'}
        value={paste}
        onChange={(e) => setPaste(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData?.getData('text');
          if (text && (text.includes('\t') || text.includes('\n'))) {
            e.preventDefault();
            applyPaste(text, true);
          }
        }}
        helperText="Salin 2 kolom (cm, liter) dari Excel lalu tempel di sini — menggantikan isi tabel. Atau klik Terapkan."
      />
      <Stack direction="row" spacing={1} alignItems="center">
        <Button size="small" variant="outlined" disabled={!paste.trim()} onClick={() => applyPaste(paste, true)}>
          Terapkan tempelan
        </Button>
        {pasteInfo && (
          <Typography variant="caption" color="text.secondary">
            {pasteInfo}
          </Typography>
        )}
      </Stack>
      <Stack spacing={0.75} sx={{ maxHeight: 280, overflowY: 'auto', pr: 0.5, pt: 0.5 }}>
        {points.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Belum ada titik. Klik + Tambah baris atau tempel dari Excel.
          </Typography>
        )}
        {points.map((p, i) => (
          <Stack key={i} direction="row" spacing={1} alignItems="flex-start">
            <TextField size="small" label={i === 0 ? 'cm' : undefined} placeholder="cm" value={p.cm} onChange={(e) => setCell(i, 'cm', e.target.value)} error={!!shownErrors[i]} inputProps={{ inputMode: 'decimal', 'aria-label': `cm baris ${i + 1}` }} sx={{ width: 120 }} />
            <TextField
              size="small"
              label={i === 0 ? 'liter' : undefined}
              placeholder="liter"
              value={p.liter}
              onChange={(e) => setCell(i, 'liter', e.target.value)}
              error={!!shownErrors[i]}
              helperText={shownErrors[i] || undefined}
              inputProps={{ inputMode: 'decimal', 'aria-label': `liter baris ${i + 1}` }}
              sx={{ flex: 1, minWidth: 120 }}
            />
            <IconButton size="small" color="error" aria-label={`Hapus baris ${i + 1}`} onClick={() => onChange(points.filter((_, idx) => idx !== i))} sx={{ mt: 0.5 }}>
              <Trash size={16} />
            </IconButton>
          </Stack>
        ))}
      </Stack>
      {(errors?.general || (points.length > 0 && check.general)) && <Alert severity="warning">{errors?.general || check.general}</Alert>}
      <Typography variant="caption" color="text.secondary">
        Aturan: cm & liter harus naik, liter ≤ kapasitas {kapasitas ? formatNumber(parseDecimal(kapasitas)) : '(isi kapasitas)'}.
      </Typography>
    </Stack>
  );
}

// Kalkulator uji cm → liter (memakai /tanks/calc-preview; fallback hitung lokal bila gagal).
function TestCalculator({ values }) {
  const [cm, setCm] = useState('');
  const [result, setResult] = useState(null);
  const dCm = useDebouncedValue(cm, 400);
  const signature = JSON.stringify([values.metode, values.tera_per_cm, values.kapasitas_liter, values.metode === 'TABEL' ? values.calibrations : null]);

  useEffect(() => {
    if (!String(dCm).trim()) {
      setResult(null);
      return undefined;
    }
    const local = calcLiters({ metode: values.metode, tera_per_cm: values.tera_per_cm, calibrations: values.calibrations, kapasitas: values.kapasitas_liter }, dCm);
    if (!local.ok) {
      setResult({ message: local.message, error: true });
      return undefined;
    }
    let cancelled = false;
    const payload = {
      metode: values.metode,
      tera_per_cm: parseDecimal(values.tera_per_cm),
      kapasitas: parseDecimal(values.kapasitas_liter),
      calibrations: values.metode === 'TABEL' ? values.calibrations.map((c) => ({ cm: parseDecimal(c.cm), liter: parseDecimal(c.liter) })) : [],
      cm: parseDecimal(dCm)
    };
    calcTankPreview(payload)
      .then((res) => {
        if (cancelled) return;
        const liter = res?.rows?.liter ?? res?.rows?.liters;
        setResult(liter === undefined ? { liter: local.liter, local: true } : { liter: Number(liter) });
      })
      .catch(() => !cancelled && setResult({ liter: local.liter, local: true }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dCm, signature]);

  return (
    <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
      <TextField size="small" label="Uji tinggi (cm)" value={cm} onChange={(e) => setCm(e.target.value)} inputProps={{ inputMode: 'decimal' }} sx={{ width: 150 }} />
      <Typography variant="body2" color={result?.error ? 'error' : 'primary'} sx={{ fontWeight: 600 }}>
        {result ? (result.error ? result.message : `→ ${formatNumber(result.liter, 2)} liter`) : 'Isi cm untuk melihat liter'}
      </Typography>
    </Stack>
  );
}

export default function TankDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'tangki',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Tangki ${v.kode} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;
  const calErr = errors.calibrations;

  const text = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => f.set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  const submit = () =>
    f.submit(validateTank, (v) => ({
      kode: v.kode.trim(),
      nama: v.nama.trim(),
      kapasitas_liter: parseDecimal(v.kapasitas_liter),
      metode: v.metode,
      tera_per_cm: v.metode === 'LINEAR' ? parseDecimal(v.tera_per_cm) : null,
      calibrations: v.metode === 'TABEL' ? v.calibrations.map((c) => ({ cm: parseDecimal(c.cm), liter: parseDecimal(c.liter) })) : []
    }));

  return (
    <FormDialog
      open={open}
      maxWidth="md"
      title={id ? 'Edit Tangki' : 'Tambah Tangki'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={submit}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12} sm={4}>
          {text('kode', 'Kode *', { autoFocus: true, inputProps: { maxLength: 20 } })}
        </Grid>
        <Grid item xs={12} sm={8}>
          {text('nama', 'Nama tangki *')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {text('kapasitas_liter', 'Kapasitas (liter) *', { inputProps: { inputMode: 'decimal' } })}
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField select fullWidth size="small" label="Metode perhitungan" value={values.metode} onChange={(e) => f.set('metode', e.target.value)} helperText="Linear = cm × tera; Tabel = interpolasi kalibrasi">
            <MenuItem value="LINEAR">Linear (tera per cm)</MenuItem>
            <MenuItem value="TABEL">Tabel kalibrasi (cm → liter)</MenuItem>
          </TextField>
        </Grid>
        {values.metode === 'LINEAR' ? (
          <Grid item xs={12} sm={6}>
            {text('tera_per_cm', 'Tera per cm (liter/cm) *', { inputProps: { inputMode: 'decimal' } })}
          </Grid>
        ) : (
          <Grid item xs={12}>
            <CalibrationEditor points={values.calibrations} onChange={(pts) => f.set('calibrations', pts)} kapasitas={values.kapasitas_liter} errors={calErr} />
          </Grid>
        )}
        <Grid item xs={12} sx={{ pt: 1 }}>
          <TestCalculator values={values} />
        </Grid>
      </Grid>
    </FormDialog>
  );
}
