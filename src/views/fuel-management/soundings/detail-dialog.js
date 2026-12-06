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
import { formatDate, formatDateTime, formatNumber, normalizeSoundingDetail, signedLiter } from './utils';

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
            {d.periode && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                Periode {d.periode}
              </Typography>
            )}
            {!d.editable && (d.lockedReason || d.transaksiBerikutnya.length > 0) && (
              <Alert severity="info" sx={{ mb: 1.5 }}>
                {d.lockedReason
                  ? `Terkunci: ${d.lockedReason}`
                  : `Terkunci: sudah ada transaksi hari berikutnya (${d.transaksiBerikutnya.slice(0, 5).join(', ')}).`}
              </Alert>
            )}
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
                  <TableCell>Keterangan</TableCell>
                  <TableCell align="right">Mutasi</TableCell>
                  <TableCell align="right">Saldo</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.transaksi.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>Tidak ada transaksi.</TableCell>
                  </TableRow>
                )}
                {d.transaksi.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.waktu}</TableCell>
                    <TableCell>{t.jenis}</TableCell>
                    <TableCell>{t.nomor}</TableCell>
                    <TableCell>{t.keterangan}</TableCell>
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
                {d.riwayat.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>{formatDateTime(e.waktu)}</TableCell>
                    <TableCell>{e.oleh}</TableCell>
                    <TableCell>{`${e.jenis}${e.perubahan ? ` \u2014 ${e.perubahan}` : ''}`}</TableCell>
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
