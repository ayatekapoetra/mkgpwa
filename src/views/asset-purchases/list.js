'use client';

import { useState } from 'react';
import useFilterStorage from 'hooks/useFilterStorage';
import Link from 'next/link';
import { Button, IconButton, Stack, Typography } from '@mui/material';
import { Add, Filter, Refresh } from 'iconsax-react';

import { useAssetPurchases } from 'api/asset-purchases';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import AssetPurchaseFilter, { EMPTY_FILTERS } from './filter';
import { date, humanize, money, rowValue, assetGroupLabel, assetGroupOf } from './presentation';
import { ResponsiveResourceRows, StateContent, StatusChip } from './shared';

const columns = [
  { label: 'Nomor pengajuan', render: (row) => <><Typography fontWeight={700}>{rowValue(row, 'document_number', 'number', 'code')}</Typography><Typography variant="caption" color="text.secondary">{date(row.document_date || row.created_at)}</Typography></> },
  { label: 'Aset', render: (row) => <><Typography variant="body2">{humanize(row.asset_type)}</Typography><Typography variant="caption" color="text.secondary">{assetGroupLabel(assetGroupOf(row.category_code)) || row.category_code || '-'}</Typography></> },
  { label: 'Pembiayaan', render: (row) => humanize(row.financing_type) },
  { label: 'Nilai', render: (row) => money(row.approved_amount || row.estimated_amount, row.currency_code || 'IDR') },
  { label: 'Status', render: (row) => <StatusChip status={row.status} /> }
];

const INITIAL_FILTERS = { ...EMPTY_FILTERS, page: 1, per_page: 25 };

/** Daftar Pembelian Aset — layout & filter drawer mengikuti Orders Payments. */
export default function AssetPurchaseList() {
  const [filters, setFilters, resetFilters] = useFilterStorage('mkg_filter_asset_purchases', INITIAL_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const result = useAssetPurchases(filters);
  const canCreate = result.permissions.can_insert;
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
    <Breadcrumbs custom heading="Pembelian Aset" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Accounting/Finance' }, { title: 'Pembelian Aset' }]} />
    <MainCard
      content={false}
      title={<Typography variant="h5">Pembelian Aset</Typography>}
      secondary={
        <Stack direction="row" spacing={1.5} alignItems="center">
          {canCreate && <Button component={Link} href="/asset-purchases/create" variant="contained" startIcon={<Add />}>Pengajuan baru</Button>}
          <IconButton color="secondary" onClick={() => result.mutate()} sx={{ border: '1px solid', borderColor: 'divider' }} aria-label="Muat ulang"><Refresh size={20} /></IconButton>
          <Button variant={activeFilters ? 'contained' : 'outlined'} startIcon={<Filter />} onClick={() => setFilterOpen(true)} data-testid="asset-filter-button">
            {activeFilters ? ` (${activeFilters})` : ''}
          </Button>
        </Stack>
      }
    >
      <StateContent loading={result.loading} error={result.error} empty={!result.rows.length} onRetry={result.mutate} emptyText="Belum ada pengajuan pada filter ini.">
        <ResponsiveResourceRows rows={result.rows} columns={columns} href={(row) => `/asset-purchases/${row.id}`} pagination={result.pagination} setPage={(page) => setFilters({ ...filters, page })} />
      </StateContent>
    </MainCard>
    <AssetPurchaseFilter open={filterOpen} params={filters} onClose={() => setFilterOpen(false)} onApply={handleApply} onReset={handleReset} />
  </>;
}
