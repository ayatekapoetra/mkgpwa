'use client';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { errorMessage, useTankDetail } from 'api/fuel-management';
import { calcLiters, formatNumber } from './utils';

// Panel kanan tab Tangki: kalkulator & tabel kalibrasi tangki terpilih (hanya baca; edit lewat dialog).
export default function TankCalibrationPanel({ tankId }) {
  const { tank, tankLoading, tankError, tankMutate } = useTankDetail(tankId);
  const [cm, setCm] = useState('');

  let body = null;
  if (!tankId) {
    body = <Typography color="text.secondary">Pilih tangki di tabel untuk melihat kalkulator dan kalibrasi.</Typography>;
  } else if (tankLoading && !tank) {
    body = <LinearProgress />;
  } else if (tankError) {
    body = (
      <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => tankMutate()}>Coba lagi</Button>}>
        {errorMessage(tankError, 'Gagal memuat kalibrasi')}
      </Alert>
    );
  } else if (tank) {
    const cal = (tank.calibrations || []).map((c) => ({ cm: Number(c.cm), liter: Number(c.liter) }));
    const res = String(cm).trim()
      ? calcLiters({ metode: tank.metode, tera_per_cm: tank.tera_per_cm, calibrations: cal, kapasitas: tank.kapasitas_liter }, cm)
      : null;
    const isTabel = tank.metode === 'TABEL';
    body = (
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <TextField size="small" label="Tinggi (cm)" value={cm} onChange={(e) => setCm(e.target.value)} inputProps={{ inputMode: 'decimal' }} sx={{ width: 140 }} />
          <Typography variant="body2" color={res && !res.ok ? 'error' : 'primary'} sx={{ fontWeight: 600 }}>
            {res ? (res.ok ? `→ ${isTabel ? '≈ ' : ''}${formatNumber(res.liter, 2)} liter${res.clamped ? ' (dikunci kapasitas/titik terakhir)' : ''}` : res.message) : 'Isi cm untuk melihat liter'}
          </Typography>
        </Stack>
        {isTabel ? (
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 360 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell align="right">cm</TableCell>
                  <TableCell align="right">liter</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cal.map((c) => (
                  <TableRow key={c.cm}>
                    <TableCell align="right">{formatNumber(c.cm, 2)}</TableCell>
                    <TableCell align="right">{formatNumber(c.liter, 2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Metode Linear: liter = cm × {formatNumber(tank.tera_per_cm, 4)} (tera per cm), maksimum kapasitas {formatNumber(tank.kapasitas_liter, 2)} L.
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          Aturan: cm & liter naik, liter ≤ kapasitas {formatNumber(tank.kapasitas_liter, 2)}.
        </Typography>
      </Stack>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
        Kalkulator & tabel kalibrasi{tank ? ` — ${tank.kode} (${tank.metode === 'TABEL' ? 'Tabel' : 'Linear'})` : ''}
      </Typography>
      {body}
    </Paper>
  );
}
