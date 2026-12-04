'use client';

import { useEffect, useState } from 'react';

import Autocomplete from '@mui/material/Autocomplete';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';

import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { fetchSupplierOptions } from 'api/fuel-management';
import { numToInput, pricePeriodToPayload, validatePricePeriod } from '../purchase-orders/utils';

const EMPTY = { pemasok: null, tgl_mulai: '', tgl_akhir: '', harga_dasar: '', oat: '', catatan: '' };
const fromRow = (r) => ({
  pemasok: r?.pemasok_id ? { pemasok_id: r.pemasok_id, kode: r.pemasok_kode, nama: r.pemasok_nama } : null,
  tgl_mulai: String(r?.tgl_mulai || '').slice(0, 10),
  tgl_akhir: String(r?.tgl_akhir || '').slice(0, 10),
  harga_dasar: numToInput(r?.harga_dasar),
  oat: numToInput(r?.oat),
  catatan: r?.catatan || ''
});

const supplierLabel = (o) => (o ? `${o.kode ? `${o.kode} — ` : ''}${o.nama || ''}` : '');

// Dialog Harga Periode (Create = Edit). Tumpang tindih periode → BE 409, pesannya tampil di alert form.
export default function PricePeriodDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'harga-periode',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Harga periode ${v.pemasok?.nama || ''} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;
  const [options, setOptions] = useState([]);
  const [optError, setOptError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchSupplierOptions()
      .then((rows) => !cancelled && setOptions(rows.map((s) => ({ pemasok_id: s.pemasok_id ?? s.id, kode: s.kode, nama: s.nama }))))
      .catch(() => !cancelled && setOptError('Gagal memuat daftar supplier'));
    return () => {
      cancelled = true;
    };
  }, []);

  const field = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => f.set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );
  const dateField = (name, label) => field(name, label, { type: 'date', InputLabelProps: { shrink: true } });

  return (
    <FormDialog
      open={open}
      maxWidth="sm"
      title={id ? 'Edit Harga Periode' : 'Tambah Harga Periode'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={() => f.submit(validatePricePeriod, pricePeriodToPayload)}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12}>
          <Autocomplete
            size="small"
            options={options}
            value={values.pemasok}
            onChange={(_, v) => f.set('pemasok', v)}
            getOptionLabel={supplierLabel}
            isOptionEqualToValue={(a, b) => String(a.pemasok_id) === String(b.pemasok_id)}
            renderInput={(p) => <TextField {...p} label="Supplier BBM *" error={!!errors.pemasok || !!optError} helperText={errors.pemasok || optError || ' '} autoFocus />}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          {dateField('tgl_mulai', 'Tanggal mulai *')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {dateField('tgl_akhir', 'Tanggal akhir *')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('harga_dasar', 'Harga dasar (Rp/L) *', { inputProps: { inputMode: 'decimal' } })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('oat', 'OAT / biaya angkut (Rp/L)', { inputProps: { inputMode: 'decimal' } })}
        </Grid>
        <Grid item xs={12}>
          {field('catatan', 'Catatan', { multiline: true, minRows: 2 })}
        </Grid>
      </Grid>
    </FormDialog>
  );
}
