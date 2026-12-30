'use client';

import { useState } from 'react';
import NextLink from 'next/link';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { closePeriod, errorMessage, reopenPeriod, revalidateFuelData, usePeriodCheck } from 'api/fuel-management';
import ActionReasonDialog from '../action-reason-dialog';
import { accountingStatus } from '../accounting-status';
import { checkLink, checkTone, fmtL, formatDateTime, monthLabel, periodEvent, periodStatus, sortChecks, totalLines } from './utils';

const notify = (message) => openNotification({ open: true, title: 'success', message, alert: { color: 'success' } });

function CheckItem({ check }) {
  const tone = checkTone(check);
  const link = checkLink(check);
  const more = check.jumlah - (check.rincian || []).length;
  if (check.ok) {
    return (
      <Alert severity="success" sx={{ py: 0 }}>
        {check.label}
      </Alert>
    );
  }
  return (
    <Alert
      severity={tone.severity}
      data-testid={`period-check-${check.kode}`}
      action={
        link ? (
          <Button color="inherit" size="small" component={NextLink} href={link}>
            Buka
          </Button>
        ) : null
      }
    >
      <AlertTitle sx={{ mb: 0.25 }}>
        {check.label}
        {check.wajib ? '' : ' (peringatan)'}
      </AlertTitle>
      {check.pesan}
      {check.rincian?.length > 0 && (
        <Box component="span" sx={{ display: 'block', mt: 0.5, overflowWrap: 'anywhere' }}>
          {check.rincian.join(' \u00b7 ')}
          {more > 0 ? ` \u00b7 dan ${more} lainnya` : ''}
        </Box>
      )}
    </Alert>
  );
}

export default function PeriodDetail({ branchId, periode, access, onBack }) {
  const { raw, loading, error, validating, mutate } = usePeriodCheck(branchId, periode);
  const [confirm, setConfirm] = useState(false);
  const [reopen, setReopen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const d = raw?.rows || null;

  const close = async () => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await closePeriod(branchId, periode);
      setConfirm(false);
      notify(`Bulan ${monthLabel(periode)} ${d.branch.nama} ditutup.`);
      await revalidateFuelData();
    } catch (err) {
      setConfirm(false);
      setActionError(errorMessage(err, 'Gagal menutup bulan'));
      mutate();
    } finally {
      setBusy(false);
    }
  };

  const doReopen = async (alasan) => {
    await reopenPeriod(branchId, periode, alasan);
    setReopen(false);
    notify(`Bulan ${monthLabel(periode)} ${d.branch.nama} dibuka lagi.`);
    await revalidateFuelData();
  };

  if (loading && !d) return <LinearProgress />;
  if (error && !d) {
    return (
      <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
        {errorMessage(error, 'Gagal memeriksa bulan ini')}
      </Alert>
    );
  }
  if (!d) return null;

  const status = periodStatus(d);
  const acc = accountingStatus(d.akunting);
  const closed = d.status === 'DITUTUP';
  const blocking = d.checks.filter((c) => !c.ok && c.wajib).length;
  const tanks = d.ringkasan?.tanks || [];

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h4" component="h2">
              {monthLabel(periode)} · {d.branch.nama}
            </Typography>
            <Chip size="small" variant="light" color={status.color} label={status.label} />
            {acc && <Chip size="small" variant="light" color={acc.color} label={acc.label} />}
          </Stack>
          {closed && (
            <Typography variant="body2" color="text.secondary">
              Ditutup oleh {d.ditutup_oleh || '-'} pada {formatDateTime(d.closed_at)}
            </Typography>
          )}
        </Box>
        <Button onClick={onBack}>Kembali</Button>
        {closed && access.approve && (
          <Button variant="outlined" color="warning" disabled={busy || !!d.hpp_diposting} onClick={() => setReopen(true)}>
            Buka Lagi
          </Button>
        )}
        {!closed && access.insert && (
          <Button variant="contained" disabled={busy || !d.bisa_tutup} onClick={() => setConfirm(true)}>
            Tutup Bulan
          </Button>
        )}
      </Stack>
      {validating && <LinearProgress />}
      {actionError && (
        <Alert severity="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}
      {acc?.kode === 'GAGAL' && acc.message && <Alert severity="error">mkgkeu menolak ringkasan ini: {acc.message}</Alert>}
      {closed && d.hpp_diposting && <Alert severity="info">Biaya solar bulan ini sudah dijurnal di mkgkeu ({formatDateTime(d.hpp_diposting)}). Bulan bisa dibuka lagi setelah akunting membatalkan jurnal itu.</Alert>}
      {d.status === 'DIBUKA' && d.alasan_buka && (
        <Alert severity="warning">
          Dibuka lagi oleh {d.dibuka_oleh || '-'} pada {formatDateTime(d.reopened_at)}: {d.alasan_buka}
        </Alert>
      )}

      <Box>
      <Grid container spacing={2}>
        {!closed && (
          <Grid item xs={12} lg={7}>
            <MainCard title="Pemeriksaan sebelum tutup" secondary={<Typography variant="body2" color="text.secondary">{blocking ? `${blocking} harus diperbaiki` : 'Siap ditutup'}</Typography>}>
              <Stack spacing={1}>
                {sortChecks(d.checks).map((c) => (
                  <CheckItem key={c.kode} check={c} />
                ))}
              </Stack>
            </MainCard>
          </Grid>
        )}
        <Grid item xs={12} lg={5}>
          <Stack spacing={2}>
            <MainCard title="Ringkasan liter">
              {totalLines(d.total).map((x) => (
                <Stack key={x.key} direction="row" justifyContent="space-between" spacing={2} sx={{ py: 0.6, ...(x.strong ? { borderTop: 1, borderColor: 'divider', mt: 0.5, pt: 1 } : {}) }}>
                  <Typography variant="body2" color={x.strong ? 'text.primary' : 'text.secondary'} sx={{ fontWeight: x.strong ? 600 : 400 }}>
                    {x.label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: x.strong ? 600 : 400, whiteSpace: 'nowrap' }}>
                    {fmtL(x.value)} L
                  </Typography>
                </Stack>
              ))}
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
                {d.aktif_akunting ? 'Liter ini dikirim ke mkgkeu saat bulan ditutup. Rupiahnya dihitung di mkgkeu.' : 'Bulan ini tidak dijurnal otomatis; penutupan hanya mengunci transaksi.'}
              </Typography>
            </MainCard>
            {d.riwayat?.length > 0 && (
              <MainCard title="Riwayat">
                <Stack spacing={1}>
                  {d.riwayat.map((e) => (
                    <Box key={e.id}>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(e.waktu)} · {e.user_nama || '-'}
                      </Typography>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                        {periodEvent(e.aksi)}
                        {e.alasan ? `: ${e.alasan}` : ''}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </MainCard>
            )}
          </Stack>
        </Grid>
      </Grid>
      </Box>

      <MainCard title="Liter per tangki" content={false}>
        <TableContainer>
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell>Tangki</TableCell>
                <TableCell align="right">Awal</TableCell>
                <TableCell align="right">Terima</TableCell>
                <TableCell align="right">Transfer</TableCell>
                <TableCell align="right">Mitra</TableCell>
                <TableCell align="right">Keluar</TableCell>
                <TableCell align="right">Opname</TableCell>
                <TableCell align="right">Akhir</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tanks.map((t) => (
                <TableRow key={t.id}>
                  <TableCell sx={{ fontWeight: 600 }}>{t.code}</TableCell>
                  <TableCell align="right">{fmtL(t.opening)}</TableCell>
                  <TableCell align="right">{fmtL(t.receipts)}</TableCell>
                  <TableCell align="right">{fmtL(Number(t.transfer_in) - Number(t.transfer_out))}</TableCell>
                  <TableCell align="right">{fmtL(Number(t.borrow_in) - Number(t.lend_out))}</TableCell>
                  <TableCell align="right">{fmtL(t.issue)}</TableCell>
                  <TableCell align="right">{fmtL(t.opname)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, color: Number(t.closing) < 0 ? 'error.main' : undefined }}>
                    {fmtL(t.closing)}
                  </TableCell>
                </TableRow>
              ))}
              {!tanks.length && (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography color="text.secondary">Tidak ada tangki.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </MainCard>

      <Dialog open={confirm} onClose={busy ? undefined : () => setConfirm(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Tutup {monthLabel(periode)}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Semua transaksi solar {d.branch.nama} bulan ini akan terkunci{d.aktif_akunting ? ' dan liternya dikirim ke mkgkeu' : ''}. Bulan masih bisa dibuka lagi dengan alasan selama biaya solarnya belum dijurnal.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)} disabled={busy}>
            Kembali
          </Button>
          <Button variant="contained" onClick={close} disabled={busy}>
            {busy ? 'Menutup\u2026' : 'Tutup Bulan'}
          </Button>
        </DialogActions>
      </Dialog>
      <ActionReasonDialog
        open={reopen}
        color="warning"
        title={`Buka lagi ${monthLabel(periode)}?`}
        description="Transaksi solar bulan ini bisa diubah lagi. Tutup kembali setelah perbaikan selesai supaya mkgkeu menerima liter yang baru."
        confirmLabel="Buka Lagi"
        onClose={() => setReopen(false)}
        onConfirm={doReopen}
      />
    </Stack>
  );
}
