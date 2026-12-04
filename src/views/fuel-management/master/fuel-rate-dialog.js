'use client';

import { useEffect, useState } from 'react';

import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import useDebouncedValue from 'hooks/useDebouncedValue';
import { searchModelOptions } from 'api/fuel-management';
import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { categoryFromTipe, formatNumber, parseDecimal, rateFieldState, validateFuelRate } from './utils';

const EMPTY = { model: '', tipe: '', jumlah_unit: null, contoh_unit: [], kategori: 'HE', liter_per_jam: '', liter_per_ritase: '' };
const numStr = (v) => (v === null || v === undefined || v === '' ? '' : String(Number(v)).replace('.', ','));
const fromRow = (r) => ({
  model: r?.model || '',
  tipe: r?.tipe || '',
  jumlah_unit: r?.jumlah_unit ?? null,
  contoh_unit: Array.isArray(r?.contoh_unit) ? r.contoh_unit : [],
  kategori: r?.kategori || 'HE',
  liter_per_jam: numStr(r?.liter_per_jam),
  liter_per_ritase: numStr(r?.liter_per_ritase)
});

export default function FuelRateDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'fuel-rate',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Fuel rate ${v.model} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;

  const [input, setInput] = useState('');
  const debounced = useDebouncedValue(input, 300);
  const [options, setOptions] = useState([]);
  const [optLoading, setOptLoading] = useState(false);
  const [optError, setOptError] = useState('');

  useEffect(() => {
    if (id) return undefined;
    let cancelled = false;
    setOptLoading(true);
    setOptError('');
    searchModelOptions(debounced)
      .then((rows) => !cancelled && setOptions(Array.isArray(rows) ? rows : []))
      .catch(() => !cancelled && setOptError('Gagal memuat model'))
      .finally(() => !cancelled && setOptLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, id]);

  const state = rateFieldState(values.kategori);
  const selectedOption = values.model ? options.find((o) => o.model === values.model) || { model: values.model, tipe: values.tipe } : null;

  const pickModel = (opt) => {
    if (!opt) {
      f.setValues((v) => ({ ...v, model: '', tipe: '', jumlah_unit: null, contoh_unit: [] }));
      return;
    }
    f.setValues((v) => ({
      ...v,
      model: opt.model,
      tipe: opt.tipe || '',
      jumlah_unit: opt.jumlah_unit ?? null,
      contoh_unit: Array.isArray(opt.contoh_unit) ? opt.contoh_unit : [],
      kategori: opt.kategori || categoryFromTipe(opt.tipe)
    }));
    f.setErrors((e) => ({ ...e, model: undefined }));
  };

  const numField = (name, label, enabled) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={enabled ? values[name] : ''}
      disabled={!enabled}
      onChange={(e) => f.set(name, e.target.value)}
      error={!!errors[name]}
      helperText={errors[name] || (enabled ? ' ' : 'Tidak dipakai untuk kategori ini')}
      inputProps={{ inputMode: 'decimal' }}
    />
  );

  const submit = () =>
    f.submit(validateFuelRate, (v) => ({
      model: v.model,
      kategori: v.kategori,
      liter_per_jam: v.kategori === 'HE' ? parseDecimal(v.liter_per_jam) : null,
      liter_per_ritase: v.kategori === 'DT' ? parseDecimal(v.liter_per_ritase) : null
    }));

  const contoh = (values.contoh_unit || []).map((u) => (typeof u === 'string' ? u : u?.kode || u?.name || u?.nama || '')).filter(Boolean);

  return (
    <FormDialog
      open={open}
      maxWidth="sm"
      title={id ? 'Edit Fuel Rate' : 'Tambah Fuel Rate'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={submit}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12}>
          {id ? (
            <TextField fullWidth size="small" label="Model" value={values.model} disabled helperText="Model tidak bisa diubah saat edit" />
          ) : (
            <Autocomplete
              options={options}
              loading={optLoading}
              value={selectedOption}
              onChange={(_, opt) => pickModel(opt)}
              inputValue={input}
              onInputChange={(_, v, reason) => reason !== 'reset' && setInput(v)}
              getOptionLabel={(o) => o?.model || ''}
              isOptionEqualToValue={(a, b) => a.model === b.model}
              filterOptions={(x) => x}
              noOptionsText={optError || 'Tidak ada model yang belum punya fuel rate'}
              loadingText="Memuat…"
              renderOption={(props, o) => (
                <li {...props} key={o.model}>
                  <Box>
                    <Typography variant="body2">{o.model}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {o.tipe || '-'} · {formatNumber(o.jumlah_unit ?? 0, 0)} unit aktif
                    </Typography>
                  </Box>
                </li>
              )}
              renderInput={(p) => <TextField {...p} label="Model (master equipment) *" error={!!errors.model} helperText={errors.model || 'Hanya model yang belum punya fuel rate'} autoFocus />}
            />
          )}
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth size="small" label="Tipe equipment" value={values.tipe || '-'} disabled helperText=" " />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth size="small" label="Jumlah unit aktif" value={values.jumlah_unit === null ? '-' : formatNumber(values.jumlah_unit, 0)} disabled helperText=" " />
        </Grid>
        <Grid item xs={12}>
          <TextField
            select
            fullWidth
            size="small"
            label="Kategori"
            value={values.kategori}
            onChange={(e) => f.set('kategori', e.target.value)}
            error={!!errors.kategori}
            helperText={errors.kategori || 'Otomatis dari tipe (dumptruck/AD → DT, lainnya → HE), bisa diubah'}
          >
            <MenuItem value="HE">HE — Heavy Equipment (liter/jam)</MenuItem>
            <MenuItem value="DT">DT — Dump Truck (liter/ritase)</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6}>
          {numField('liter_per_jam', 'Liter/jam', state.liter_per_jam)}
        </Grid>
        <Grid item xs={12} sm={6}>
          {numField('liter_per_ritase', 'Liter/ritase', state.liter_per_ritase)}
        </Grid>
        {contoh.length > 0 && (
          <Grid item xs={12}>
            <Typography variant="caption" color="text.secondary">
              Contoh unit dengan model ini: {contoh.slice(0, 6).join(', ')}
            </Typography>
          </Grid>
        )}
      </Grid>
    </FormDialog>
  );
}
