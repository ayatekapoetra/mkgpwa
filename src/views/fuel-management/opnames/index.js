'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { errorMessage, revalidateFuelData, useOpnameAccess, useOpnameList } from 'api/fuel-management';
import OpnameFormDialog from './form-dialog';
import OpnameDetailDialog from './detail-dialog';
import { OPNAME_STATUS, fmtDiffNum, fmtNum, formatDate, normalizeOpnameList, opnameStatus } from './utils';

const FAB_SAFE_PX = 80;

function OpnameContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const periode = /^\d{4}-\d{2}$/.test(searchParams.get('bulan') || '') ? searchParams.get('bulan') : '';
  const status = OPNAME_STATUS[searchParams.get('status')] ? searchParams.get('status') : '';
  const { access, accessLoading, accessError } = useOpnameAccess();
  const { raw, loading, error, validating, mutate } = useOpnameList(useMemo(() => ({ periode, status }), [periode, status]));
  const list = useMemo(() => normalizeOpnameList(raw), [raw]);
  const [formOpen, setFormOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const setFilter = (key, value) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const body = () => {
    if (accessLoading) return <LinearProgress />;
    if (!access?.read) return <Alert severity="warning">{accessError ? 'Akses Opname Solar ditolak atau tidak dapat diperiksa.' : 'Anda tidak memiliki izin melihat Opname Solar.'}</Alert>;
    if (!list.ready) return <Alert severity="info">Opname Solar belum aktif di server ini. Hubungi admin sistem.</Alert>;
    return (
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField type="month" size="small" label="Bulan" value={periode} onChange={(e) => setFilter('bulan', e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 180 }} />
          <TextField select size="small" label="Status" value={status} onChange={(e) => setFilter('status', e.target.value)} sx={{ minWidth: 220 }}>
            <MenuItem value="">Semua status</MenuItem>
            {Object.entries(OPNAME_STATUS).map(([k, s]) => (
              <MenuItem key={k} value={k}>
                {s.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        {error && !loading && (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
            {errorMessage(error, 'Gagal memuat opname')}
          </Alert>
        )}
        <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>Nomor</TableCell>
                <TableCell>Hari operasional</TableCell>
                <TableCell>Tangki</TableCell>
                <TableCell align="right">Stock (L)</TableCell>
                <TableCell align="right">Nilai Sonding (L)</TableCell>
                <TableCell align="right">Selisih (L)</TableCell>
                <TableCell>Diajukan oleh</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && !list.rows.length && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">{periode || status ? 'Tidak ada opname pada filter ini.' : 'Belum ada opname. Isi Sonding Tutup hari terakhir bulan, lalu ajukan opnamenya di sini.'}</Typography>
                  </TableCell>
                </TableRow>
              )}
              {list.rows.map((r) => {
                const chip = opnameStatus(r.status);
                return (
                  <TableRow key={r.id} hover sx={{ cursor: 'pointer' }} onClick={() => setDetailId(r.id)}>
                    <TableCell>
                      <Button size="small" sx={{ px: 0, minWidth: 0, fontWeight: 600 }} onClick={() => setDetailId(r.id)}>
                        {r.nomor}
                      </Button>
                    </TableCell>
                    <TableCell>{formatDate(r.tanggal)}</TableCell>
                    <TableCell>{r.tank_kode}</TableCell>
                    <TableCell align="right">{fmtNum(r.liter_buku)}</TableCell>
                    <TableCell align="right">{fmtNum(r.liter_fisik)}</TableCell>
                    <TableCell align="right">{fmtDiffNum(r.selisih_liter)}</TableCell>
                    <TableCell>{r.dibuat_oleh || '-'}</TableCell>
                    <TableCell>
                      <Chip size="small" variant="light" color={chip.color} label={chip.label} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {(loading || validating) && <LinearProgress />}
        </TableContainer>
      </Stack>
    );
  };

  return (
    <MainCard content={false}>
      <Box sx={{ p: { xs: 2, md: 3 }, pr: { xs: 2, md: `${FAB_SAFE_PX}px` } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h4" component="h1">
              Opname Solar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Samakan stock di sistem dengan nilai sonding tangki.
            </Typography>
          </Box>
          {access?.insert && list.ready && (
            <Button variant="contained" onClick={() => setFormOpen(true)} sx={{ whiteSpace: 'nowrap' }}>
              + Ajukan Opname
            </Button>
          )}
        </Stack>
        {body()}
      </Box>
      {formOpen && (
        <OpnameFormDialog
          initialDate={/^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('tanggal') || '') ? searchParams.get('tanggal') : ''}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            revalidateFuelData();
          }}
        />
      )}
      {detailId && <OpnameDetailDialog id={detailId} onClose={() => setDetailId(null)} onChanged={revalidateFuelData} />}
    </MainCard>
  );
}

export default function OpnameScreen() {
  return (
    <Suspense fallback={null}>
      <OpnameContent />
    </Suspense>
  );
}
