'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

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
import Paginate from 'components/Paginate';
import { errorMessage, fetchTankOptions, normalizeList, useTransferAccess, useTransferList, useTransferPartnerSummary } from 'api/fuel-management';
import { TRANSFER_LIST_PATH, TRANSFER_TYPES, formatDate, formatNumber, normalizePartnerSummary, normalizeTransferRows, routeText, statusLabel, todayWita } from './utils';

const FAB_SAFE_PX = 80;
const PER_PAGE = 25;

const stickyCell = (extra = {}) => ({
  position: 'sticky',
  right: 0,
  zIndex: 1,
  bgcolor: 'background.paper',
  backgroundImage: 'none',
  boxShadow: (theme) => `-1px 0 0 ${theme.palette.divider}`,
  ...extra
});

const monthStart = () => `${todayWita().slice(0, 7)}-01`;

function PartnerSummary({ params }) {
  const { raw, loading, error } = useTransferPartnerSummary(params);
  const s = useMemo(() => normalizePartnerSummary(raw), [raw]);
  return (
    <MainCard title="Utang / Piutang Mitra" content={false} data-testid="partner-summary">
      <Box sx={{ p: 2 }}>
        {loading && <LinearProgress />}
        {error && <Alert severity="error">{errorMessage(error, 'Gagal memuat ringkasan mitra')}</Alert>}
        {!loading && !error && !s.items.length && <Typography color="text.secondary">Belum ada transfer ke/dari mitra.</Typography>}
        {s.items.length > 0 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Mitra</TableCell>
                  <TableCell align="right">Utang (L)</TableCell>
                  <TableCell align="right">Piutang (L)</TableCell>
                  <TableCell align="right">Neto (L)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {s.items.map((p) => (
                  <TableRow key={p.id || p.kode}>
                    <TableCell sx={{ fontWeight: 700 }}>{p.kode || p.nama}</TableCell>
                    <TableCell align="right">{formatNumber(p.utang, 2, 2)}</TableCell>
                    <TableCell align="right">{formatNumber(p.piutang, 2, 2)}</TableCell>
                    <TableCell align="right" sx={{ color: p.neto < 0 ? 'error.main' : 'success.main', fontWeight: 600 }}>
                      {formatNumber(p.neto, 2, 2)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    {formatNumber(s.totalUtang, 2, 2)}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    {formatNumber(s.totalPiutang, 2, 2)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Piutang = supply ke mitra (stok MTK berkurang). Utang = terima dari mitra (stok MTK bertambah). Belum ada pelunasan.
        </Typography>
      </Box>
    </MainCard>
  );
}

export default function TransferListScreen() {
  const router = useRouter();
  const { access, accessLoading } = useTransferAccess();
  const [dari, setDari] = useState(monthStart());
  const [sampai, setSampai] = useState(todayWita());
  const [jenis, setJenis] = useState('');
  const [tankId, setTankId] = useState('');
  const [page, setPage] = useState(1);
  const [tanks, setTanks] = useState([]);

  useEffect(() => setPage(1), [dari, sampai, jenis, tankId]);
  useEffect(() => {
    let cancelled = false;
    fetchTankOptions()
      .then((rows) => !cancelled && setTanks(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const params = useMemo(() => ({ dari, sampai, jenis, tank_id: tankId, page, perPage: PER_PAGE }), [dari, sampai, jenis, tankId, page]);
  const summaryParams = useMemo(() => ({ dari, sampai }), [dari, sampai]);
  const { raw, loading, error, validating, mutate } = useTransferList(params);
  const list = useMemo(() => normalizeList(raw, PER_PAGE), [raw]);
  const rows = useMemo(() => normalizeTransferRows(list.rows), [list.rows]);
  const canInsert = !!access?.insert;
  const canUpdate = !!access?.update;
  const colSpan = 8;

  if (!accessLoading && access && !access.read) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin melihat Transfer Solar.</Alert>
      </MainCard>
    );
  }

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
            Transfer Solar
          </Typography>
          {canInsert && (
            <Button variant="contained" onClick={() => router.push(`${TRANSFER_LIST_PATH}/new`)} sx={{ whiteSpace: 'nowrap' }}>
              + Transfer
            </Button>
          )}
        </Stack>

        <MainCard content={false}>
          <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5}>
              <TextField size="small" type="date" label="Dari" value={dari} onChange={(e) => setDari(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
              <TextField size="small" type="date" label="Sampai" value={sampai} onChange={(e) => setSampai(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
              <TextField select size="small" value={jenis} onChange={(e) => setJenis(e.target.value)} inputProps={{ 'aria-label': 'Filter jenis' }} sx={{ minWidth: 190 }}>
                <MenuItem value="">Jenis: Semua</MenuItem>
                {TRANSFER_TYPES.map((t) => (
                  <MenuItem key={t.value} value={t.value}>
                    {t.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select size="small" value={tankId} onChange={(e) => setTankId(e.target.value)} inputProps={{ 'aria-label': 'Filter tangki' }} sx={{ minWidth: 160 }}>
                <MenuItem value="">Tangki: Semua</MenuItem>
                {tanks.map((t) => (
                  <MenuItem key={t.id} value={String(t.id)}>
                    {t.kode}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 820 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Tanggal</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Jam</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Jenis</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Asal → Tujuan</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Jumlah (L)
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Status</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Nomor</TableCell>
                    <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 120, zIndex: 2 })}>
                      Aksi
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && !rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <LinearProgress />
                      </TableCell>
                    </TableRow>
                  )}
                  {error && !loading && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
                          {errorMessage(error, 'Gagal memuat data')}
                        </Alert>
                      </TableCell>
                    </TableRow>
                  )}
                  {!loading && !error && !rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">Belum ada transfer pada filter ini{canInsert ? ' — klik + Transfer' : ''}</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {rows.map((row) => {
                    const st = statusLabel(row);
                    return (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(row.tanggal)}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.jam ? row.jam.replace(':', '.') : '-'}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{TRANSFER_TYPES.find((t) => t.value === row.jenis)?.label || row.jenis}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{routeText(row)}</TableCell>
                        <TableCell align="right">{formatNumber(row.jumlah, 2, 2)}</TableCell>
                        <TableCell>{st === '-' ? '-' : <Chip size="small" label={st} color={st === 'Utang' ? 'error' : 'success'} variant="light" />}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.nomor || '-'}</TableCell>
                        <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 120 })}>
                          <Button size="small" onClick={() => router.push(`${TRANSFER_LIST_PATH}/${row.id}`)} aria-label={`Lihat ${row.nomor || row.id}`}>
                            Lihat
                          </Button>
                          {canUpdate && (
                            <Button size="small" onClick={() => router.push(`${TRANSFER_LIST_PATH}/${row.id}/edit`)} aria-label={`Ubah ${row.nomor || row.id}`}>
                              Ubah
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {validating && rows.length > 0 && <LinearProgress />}
            </TableContainer>
            <Paginate page={list.page} lastPage={list.lastPage} total={list.total} perPage={PER_PAGE} onPageChange={setPage} />
          </Stack>
        </MainCard>

        <PartnerSummary params={summaryParams} />
      </Stack>
    </Box>
  );
}
