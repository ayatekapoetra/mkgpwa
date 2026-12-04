'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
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
import { openNotification } from 'api/notification';
import { downloadPoPdf, errorMessage, fetchSupplierOptions, usePoAccess, usePoList } from 'api/fuel-management';
import { STATUS_FILTER_OPTIONS, currentMonthWita, formatDate, formatNumber, formatRp, listRowActions, monthOptions, statusChip } from './utils';
import { saveBlob } from './download';

// Ruang kanan agar tombol FAB tema tidak menimpa tepi tabel (pola halaman Master).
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

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

// Nilai besar ringkas untuk kartu: Rp 4,37 M / Rp 220 Jt.
const compactRp = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '-';
  if (Math.abs(n) >= 1e9) return `Rp ${formatNumber(n / 1e9, 2)} M`;
  if (Math.abs(n) >= 1e6) return `Rp ${formatNumber(n / 1e6, 2)} Jt`;
  return formatRp(n, 0);
};

function SummaryCard({ label, value, color }) {
  return (
    <MainCard content={false} sx={{ height: '100%' }}>
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" sx={{ mt: 0.5, color }}>
          {value}
        </Typography>
      </Box>
    </MainCard>
  );
}

export default function PurchaseOrderListScreen() {
  const router = useRouter();
  const { poAccess, poAccessLoading, poAccessError } = usePoAccess();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [pemasokId, setPemasokId] = useState('');
  const [bulan, setBulan] = useState(currentMonthWita());
  const [page, setPage] = useState(1);
  const [suppliers, setSuppliers] = useState([]);
  const [pdfBusy, setPdfBusy] = useState(null);
  const debounced = useDebouncedValue(search, 350);
  const months = useMemo(() => monthOptions(12), []);

  useEffect(() => setPage(1), [debounced, status, pemasokId, bulan]);
  useEffect(() => {
    let cancelled = false;
    fetchSupplierOptions()
      .then((rows) => !cancelled && setSuppliers(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const params = useMemo(() => ({ q: debounced.trim(), status, pemasok_id: pemasokId, bulan, page, perPage: PER_PAGE }), [debounced, status, pemasokId, bulan, page]);
  const { poList, poSummary, poLoading, poError, poValidating, poMutate } = usePoList(params);
  const canInsert = !!poAccess?.insert;
  const colSpan = 8;

  const onPdf = async (row) => {
    setPdfBusy(row.id);
    try {
      const { blob, filename } = await downloadPoPdf(row.id, row.nomor);
      saveBlob(blob, filename);
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengunduh PDF'));
    } finally {
      setPdfBusy(null);
    }
  };

  if (!poAccessLoading && poAccess && !poAccess.read) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin melihat Purchase Order Solar.</Alert>
      </MainCard>
    );
  }

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">
          Purchase Order Solar
        </Typography>
        {poAccessError && <Alert severity="error">Gagal memuat hak akses. Muat ulang halaman atau hubungi admin.</Alert>}

        <Grid container spacing={2}>
          <Grid item xs={6} lg={3}>
            <SummaryCard label="PO bulan ini" value={`${formatNumber(poSummary?.jumlah_po ?? 0, 0)} PO`} />
          </Grid>
          <Grid item xs={6} lg={3}>
            <SummaryCard label="Volume bulan ini" value={`${formatNumber(poSummary?.volume ?? 0, 0)} L`} />
          </Grid>
          <Grid item xs={6} lg={3}>
            <SummaryCard label="Nilai bulan ini" value={compactRp(poSummary?.nilai ?? 0)} />
          </Grid>
          <Grid item xs={6} lg={3}>
            <SummaryCard label="Menunggu persetujuan" value={`${formatNumber(poSummary?.menunggu ?? 0, 0)} PO`} color={Number(poSummary?.menunggu) > 0 ? 'warning.main' : undefined} />
          </Grid>
        </Grid>

        <MainCard content={false}>
          <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems={{ lg: 'center' }}>
              <TextField
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor PO / supplier…"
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
              <TextField select size="small" value={pemasokId} onChange={(e) => setPemasokId(e.target.value)} inputProps={{ 'aria-label': 'Filter supplier' }} sx={{ minWidth: 220 }}>
                <MenuItem value="">Supplier: Semua</MenuItem>
                {suppliers.map((s) => (
                  <MenuItem key={s.pemasok_id ?? s.id} value={String(s.pemasok_id ?? s.id)}>
                    {s.nama}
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
                <Button variant="contained" onClick={() => router.push('/fuel-management/purchase-orders/new')} sx={{ whiteSpace: 'nowrap' }}>
                  + Buat PO
                </Button>
              )}
            </Stack>

            <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 880 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Nomor PO</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Tanggal</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 180 }}>Supplier</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Qty (L)
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Harga/L
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      Total (Rp)
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>Status</TableCell>
                    <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 130, zIndex: 2 })}>
                      Aksi
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {poLoading && !poList.rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <LinearProgress />
                      </TableCell>
                    </TableRow>
                  )}
                  {poError && !poLoading && (
                    <TableRow>
                      <TableCell colSpan={colSpan}>
                        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => poMutate()}>Coba lagi</Button>}>
                          {errorMessage(poError, 'Gagal memuat data')}
                        </Alert>
                      </TableCell>
                    </TableRow>
                  )}
                  {!poLoading && !poError && !poList.rows.length && (
                    <TableRow>
                      <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">Belum ada PO{canInsert ? ' — klik + Buat PO' : ''}</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {poList.rows.map((row) => {
                    const chip = statusChip(row.status, row.revisi_ke);
                    const actions = listRowActions(row);
                    return (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{row.nomor || <Typography variant="caption" color="text.secondary">(belum bernomor)</Typography>}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(row.tanggal_po)}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{row.pemasok_nama || '-'}</TableCell>
                        <TableCell align="right">{formatNumber(row.qty_liter, 0)}</TableCell>
                        <TableCell align="right">{formatNumber(row.total_per_liter, 2)}</TableCell>
                        <TableCell align="right">{formatNumber(row.total, 0)}</TableCell>
                        <TableCell>
                          <Chip size="small" color={chip.color} label={chip.label} variant="light" />
                        </TableCell>
                        <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 130 })}>
                          {actions.view && (
                            <Button size="small" onClick={() => router.push(`/fuel-management/purchase-orders/${row.id}`)} aria-label={`Lihat PO ${row.nomor || row.id}`}>
                              Lihat
                            </Button>
                          )}
                          {actions.pdf && (
                            <Button size="small" disabled={pdfBusy === row.id} onClick={() => onPdf(row)} aria-label={`Unduh PDF ${row.nomor}`}>
                              {pdfBusy === row.id ? '…' : 'PDF'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {poValidating && poList.rows.length > 0 && <LinearProgress />}
            </TableContainer>
            <Paginate page={poList.page} lastPage={poList.lastPage} total={poList.total} perPage={PER_PAGE} onPageChange={setPage} />
          </Stack>
        </MainCard>
      </Stack>
    </Box>
  );
}
