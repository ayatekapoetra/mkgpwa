'use client';

import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';

import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { validatePartner } from './utils';

const EMPTY = { nama: '', alamat: '', phone: '', nama_cp: '' };
const fromRow = (r) => ({ nama: r?.nama || '', alamat: r?.alamat || '', phone: r?.phone || '', nama_cp: r?.nama_cp || '' });

export default function TransportirDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'transportir',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Transportir ${v.nama} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;
  const field = (name, label, extra = {}) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={values[name]}
      onChange={(e) => f.set(name, e.target.value)}
      error={!!errors[name]}
      helperText={errors[name] || ' '}
      {...extra}
    />
  );
  return (
    <FormDialog
      open={open}
      maxWidth="sm"
      title={id ? 'Edit Transportir' : 'Tambah Transportir'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={() => f.submit(validatePartner, (v) => ({ ...v, nama: v.nama.trim() }))}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12}>
          {field('nama', 'Nama transportir *', { autoFocus: true })}
        </Grid>
        <Grid item xs={12}>
          {field('alamat', 'Alamat', { multiline: true, minRows: 2 })}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('phone', 'Telepon')}
        </Grid>
        <Grid item xs={12} sm={6}>
          {field('nama_cp', 'Nama CP')}
        </Grid>
      </Grid>
    </FormDialog>
  );
}
