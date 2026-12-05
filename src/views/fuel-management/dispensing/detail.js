'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { deleteDispensing, errorMessage, useDispensingAccess, useDispensingDetail } from 'api/fuel-management';
import ReasonDialog from './reason-dialog';
import { DISPENSING_LIST_PATH, eventMeta, formatDate, formatHm, formatNumber, normalizeDispensingDetail } from './utils';

const FAB_SAFE_PX = 80;

function Row({ label, children }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.6 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: { xs: 120, sm: 170 }, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Stack>
  );
}

// Nilai lama → baru dari event (nilai_lama / nilai_baru JSON).
const changeText = (ev) => {
  const parse = (v) => {
    if (!v) return null;
    if (typeof v === 'object') return v;
    try {
      return JSON.parse(v);
    } catch {
      return null;
    }
  };
  const a = parse(ev.nilai_lama);
  const b = parse(ev.nilai_baru);
  if (!a || !b) return '';
  return Object.keys(b)
    .filter((k) => String(a[k] ?? '') !== String(b[k] ?? ''))
    .map((k) => `${k}: ${a[k] ?? '-'} \u2192 ${b[k] ?? '-'}`)
    .join('; ');
};

export default function DispensingDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { access } = useDispensingAccess();
  const { raw, loading, error, mutate } = useDispensingDetail(id);
  const [delOpen, setDelOpen] = useState(false);
  const detail = useMemo(() => normalizeDispensingDetail(raw), [raw]);
  const r = detail?.row;
  const deleted = r && String(r.aktif).toUpperCase() === 'N';
  const events = [...(detail?.events || [])].sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));

  const doDelete = async (alasan) => {
    await deleteDispensing(id, alasan);
    openNotification({ open: true, title: 'success', message: 'Solar Keluar dihapus; kartu stok dikoreksi.', alert: { color: 'success' } });
    setDelOpen(false);
    mutate();
  };

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` }, maxWidth: 900 }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap" useFlexGap>
          <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
            Solar Keluar {r?.nomor || ''}
          </Typography>
          {deleted && <Chip color="error" size="small" label="Dihapus" variant="light" />}
          <Button onClick={() => router.push(DISPENSING_LIST_PATH)}>Kembali</Button>
          {r && !deleted && access?.update && (
            <Button variant="outlined" onClick={() => router.push(`${DISPENSING_LIST_PATH}/${id}/edit`)}>
              Ubah
            </Button>
          )}
          {r && !deleted && access?.remove && (
            <Button variant="outlined" color="error" onClick={() => setDelOpen(true)}>
              Hapus
            </Button>
          )}
        </Stack>

        {loading && <LinearProgress />}
        {error && (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
            {errorMessage(error, 'Gagal memuat Solar Keluar')}
          </Alert>
        )}
        {!loading && !error && !r && <Alert severity="warning">Data tidak ditemukan.</Alert>}

        {r && (
          <>
            <MainCard title="Rincian">
              <Row label="Tanggal / jam">
                {formatDate(r.tanggal)} {r.jam ? r.jam.replace(':', '.') : ''}
              </Row>
              <Row label="Unit">{[r.unit_kode, r.unit_nama].filter(Boolean).join(' · ') || '-'}</Row>
              <Row label="Tangki sumber">{r.tank_kode || '-'}</Row>
              <Row label="HM/KM">{formatHm(r)}</Row>
              <Row label="Selisih HM/KM">{r.hm_selisih === null ? '-' : `${formatNumber(r.hm_selisih, 1)} ${r.uom}`}</Row>
              <Row label="Jumlah">{formatNumber(r.jumlah, 2, 2)} L</Row>
              <Row label="Pekerjaan">{r.pekerjaan || '-'}</Row>
              <Row label="Catatan">{r.catatan || '-'}</Row>
              <Row label="Dibuat oleh">{r.createdby_nama || '-'}</Row>
            </MainCard>

            <MainCard title="Riwayat">
              {!events.length && <Typography color="text.secondary">Belum ada riwayat.</Typography>}
              <Stack spacing={1.25}>
                {events.map((ev, i) => {
                  const m = eventMeta(ev.aksi);
                  return (
                    <Box key={ev.id || i}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Chip size="small" label={m.label} color={m.color === 'grey' ? 'default' : m.color} variant="light" />
                        <Typography variant="caption" color="text.secondary">
                          {ev.waktu ? String(ev.waktu).replace('T', ' ').slice(0, 16) : ''} {ev.user_nama || ev.user || ''}
                        </Typography>
                      </Stack>
                      {changeText(ev) && (
                        <Typography variant="body2" sx={{ mt: 0.25, overflowWrap: 'anywhere' }}>
                          {changeText(ev)}
                        </Typography>
                      )}
                      {ev.alasan && (
                        <Typography variant="body2" color="text.secondary">
                          Alasan: {ev.alasan}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            </MainCard>
          </>
        )}
      </Stack>
      <ReasonDialog open={delOpen} title="Hapus Solar Keluar?" text="Transaksi ditandai dihapus dan kartu stok tangki mendapat baris pembalik (baris lama tidak dihapus)." onClose={() => setDelOpen(false)} onConfirm={doDelete} />
    </Box>
  );
}
