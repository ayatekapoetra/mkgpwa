'use client';

import { Suspense, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { errorMessage, usePeriodAccess, usePeriodList } from 'api/fuel-management';
import { accountingStatus } from '../accounting-status';
import PeriodDetail from './detail';
import { formatDateTime, monthLabel, normalizePeriodList, periodStatus } from './utils';

const FAB_SAFE_PX = 80;

function PeriodList({ onOpen }) {
  const { raw, loading, error, mutate } = usePeriodList();
  const list = useMemo(() => normalizePeriodList(raw), [raw]);
  if (loading && !raw) return <LinearProgress />;
  if (error) {
    return (
      <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
        {errorMessage(error, 'Gagal memuat daftar bulan')}
      </Alert>
    );
  }
  if (!list.ready) return <Alert severity="info">Tutup Bulan Solar belum aktif di server ini. Hubungi admin sistem.</Alert>;
  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Table size="small" sx={{ minWidth: 720 }}>
        <TableHead>
          <TableRow>
            <TableCell>Bulan</TableCell>
            <TableCell>Cabang</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Ditutup oleh</TableCell>
            <TableCell>Jurnal</TableCell>
            <TableCell align="right">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {!list.rows.length && (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                <Typography color="text.secondary">Belum ada bulan dengan stok solar.</Typography>
              </TableCell>
            </TableRow>
          )}
          {list.rows.map((r) => {
            const s = periodStatus(r);
            const acc = accountingStatus(r.akunting);
            return (
              <TableRow key={`${r.branch_id}-${r.periode}`} hover>
                <TableCell sx={{ fontWeight: 600 }}>{monthLabel(r.periode)}</TableCell>
                <TableCell>{r.branch_nama}</TableCell>
                <TableCell>
                  <Chip size="small" variant="light" color={s.color} label={s.label} />
                </TableCell>
                <TableCell>{r.status === 'DITUTUP' ? `${r.ditutup_oleh || '-'}, ${formatDateTime(r.closed_at)}` : '-'}</TableCell>
                <TableCell>{acc ? <Chip size="small" variant="light" color={acc.color} label={acc.label} /> : r.aktif_akunting ? '-' : 'Tidak dijurnal'}</TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => onOpen(r)} aria-label={`Periksa ${monthLabel(r.periode)} ${r.branch_nama}`}>
                    {r.status === 'DITUTUP' ? 'Lihat' : 'Periksa'}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function PeriodContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const branchId = /^\d+$/.test(searchParams.get('cabang') || '') ? searchParams.get('cabang') : '';
  const periode = /^\d{4}-\d{2}$/.test(searchParams.get('bulan') || '') ? searchParams.get('bulan') : '';
  const { access, accessLoading, accessError } = usePeriodAccess();
  const detail = !!branchId && !!periode;

  return (
    <MainCard content={false}>
      <Box sx={{ p: { xs: 2, md: 3 }, pr: { xs: 2, md: `${FAB_SAFE_PX}px` } }}>
        {!(detail && access?.read) && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="h4" component="h1">
              Tutup Bulan Solar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Kunci transaksi solar per cabang setelah bulan selesai dan semua tangki diopname.
            </Typography>
          </Box>
        )}
        {accessLoading ? (
          <LinearProgress />
        ) : !access?.read ? (
          <Alert severity="warning">{accessError ? 'Akses Tutup Bulan Solar ditolak atau tidak dapat diperiksa.' : 'Anda tidak memiliki izin melihat Tutup Bulan Solar.'}</Alert>
        ) : detail ? (
          <PeriodDetail key={`${branchId}-${periode}`} branchId={branchId} periode={periode} access={access} onBack={() => router.push(pathname)} />
        ) : (
          <PeriodList onOpen={(r) => router.push(`${pathname}?cabang=${r.branch_id}&bulan=${r.periode}`)} />
        )}
      </Box>
    </MainCard>
  );
}

export default function PeriodCloseScreen() {
  return (
    <Suspense fallback={null}>
      <PeriodContent />
    </Suspense>
  );
}
