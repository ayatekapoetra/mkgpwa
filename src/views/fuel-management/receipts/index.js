'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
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
import { errorMessage, fetchTankOptions, useReceiptAccess, useReceiptList, useReceiptSummary } from 'api/fuel-management';
import { currentMonthWita, monthOptions } from '../purchase-orders/utils';
import { STATUS_FILTER_OPTIONS, formatNumber, formatSelisih, listRowActions, normalizeReceiptRows, normalizeReceiptSummary, receiptStatusChip, selisihColor, summaryText, RECEIPT_LIST_PATH } from './utils';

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

export default function ReceiptListScreen() {
  const router = useRouter();
  const { receiptAccess, receiptAccessLoading } = useReceiptAccess();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [tankId, setTankId] = useState('');
  const [bulan, setBulan] = useState(currentMonthWita());
  const [page, setPage] = useState(1);
  const [tanks, setTanks] = useState([]);
  const debounced = useDebouncedValue(search, 350);
  const months = useMemo(() => monthOptions(12), []);

  useEffect(() => setPage(1), [debounced, status, tankId, bulan]);
  useEffect(() => {
    let cancelled = false;
    fetchTankOptions()
      .then((rows) => !cancelled && setTanks(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const params = useMemo(() => ({ q: debounced.trim(), status, tank_id: tankId, bulan, page, perPage: PER_PAGE }), [debounced, status, tankId, bulan, page]);
  const { receiptList, receiptLoading, receiptError, receiptValidating, receiptMutate } = useReceiptList(params);
  const rows = useMemo(() => normalizeReceiptRows(receiptList.rows), [receiptList.rows]);
  const { summaryRaw, summaryMutate } = useReceiptSummary();
  const summary = useMemo(() => normalizeReceiptSummary(summaryRaw), [summaryRaw]);
  // Muat ulang ringkasan setiap daftar dimuat ulang.
  useEffect(() => {
    summaryMutate();
  }, [receiptList, summaryMutate]);
  const summaryPanels = [
    { key: 'dalam_perjalanan', title: 'Dalam perjalanan' },
    { key: 'menunggu_verifikasi', title: 'Menunggu verifikasi' }
  ];
  const canInsert = !!receiptAccess?.insert;
  const colSpan = 8;

  if (!receiptAccessLoading && receiptAccess && !receiptAccess.read) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin melihat Penerimaan Solar.</Alert>
      </MainCard>
    );
  }

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">
          Penerimaan Solar
        </Typography>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          {summaryPanels.map((p) => (
            <MainCard key={p.key} sx={{ flex: 1 }}>
              <Typography variant="subtitle2" color="text.secondary">
                {p.title}
              </Typography>
              <Typography variant="h5">{summaryText(summary[p.key])}</Typography>
            </MainCard>
          ))}
        </Stack>

        <MainCard content={false}>
          <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems={{ lg: 'center' }}>
              <TextField
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor TR / PO / plat…"
                inputProps={{ 'aria-label': 'Cari' }}
                sx={{ width: { xs: '100%', lg: 280 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchNormal1 size={16} />
                    </InputAdornment>
                  )
                }}
              />
              <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} inputProps={{ 'aria-label': 'Filter status' }} sx={{ minWidth: 190 }}>
                {STATUS_FILTER_OPTIONS.map((o) => (
                  <MenuItem key={o.value || 'all'} value={o.value}>
                    {o.label}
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
              <TextField select size="small" value={bulan} onChange={(e) => setBulan(e.target.value)} inputProps={{ 'aria-label': 'Filter bulan' }} sx={{ minWidth: 150 }}>
                <MenuItem value="">Bulan: Semua</MenuItem>
                {months.map((m) => (
                  <MenuItem key={m.value} value={m.value}>
                    {m.label}
                  </MenuItem>
                ))}
              </TextField>
              <Box sx={{ flexGrow: 1 }} />
              {canInsert && (
                <Button variant="contained" onClick={() => router.push(`${RECEIPT_LIST_PATH}/new`)} sx={{ whiteSpace: 'nowrap' }}>
                  + Terima Solar
                </Button>
              )}
            </Stack>

            <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 1000 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>PO</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 160 }}>Supplier</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Order (L)
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }} title="Belum tiba / dalam perjalanan">
                      Sisa (L)
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Masuk (L)
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Selisih
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Status</TableCell>
                    <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 120, zIndex: 2 })}>
                      Aksi
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {receiptLoading && !rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <LinearProgress />
                      </TableCell>
                    </TableRow>
                  )}
                  {receiptError && !receiptLoading && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => receiptMutate()}>Coba lagi</Button>}>
                          {errorMessage(receiptError, 'Gagal memuat data')}
                        </Alert>
                      </TableCell>
                    </TableRow>
                  )}
                  {!receiptLoading && !receiptError && !rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">Belum ada penerimaan{canInsert ? ' — klik + Terima Solar' : ''}</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {rows.map((row) => {
                    const chip = receiptStatusChip(row.status);
                    const actions = listRowActions(row);
                    return (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.po_nomor || '-'}</TableCell>
                        <TableCell>{row.pemasok_nama || '-'}</TableCell>
                        <TableCell align="right">{formatNumber(row.po_qty_liter, 2, 2)}</TableCell>
                        <TableCell align="right">{formatNumber(row.sisa_berjalan, 2, 2)}</TableCell>
                        <TableCell align="right">{formatNumber(row.total_masuk, 2, 2)}</TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap', color: selisihColor(row.selisih_liter, row.selisih_pct), fontWeight: 600 }}>
                          {formatSelisih(row.selisih_liter)}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" color={chip.color} label={chip.label} variant="light" />
                        </TableCell>
                        <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 120 })}>
                          <Button size="small" onClick={() => router.push(`${RECEIPT_LIST_PATH}/${row.id}`)} aria-label={`Lihat penerimaan ${row.nomor || row.id}`}>
                            Lihat
                          </Button>
                          {actions.edit && receiptAccess?.update && (
                            <Button size="small" onClick={() => router.push(`${RECEIPT_LIST_PATH}/${row.id}/edit`)} aria-label={`Edit penerimaan ${row.nomor || row.id}`}>
                              Edit
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {receiptValidating && rows.length > 0 && <LinearProgress />}
            </TableContainer>
            <Paginate page={receiptList.page} lastPage={receiptList.lastPage} total={receiptList.total} perPage={PER_PAGE} onPageChange={setPage} />
          </Stack>
        </MainCard>
      </Stack>
    </Box>
  );
}
