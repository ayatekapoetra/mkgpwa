'use client';

import { useEffect, useState } from 'react';

import Autocomplete from '@mui/material/Autocomplete';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';

import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { fetchCabangOptions } from 'api/fuel-management';
import { addressToPayload, validateAddress } from '../purchase-orders/utils';

const EMPTY = { nama_lokasi: '', alamat: '', kabupaten: '', cabang: null, nama_pic: '', phone_pic: '' };
const fromRow = (r) => ({
  nama_lokasi: r?.nama_lokasi || '',
  alamat: r?.alamat || '',
  kabupaten: r?.kabupaten || '',
  cabang: r?.cabang_id ? { id: r.cabang_id, nama: r.cabang_nama || `Cabang ${r.cabang_id}` } : null,
  nama_pic: r?.nama_pic || '',
  phone_pic: r?.phone_pic || ''
});

const cabangLabel = (o) => (o ? o.nama || o.kode || '' : '');

// Dialog Alamat Kirim (Create = Edit). Nama lokasi unik → BE 409; cabang opsional dari master/cabangs-options.
export default function DeliveryAddressDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'alamat-kirim',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Alamat kirim ${v.nama_lokasi} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;
  const [options, setOptions] = useState([]);
  const [optError, setOptError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchCabangOptions()
      .then((rows) => !cancelled && setOptions(rows))
      .catch(() => !cancelled && setOptError('Gagal memuat daftar cabang'));
    return () => {
      cancelled = true;
    };
  }, []);

  const field = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => f.set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  return (
    <FormDialog
      open={open}
      maxWidth="sm"
      title={id ? 'Edit Alamat Kirim' : 'Tambah Alamat Kirim'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={() => f.submit(validateAddress, addressToPayload)}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12}>
          {field('nama_lokasi', 'Nama lokasi *', { autoFocus: true })}
        </Grid>
        <Grid item xs={12}>
          {field('alamat', 'Alamat *', { multiline: true, minRows: 2 })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('kabupaten', 'Kabupaten')}
        </Grid>
        <Grid item xs={12} sm={6}>
          <Autocomplete
            size="small"
            options={options}
            value={values.cabang}
            onChange={(_, v) => f.set('cabang', v)}
            getOptionLabel={cabangLabel}
            isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
            renderInput={(p) => <TextField {...p} label="Cabang (opsional)" error={!!optError} helperText={optError || ' '} />}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('nama_pic', 'Nama PIC')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('phone_pic', 'Telepon PIC')}
        </Grid>
      </Grid>
    </FormDialog>
  );
}
