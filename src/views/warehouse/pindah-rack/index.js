'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import moment from 'moment';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Filter } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import { APP_DEFAULT_PATH } from 'config';
import { useGetRackMoveAccess, useGetRackMoves } from 'api/rack-move';
import useFilterStorage from 'hooks/useFilterStorage';
import FilterRackMoves from './filter';
import { formatQty } from './utils';

moment.locale('id');

const DEFAULT_FILTERS = { page: 1, limit: 20, q: '', status: '', gudang_id: '', start_date: '', end_date: '' };

const breadcrumbLinks = [
  { title: 'Home', to: APP_DEFAULT_PATH },
  { title: 'Barang Pindah Rack', to: '/warehouse/pindah-rack' }
];

const statusColor = { POSTED: 'success', VOID: 'error' };

export default function RackMoveScreen() {
  const [filters, setFilters, resetFilters] = useFilterStorage('mkg_filter_rack_moves', DEFAULT_FILTERS);
  const { data, dataLoading, dataError } = useGetRackMoves(filters);
  const { permissions } = useGetRackMoveAccess();
  const [openFilter, setOpenFilter] = useState(false);
  const rows = data?.items || [];

  return (
    <Fragment>
      <Breadcrumbs custom heading="Barang Pindah Rack" links={breadcrumbLinks} />
      <MainCard
        title={
          permissions?.can_insert ? (
            <Button variant="contained" component={Link} href="/warehouse/pindah-rack/create">Pindah Rack</Button>
          ) : (
            <Typography variant="h5">Barang Pindah Rack</Typography>
          )
        }
        secondary={
          <Tooltip title="Filter">
            <IconButton color="secondary" onClick={() => setOpenFilter((prev) => !prev)} sx={{ bgcolor: 'transparent', '&:hover': { bgcolor: 'transparent' } }}>
              <Filter />
            </IconButton>
          </Tooltip>
        }
        content={false}
      >
        <FilterRackMoves
          count={data?.meta?.total}
          data={filters}
          setData={setFilters}
          onReset={resetFilters}
          open={openFilter}
          onClose={() => setOpenFilter(false)}
        />
        {dataError ? (
          <Alert severity="warning" sx={{ m: 2 }}>{dataError?.message || 'Gagal memuat data pindah rack.'}</Alert>
        ) : dataLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>
        ) : (
          <Stack>
            <Box sx={{ width: '100%', overflowX: 'auto' }}>
              <Table sx={{ minWidth: 1000, '& .MuiTableCell-root': { whiteSpace: 'nowrap', verticalAlign: 'top' } }}>
                <TableHead>
                  <TableRow>
                    <TableCell align="center">Aksi</TableCell>
                    <TableCell>Kode</TableCell>
                    <TableCell>Tanggal</TableCell>
                    <TableCell>Gudang</TableCell>
                    <TableCell align="right">Item</TableCell>
                    <TableCell align="right">Total Qty</TableCell>
                    <TableCell>Satuan</TableCell>
                    <TableCell>Dibuat oleh</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>Belum ada dokumen pindah rack</TableCell>
                    </TableRow>
                  )}
                  {rows.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell align="center"><Button component={Link} href={`/warehouse/pindah-rack/${row.id}`} size="small">Detail</Button></TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.kode}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'normal', display: 'block', maxWidth: 320 }}>
                          {row.mode === 'RACK' ? 'Pindah isi rack · ' : ''}{row.alasan || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>{row.trx_date ? moment(row.trx_date).format('DD-MM-YYYY') : '-'}</TableCell>
                      <TableCell>{row.gudang?.kode ? `${row.gudang.kode} - ${row.gudang.nama}` : '-'}</TableCell>
                      <TableCell align="right">{row.total_item}</TableCell>
                      <TableCell align="right">{formatQty(row.total_qty)}</TableCell>
                      <TableCell>{row.satuan || '-'}</TableCell>
                      <TableCell>{row.posted_by_name || '-'}</TableCell>
                      <TableCell><Chip size="small" label={row.status} color={statusColor[row.status] || 'default'} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            <Paginate
              page={data?.meta?.page || filters.page}
              total={data?.meta?.total || 0}
              lastPage={data?.meta?.last_page || 1}
              perPage={data?.meta?.limit || filters.limit}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </Stack>
        )}
      </MainCard>
    </Fragment>
  );
}
