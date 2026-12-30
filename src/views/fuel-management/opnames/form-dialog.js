'use client';

import { useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { openNotification } from 'api/notification';
import { createOpnames, errorMessage, useOpnameCandidates } from 'api/fuel-management';
import { soundingNewLink } from '../soundings/form-utils';
import { canSubmit, defaultOpnameDate, fmtDiffNum, fmtL, fmtNum, initialPick, normalizeCandidates, opnameItems, rowState, withoutSounding } from './utils';

const NUM = { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' };

function TankRow({ tank, tanggal, checked, disabled, onToggle }) {
  const { selisih, over } = rowState(tank);
  const ready = canSubmit(tank);
  return (
    <TableRow data-testid={`opname-row-${tank.tank_id}`} sx={{ '& td': { verticalAlign: 'top' } }}>
      <TableCell padding="checkbox">
        <Checkbox size="small" checked={ready && checked} disabled={disabled || !ready} onChange={(e) => onToggle(e.target.checked)} inputProps={{ 'aria-label': `Pilih ${tank.kode}` }} sx={{ p: 0, mt: 0.5 }} />
      </TableCell>
      <TableCell>
        <Typography variant="subtitle2">{tank.kode}</Typography>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ display: { xs: tank.opname ? 'block' : 'none', sm: 'block' } }}>
          {tank.opname ? `Sudah diajukan: ${tank.opname.nomor}` : tank.nama}
        </Typography>
      </TableCell>
      <TableCell align="right" sx={{ ...NUM, color: Number(tank.liter_buku) < 0 ? 'error.main' : undefined }}>
        {fmtNum(tank.liter_buku)}
      </TableCell>
      <TableCell align="right" sx={NUM}>
        {selisih === null ? (
          <Link component={NextLink} href={soundingNewLink({ dateOps: tanggal, tankId: tank.tank_id })}>
            Isi sonding
          </Link>
        ) : (
          fmtNum(tank.liter_sonding)
        )}
      </TableCell>
      <TableCell align="right" sx={{ ...NUM, fontWeight: 600, color: over ? 'error.main' : undefined }}>
        {fmtDiffNum(selisih)}
        {over && (
          <Typography variant="caption" component="p" sx={{ whiteSpace: 'normal' }}>
            Toleransi {fmtL(tank.toleransi_liter)}
          </Typography>
        )}
      </TableCell>
    </TableRow>
  );
}

// Ajukan opname satu hari untuk beberapa tangki sekaligus. Stock dari sistem dan nilai dari Sonding Tutup, tanpa isian.
export default function OpnameFormDialog({ onClose, onSaved, initialDate }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [tanggal, setTanggal] = useState(initialDate || defaultOpnameDate());
  const { raw, loading, error, mutate } = useOpnameCandidates(tanggal);
  const tanks = useMemo(() => normalizeCandidates(raw), [raw]);
  const [pick, setPick] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPick(initialPick(tanks));
  }, [tanks]);

  const items = opnameItems(tanks, pick);
  const kosong = withoutSounding(tanks);

  const submit = async () => {
    if (saving || !items.length) return;
    setSaving(true);
    setFormError('');
    try {
      await createOpnames(tanggal, items);
      openNotification({ open: true, title: 'success', message: `Opname ${items.length} tangki diajukan.`, alert: { color: 'success' } });
      onSaved();
    } catch (err) {
      setFormError(errorMessage(err, 'Gagal mengajukan opname'));
      mutate();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="md" fullWidth fullScreen={fullScreen} scroll="paper">
      <DialogTitle>Ajukan Opname Solar</DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 1.5, sm: 3 } }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <TextField
              type="date"
              size="small"
              label="Hari operasional"
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setFormError('');
              }}
              InputLabelProps={{ shrink: true }}
              disabled={saving}
              sx={{ minWidth: 200 }}
            />
            <Typography variant="body2" color="text.secondary">
              Stock dihitung sistem dan nilai sonding diambil dari Sonding Tutup hari itu. Periksa angkanya, lalu ajukan.
            </Typography>
          </Stack>
          {loading && <LinearProgress />}
          {error && !loading && <Alert severity="error">{errorMessage(error, 'Gagal memuat tangki')}</Alert>}
          {formError && <Alert severity="error">{formError}</Alert>}
          {!loading && !error && !tanks.length && <Alert severity="info">Tidak ada tangki dengan saldo awal pada hari ini di cabang aktif.</Alert>}
          {!loading && !error && kosong.length > 0 && <Alert severity="warning">{kosong.length} tangki belum punya Sonding Tutup hari itu, jadi belum bisa diajukan.</Alert>}
          {!error && tanks.length > 0 && (
            <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
              <Table size="small" sx={{ '& td, & th': { px: { xs: 0.75, sm: 1.5 } }, '& td.MuiTableCell-root': { fontSize: { xs: '0.75rem', sm: '0.875rem' } } }}>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>Tangki</TableCell>
                    <TableCell align="right">Stock (L)</TableCell>
                    <TableCell align="right">Nilai Sonding (L)</TableCell>
                    <TableCell align="right">Selisih (L)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tanks.map((t) => (
                    <TankRow key={t.tank_id} tank={t} tanggal={tanggal} checked={!!pick[t.tank_id]} disabled={saving} onToggle={(v) => setPick((p) => ({ ...p, [t.tank_id]: v }))} />
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={submit} disabled={saving || loading || !items.length}>
          {saving ? 'Mengajukan\u2026' : items.length ? `Ajukan ${items.length} Tangki` : 'Ajukan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
