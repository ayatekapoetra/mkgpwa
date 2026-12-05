'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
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
import { SearchNormal1 } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { errorMessage, fetchTankOptions, normalizeList, useDispensingAccess, useDispensingList } from 'api/fuel-management';
import { DISPENSING_LIST_PATH, PEKERJAAN, dispensingTotals, formatDate, formatHm, formatNumber, normalizeDispensingRows, todayWita } from './utils';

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

export default function DispensingListScreen() {
  const router = useRouter();
  const { access, accessLoading } = useDispensingAccess();
  const [search, setSearch] = useState('');
  const [dari, setDari] = useState(todayWita());
  const [sampai, setSampai] = useState(todayWita());
  const [tankId, setTankId] = useState('');
  const [pekerjaan, setPekerjaan] = useState('');
  const [page, setPage] = useState(1);
  const [tanks, setTanks] = useState([]);
  const debounced = useDebouncedValue(search, 350);

  useEffect(() => setPage(1), [debounced, dari, sampai, tankId, pekerjaan]);
  useEffect(() => {
    let cancelled = false;
    fetchTankOptions()
      .then((rows) => !cancelled && setTanks(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const params = useMemo(() => ({ q: debounced.trim(), dari, sampai, tank_id: tankId, pekerjaan, page, perPage: PER_PAGE }), [debounced, dari, sampai, tankId, pekerjaan, page]);
  const { raw, loading, error, validating, mutate } = useDispensingList(params);
  const list = useMemo(() => normalizeList(raw, PER_PAGE), [raw]);
  const rows = useMemo(() => normalizeDispensingRows(list.rows), [list.rows]);
  const totals = dispensingTotals(list.extra, rows);
  const canInsert = !!access?.insert;
  const canUpdate = !!access?.update;
  const colSpan = 8;

  if (!accessLoading && access && !access.read) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin melihat Solar Keluar.</Alert>
      </MainCard>
    );
  }

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
            Solar Keluar
          </Typography>
          {canInsert && (
            <Button variant="contained" onClick={() => router.push(`${DISPENSING_LIST_PATH}/new`)} sx={{ whiteSpace: 'nowrap' }}>
              + Solar Keluar
            </Button>
          )}
        </Stack>

        <MainCard content={false}>
          <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems={{ lg: 'center' }}>
              <TextField size="small" type="date" label="Dari" value={dari} onChange={(e) => setDari(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
              <TextField size="small" type="date" label="Sampai" value={sampai} onChange={(e) => setSampai(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
              <TextField select size="small" value={tankId} onChange={(e) => setTankId(e.target.value)} inputProps={{ 'aria-label': 'Filter tangki' }} sx={{ minWidth: 160 }}>
                <MenuItem value="">Tangki: Semua</MenuItem>
                {tanks.map((t) => (
                  <MenuItem key={t.id} value={String(t.id)}>
                    {t.kode}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select size="small" value={pekerjaan} onChange={(e) => setPekerjaan(e.target.value)} inputProps={{ 'aria-label': 'Filter pekerjaan' }} sx={{ minWidth: 170 }}>
                <MenuItem value="">Pekerjaan: Semua</MenuItem>
                {PEKERJAAN.map((p) => (
                  <MenuItem key={p} value={p}>
                    {p}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari unit…"
                inputProps={{ 'aria-label': 'Cari unit' }}
                sx={{ width: { xs: '100%', lg: 220 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchNormal1 size={16} />
                    </InputAdornment>
                  )
                }}
              />
            </Stack>

            <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 820 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Tanggal</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Jam</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Unit</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      HM/KM
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Jumlah (L)
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Tangki</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Pekerjaan</TableCell>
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
                        <Typography color="text.secondary">Belum ada Solar Keluar pada filter ini{canInsert ? ' — klik + Solar Keluar' : ''}</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {rows.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(row.tanggal)}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.jam ? row.jam.replace(':', '.') : '-'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{row.unit_kode || '-'}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {formatHm(row)}
                      </TableCell>
                      <TableCell align="right">{formatNumber(row.jumlah, 2, 2)}</TableCell>
                      <TableCell>{row.tank_kode || '-'}</TableCell>
                      <TableCell>{row.pekerjaan || '-'}</TableCell>
                      <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 120 })}>
                        <Button size="small" onClick={() => router.push(`${DISPENSING_LIST_PATH}/${row.id}`)} aria-label={`Lihat ${row.nomor || row.id}`}>
                          Lihat
                        </Button>
                        {canUpdate && (
                          <Button size="small" onClick={() => router.push(`${DISPENSING_LIST_PATH}/${row.id}/edit`)} aria-label={`Ubah ${row.nomor || row.id}`}>
                            Ubah
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {validating && rows.length > 0 && <LinearProgress />}
            </TableContainer>

            <Typography variant="subtitle2" data-testid="dispensing-total">
              Total (filter): {formatNumber(totals.transaksi, 0)} transaksi · {formatNumber(totals.liter, 2, 2)} L
            </Typography>
            <Paginate page={list.page} lastPage={list.lastPage} total={list.total} perPage={PER_PAGE} onPageChange={setPage} />
          </Stack>
        </MainCard>
      </Stack>
    </Box>
  );
}
