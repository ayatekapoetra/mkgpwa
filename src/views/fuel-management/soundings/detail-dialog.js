'use client';

import { useMemo } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import { errorMessage, useSoundingDetail } from 'api/fuel-management';
import { formatDate, formatNumber, normalizeSoundingDetail, signedLiter } from './utils';

// Rincian satu sonding: transaksi hari itu + riwayat perubahan (GET /soundings/:id).
export default function SoundingDetailDialog({ id, onClose }) {
  const { raw, loading, error } = useSoundingDetail(id);
  const d = useMemo(() => (raw ? normalizeSoundingDetail(raw) : null), [raw]);
  return (
    <Dialog open={!!id} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        Rincian sonding {d?.row.kode} {d?.dateOps ? `\u2014 ${formatDate(d.dateOps)}` : ''}
      </DialogTitle>
      <DialogContent dividers>
        {loading && <LinearProgress />}
        {error && <Alert severity="error">{errorMessage(error, 'Gagal memuat rincian')}</Alert>}
        {d && (
          <>
            <Typography variant="body2" sx={{ mb: 1.5 }}>
              Sonding {d.row.liter !== null ? `${formatNumber(d.row.liter, 2, 2)} L` : '-'} \u00b7 Sistem {d.row.stokSistem !== null ? `${formatNumber(d.row.stokSistem, 2, 2)} L` : '-'} \u00b7 Selisih {signedLiter(d.row.selisih)}
            </Typography>
            <Typography variant="subtitle2">Transaksi hari itu</Typography>
            <Table size="small" sx={{ mb: 2 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Waktu</TableCell>
                  <TableCell>Jenis</TableCell>
                  <TableCell>Nomor</TableCell>
                  <TableCell align="right">Liter</TableCell>
                  <TableCell align="right">Saldo</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.transaksi.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>Tidak ada transaksi.</TableCell>
                  </TableRow>
                )}
                {d.transaksi.map((t, i) => (
                  <TableRow key={`${t.nomor}-${i}`}>
                    <TableCell>{t.waktu}</TableCell>
                    <TableCell>{t.jenis}</TableCell>
                    <TableCell>{t.nomor}</TableCell>
                    <TableCell align="right">{signedLiter(t.liter)}</TableCell>
                    <TableCell align="right">{t.saldo !== null ? formatNumber(t.saldo, 2, 2) : '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Typography variant="subtitle2">Riwayat</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Waktu</TableCell>
                  <TableCell>Oleh</TableCell>
                  <TableCell>Perubahan</TableCell>
                  <TableCell>Alasan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.riwayat.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4}>Belum ada riwayat.</TableCell>
                  </TableRow>
                )}
                {d.riwayat.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell>{e.waktu}</TableCell>
                    <TableCell>{e.oleh}</TableCell>
                    <TableCell>{e.lama !== null ? `${e.lama} \u2192 ${e.baru}` : `${e.jenis || 'Dibuat'}: ${e.baru ?? ''}`}</TableCell>
                    <TableCell>{e.alasan || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
      </DialogActions>
    </Dialog>
  );
}
