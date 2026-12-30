'use client';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { approveOpname, cancelOpname, errorMessage, rejectOpname, useOpnameDetail } from 'api/fuel-management';
import ActionReasonDialog from '../action-reason-dialog';
import { fmtDiff, fmtL, formatDate, formatDateTime, opnameEvent, opnameStatus } from './utils';

const notify = (message) => openNotification({ open: true, title: 'success', message, alert: { color: 'success' } });

function Row({ label, children, color }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.5 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: { xs: 130, sm: 170 }, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" color={color} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Stack>
  );
}

export default function OpnameDetailDialog({ id, onClose, onChanged }) {
  const { raw, loading, error, mutate } = useOpnameDetail(id);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const r = raw?.rows || null;
  const chip = opnameStatus(r?.status);
  const izin = r?.izin || {};
  const berubah = r?.status === 'MENUNGGU' && Number(r.liter_buku) !== Number(r.liter_buku_sekarang);

  const done = async (message) => {
    notify(message);
    await mutate();
    onChanged();
  };

  const approve = async () => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await approveOpname(r.id, r.liter_buku_sekarang);
      await done(`Opname ${r.nomor} disetujui.`);
    } catch (err) {
      setActionError(errorMessage(err, 'Gagal menyetujui opname'));
      mutate();
    } finally {
      setBusy(false);
    }
  };

  const confirmReason = async (alasan) => {
    await (reason === 'tolak' ? rejectOpname : cancelOpname)(r.id, alasan);
    setReason('');
    await done(`Opname ${r.nomor} ${reason === 'tolak' ? 'ditolak' : 'dibatalkan'}.`);
  };

  return (
    <>
      <Dialog open={!!id} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} alignItems="center">
            <span>{r ? `Opname ${r.nomor}` : 'Opname Solar'}</span>
            {r && <Chip size="small" variant="light" color={chip.color} label={chip.label} />}
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {loading && <LinearProgress />}
          {error && !loading && <Alert severity="error">{errorMessage(error, 'Gagal memuat opname')}</Alert>}
          {actionError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {actionError}
            </Alert>
          )}
          {r && (
            <Stack spacing={2}>
              <Box>
                <Row label="Tangki">
                  {r.tank_kode} · {r.tank_nama}
                </Row>
                <Row label="Cabang">{r.branch_nama}</Row>
                <Row label="Hari operasional">{formatDate(r.tanggal)}</Row>
                <Row label="Liter buku">{fmtL(r.liter_buku_sekarang)}</Row>
                <Row label="Liter sonding">{r.liter_sonding === null ? 'Belum ada sonding hari itu' : fmtL(r.liter_sonding)}</Row>
                <Row label="Liter hasil ukur">
                  <b>{fmtL(r.liter_fisik)}</b>
                </Row>
                <Row label="Selisih">
                  <b>{fmtDiff(r.selisih_sekarang)}</b>
                </Row>
                {r.alasan && <Row label="Alasan">{r.alasan}</Row>}
                {r.alasan_tolak && (
                  <Row label="Alasan tolak" color="error.main">
                    {r.alasan_tolak}
                  </Row>
                )}
                {r.alasan_batal && (
                  <Row label="Alasan batal" color="error.main">
                    {r.alasan_batal}
                  </Row>
                )}
              </Box>
              {berubah && <Alert severity="warning">Liter buku berubah dari {fmtL(r.liter_buku)} sejak diajukan. Periksa selisihnya sebelum menyetujui.</Alert>}
              {izin.setujui && <Alert severity="info">Setelah disetujui, stok tangki menjadi {fmtL(r.liter_fisik)} dan transaksi tangki ini sampai {formatDate(r.tanggal)} terkunci.</Alert>}
              {r.status === 'MENUNGGU' && izin.tolak && !izin.setujui && <Alert severity="info">Opname yang Anda ajukan sendiri harus disetujui orang lain.</Alert>}
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                  Riwayat
                </Typography>
                {(r.riwayat || []).map((e) => (
                  <Typography key={e.id} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                    {formatDateTime(e.waktu)} · {e.user_nama || '-'} · {opnameEvent(e.aksi)}
                    {e.alasan ? `: ${e.alasan}` : ''}
                  </Typography>
                ))}
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button onClick={onClose} disabled={busy}>
            Tutup
          </Button>
          {izin.batal && (
            <Button color="error" disabled={busy} onClick={() => setReason('batal')}>
              Batalkan
            </Button>
          )}
          {izin.tolak && (
            <Button variant="outlined" color="error" disabled={busy} onClick={() => setReason('tolak')}>
              Tolak
            </Button>
          )}
          {izin.setujui && (
            <Button variant="contained" color="success" disabled={busy} onClick={approve}>
              {busy ? 'Memproses\u2026' : 'Setujui'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <ActionReasonDialog
        open={!!reason}
        title={reason === 'tolak' ? `Tolak opname ${r?.nomor || ''}` : `Batalkan opname ${r?.nomor || ''}`}
        description={reason === 'batal' && r?.status === 'DISETUJUI' ? 'Selisihnya dihapus dari kartu stok dan transaksi tangki sebelum hari itu bisa diubah lagi.' : 'Pengaju bisa mengajukan opname baru setelahnya.'}
        confirmLabel={reason === 'tolak' ? 'Tolak' : 'Batalkan opname'}
        onClose={() => setReason('')}
        onConfirm={confirmReason}
      />
    </>
  );
}
