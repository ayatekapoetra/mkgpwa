'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Button, CircularProgress, Collapse, IconButton, Stack, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, Typography } from '@mui/material';
import { ArrowDown2, ArrowUp2, Filter, Refresh } from 'iconsax-react';

import { getAssetErrorMessage, useAssetContract, useAssetContracts } from 'api/asset-purchases';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import useFilterStorage from 'hooks/useFilterStorage';
import ContractFilter, { EMPTY_FILTERS } from './contract-filter';
import InstallmentList, { canPayContract, isPayableInstallment } from './installment-list';
import { date, money } from './presentation';
import { StateContent, StatusChip } from './shared';

const TITLE = 'Kontrak Pembiayaan';
const INITIAL_FILTERS = { ...EMPTY_FILTERS, page: 1, per_page: 25 };
const COLUMN_COUNT = 10;
const OWNERSHIP_LABELS = { COMPANY_OWNED: 'Milik', SGU: 'SGU' };

/** Isi baris nested: jadwal angsuran yang berlaku, dimuat saat baris dibuka. */
function ContractInstallments({ contractId }) {
  const { row, permissions, loading, error, mutate } = useAssetContract(contractId);
  if (loading) return <Box sx={{ py: 3, textAlign: 'center' }}><CircularProgress size={22} /></Box>;
  if (error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>{getAssetErrorMessage(error, 'Angsuran gagal dimuat')}</Alert>;

  // Jadwal lama yang sudah diganti restrukturisasi hanya ditampilkan di halaman detail.
  const installments = (row?.installments || []).filter((item) => item.status !== 'RESTRUCTURED');
  if (!installments.length) return <Typography variant="body2" color="text.secondary">Jadwal belum tersedia. Jadwal dibentuk saat kontrak diaktifkan.</Typography>;

  const paid = installments.filter((item) => item.status === 'PAID').length;
  const next = installments.find(isPayableInstallment);
  return (
    <>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1, whiteSpace: 'nowrap' }}>
        <strong>{paid} dari {installments.length}</strong> angsuran lunas
        {next ? <> · Berikutnya angsuran ke-{next.installment_number}, jatuh tempo <strong>{date(next.due_date)}</strong></> : null}
      </Typography>
      <Box sx={{ maxHeight: 420, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
        <InstallmentList contract={row} rows={installments} stickyHeader canPay={canPayContract(row, permissions)} />
      </Box>
    </>
  );
}

function ContractTable({ rows }) {
  const [expanded, setExpanded] = useState(() => new Set());
  const toggle = (id) => setExpanded((current) => {
    const nextSet = new Set(current);
    if (!nextSet.delete(id)) nextSet.add(id);
    return nextSet;
  });

  return (
    <Box sx={{ width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', containerType: 'inline-size' }}>
      <Table sx={{ minWidth: 1200, '& th, & td': { whiteSpace: 'nowrap' } }} data-testid="contract-table">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 48 }} />
            <TableCell>Nomor kontrak</TableCell>
            <TableCell>Tanggal kontrak</TableCell>
            <TableCell>Perusahaan leasing</TableCell>
            <TableCell>Kepemilikan</TableCell>
            <TableCell>Pembayar</TableCell>
            <TableCell>Jatuh tempo</TableCell>
            <TableCell align="right">Outstanding pokok</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const open = expanded.has(row.id);
            return (
              <Fragment key={row.id}>
                <TableRow hover>
                  <TableCell sx={{ pr: 0 }}>
                    <IconButton size="small" onClick={() => toggle(row.id)} aria-expanded={open} aria-label={`${open ? 'Tutup' : 'Lihat'} angsuran kontrak ${row.contract_number}`}>
                      {open ? <ArrowUp2 size={16} /> : <ArrowDown2 size={16} />}
                    </IconButton>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>{row.contract_number || '-'}</TableCell>
                  <TableCell>{date(row.contract_date)}</TableCell>
                  <TableCell>{row.provider_name || '-'}</TableCell>
                  <TableCell>{OWNERSHIP_LABELS[row.ownership_scheme] || '-'}</TableCell>
                  <TableCell>{row.paying_business_initial || row.paying_business_name || '-'}</TableCell>
                  <TableCell>{date(row.maturity_date)}</TableCell>
                  <TableCell align="right">{money(row.outstanding_principal ?? row.principal_amount, row.currency_code)}</TableCell>
                  <TableCell><StatusChip status={row.status} /></TableCell>
                  <TableCell align="right"><Button component={Link} href={`/asset-financing-contracts/${row.id}`} size="small">Detail</Button></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={COLUMN_COUNT} style={{ padding: 0 }} sx={{ borderBottom: open ? undefined : 'unset' }}>
                    {/* Selebar area yang terlihat & tidak ikut bergeser, agar tombol Bayar langsung terjangkau. */}
                    <Box sx={{ position: 'sticky', left: 0, width: '100cqw' }}>
                      <Collapse in={open} timeout="auto" unmountOnExit>
                        <Box sx={{ py: 2, pr: 2, pl: { xs: 2, md: 8 } }}><ContractInstallments contractId={row.id} /></Box>
                      </Collapse>
                    </Box>
                  </TableCell>
                </TableRow>
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
}

/** Daftar Kontrak Pembiayaan — filter drawer pola Pembelian Aset, angsuran di baris nested. */
export default function AssetContractList() {
  const [filters, setFilters, resetFilters] = useFilterStorage('mkg_filter_asset_contracts', INITIAL_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const { rows, pagination, loading, error, mutate } = useAssetContracts(filters);
  const activeFilters = Object.keys(EMPTY_FILTERS).filter((key) => filters[key]).length;

  const handleApply = (draft) => {
    setFilters((current) => ({ ...current, ...draft, page: 1 }));
    setFilterOpen(false);
  };
  const handleReset = () => {
    resetFilters();
    setFilterOpen(false);
  };

  return <>
    <Breadcrumbs custom heading={TITLE} links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Accounting/Finance' }, { title: TITLE }]} />
    <MainCard
      content={false}
      title={<Typography variant="h5">{TITLE}</Typography>}
      secondary={
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton color="secondary" onClick={() => mutate()} sx={{ border: '1px solid', borderColor: 'divider' }} aria-label="Muat ulang"><Refresh size={20} /></IconButton>
          <Button variant={activeFilters ? 'contained' : 'outlined'} startIcon={<Filter />} onClick={() => setFilterOpen(true)} data-testid="contract-filter-button">
            Filter{activeFilters ? ` (${activeFilters})` : ''}
          </Button>
        </Stack>
      }
    >
      <StateContent loading={loading} error={error} empty={!rows.length} onRetry={mutate} emptyText="Belum ada kontrak pembiayaan pada filter ini.">
        <ContractTable rows={rows} />
        <TablePagination
          component="div"
          count={pagination.total}
          page={Math.max(0, pagination.page - 1)}
          rowsPerPage={pagination.perPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="Baris per halaman"
          onPageChange={(_, page) => setFilters((current) => ({ ...current, page: page + 1 }))}
          onRowsPerPageChange={(event) => setFilters((current) => ({ ...current, per_page: Number(event.target.value), page: 1 }))}
        />
      </StateContent>
    </MainCard>
    <ContractFilter open={filterOpen} params={filters} onClose={() => setFilterOpen(false)} onApply={handleApply} onReset={handleReset} />
  </>;
}
