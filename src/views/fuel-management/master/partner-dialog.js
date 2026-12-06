'use client';

import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';

import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import { partnerToPayload, validatePartner } from '../transfers/utils';

const EMPTY = { kode: '', nama: '' };
const fromRow = (r) => ({ kode: r?.kode || '', nama: r?.nama || '' });

// Dialog Mitra Transfer Solar (PRD-FUEL-005 Q11): kode + nama. Terpisah dari Bisnis Unit (login/hak akses).
export default function TransferPartnerDialog({ open, id, onClose, onSaved }) {
  const f = useItemForm({
    tab: 'mitra-transfer',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Mitra ${String(v.kode).trim().toUpperCase()} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;
  const field = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => f.set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  return (
    <FormDialog
      open={open}
      maxWidth="xs"
      title={id ? 'Edit Mitra Transfer' : 'Tambah Mitra Transfer'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={() => f.submit(validatePartner, partnerToPayload)}
    >
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12}>
          {field('kode', 'Kode *', { autoFocus: true, inputProps: { maxLength: 20 }, helperText: errors.kode || 'Mis. MPR, IMN' })}
        </Grid>
        <Grid item xs={12}>
          {field('nama', 'Nama *', { inputProps: { maxLength: 100 } })}
        </Grid>
      </Grid>
    </FormDialog>
  );
}
