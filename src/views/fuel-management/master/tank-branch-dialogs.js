'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { fetchTankBranchHistory, moveTankBranch, useBranchList } from 'api/fuel-management';
import FormDialog from './form-dialog';
import { EMPTY_MOVE_FORM, branchErrorMessage, branchFieldErrors, formatDate, moveToPayload, normalizeBranchHistory, normalizeBranchRow, validateMove } from '../branches/utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

// Dialog "Pindah cabang tangki": tangki, cabang tujuan, tanggal efektif, alasan (wajib). POST /tanks/:id/move-branch.
export function MoveBranchDialog({ tanks, initialTankId, onClose, onSaved }) {
  const { list, loading: branchLoading, error: branchError } = useBranchList({ status: 'aktif', page: 1, perPage: 100 });
  const branches = useMemo(() => list.rows.map(normalizeBranchRow).filter((b) => b.aktif), [list.rows]);
  const [values, setValues] = useState(() => ({ ...EMPTY_MOVE_FORM(), tank_id: initialTankId ? String(initialTankId) : '' }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const tank = tanks.find((t) => String(t.id) === String(values.tank_id)) || null;

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  const submit = async () => {
    const found = validateMove(values, { tank });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await moveTankBranch(values.tank_id, moveToPayload(values));
      const dest = branches.find((b) => String(b.id) === String(values.branch_id));
      notify('success', `Tangki ${tank?.kode || ''} dipindah ke ${dest?.nama || 'cabang tujuan'} mulai ${formatDate(values.tanggal_efektif)}.`);
      onSaved();
    } catch (err) {
      const fe = branchFieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(branchErrorMessage(err, 'Gagal memindahkan cabang tangki'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open maxWidth="sm" title="Pindah cabang tangki" submitLabel="Pindahkan" saving={saving} formError={formError} onClose={onClose} onSubmit={submit}>
      {branchLoading && <LinearProgress sx={{ mb: 1 }} />}
      {branchError && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {branchErrorMessage(branchError, 'Gagal memuat daftar cabang')}
        </Alert>
      )}
      <Grid container spacing={1} sx={{ pt: 1 }}>
        <Grid item xs={12} sm={6}>
          <TextField select fullWidth size="small" label="Tangki *" value={values.tank_id} onChange={(e) => set('tank_id', e.target.value)} error={!!errors.tank_id} helperText={errors.tank_id || ' '}>
            {tanks.map((t) => (
              <MenuItem key={t.id} value={String(t.id)}>
                {`${t.kode} — sekarang ${t.branch_nama || 'tanpa cabang'}`}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField select fullWidth size="small" label="Cabang tujuan *" value={values.branch_id} onChange={(e) => set('branch_id', e.target.value)} error={!!errors.branch_id} helperText={errors.branch_id || ' '}>
            {branches.map((b) => (
              <MenuItem key={b.id} value={String(b.id)}>
                {b.nama}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            size="small"
            type="date"
            label="Tanggal efektif *"
            value={values.tanggal_efektif}
            onChange={(e) => set('tanggal_efektif', e.target.value)}
            InputLabelProps={{ shrink: true }}
            error={!!errors.tanggal_efektif}
            helperText={errors.tanggal_efektif || ' '}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth size="small" label="Alasan (wajib) *" value={values.alasan} onChange={(e) => set('alasan', e.target.value)} error={!!errors.alasan} helperText={errors.alasan || ' '} />
        </Grid>
      </Grid>
      <Typography variant="caption" color="text.secondary">
        Stok ikut tangki; transaksi sebelum tanggal efektif tetap cabang lama.
      </Typography>
    </FormDialog>
  );
}

// Dialog "Riwayat cabang — <tangki>": GET /tanks/:id/branch-history.
export function BranchHistoryDialog({ tank, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    fetchTankBranchHistory(tank.id)
      .then((res) => setRows(normalizeBranchHistory(res)))
      .catch((err) => setError(branchErrorMessage(err, 'Gagal memuat riwayat cabang')));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle>{`Riwayat cabang — ${tank.kode}`}</DialogTitle>
      <DialogContent dividers>
        {!rows && !error && <LinearProgress />}
        {error && (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={load}>Coba lagi</Button>}>
            {error}
          </Alert>
        )}
        {rows && (
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 480 }} data-testid="branch-history">
              <TableHead>
                <TableRow>
                  <TableCell>Cabang</TableCell>
                  <TableCell>Dari</TableCell>
                  <TableCell>Sampai</TableCell>
                  <TableCell>Oleh</TableCell>
                  <TableCell>Alasan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!rows.length && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                      <Typography color="text.secondary">Belum ada riwayat cabang</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((h) => (
                  <TableRow key={h.key}>
                    <TableCell sx={{ fontWeight: 600 }}>{h.cabang || '-'}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(h.mulai)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{h.selesai ? formatDate(h.selesai) : '-'}</TableCell>
                    <TableCell>{h.oleh || '-'}</TableCell>
                    <TableCell>{h.alasan || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose}>Tutup</Button>
      </DialogActions>
    </Dialog>
  );
}
