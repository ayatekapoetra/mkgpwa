'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import LinearProgress from '@mui/material/LinearProgress';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Badge from '@mui/material/Badge';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import useFilterStorage from 'hooks/useFilterStorage';
import { useGetBarangRack, useBarangRackSummary } from 'api/barang-rack';
import { Filter, SearchNormal1 } from 'iconsax-react';

import ListTableBarangRack from './listtable';
import FilterBarangRack from './filter';
import BarangRackSummary from './summary';

const defaultParams = {
  page: 1,
  perPages: 25,
  keyword: '',
  kode: '',
  nama: '',
  gudang_id: '',
  isi: '',
  so_status: '',
  duplikat: ''
};

const FILTER_KEYS = ['kode', 'nama', 'gudang_id', 'isi', 'so_status', 'duplikat'];

const BarangRackScreen = () => {
  const [openFilter, setOpenFilter] = useState(false);
  const [params, setParams, resetParams] = useFilterStorage('mkg_filter_master_barang_rack', defaultParams);
  const [keyword, setKeyword] = useState(params.keyword || '');

  const { barangRack, barangRackLoading, barangRackValidating, barangRackError, page, perPage, total, lastPage } = useGetBarangRack(params);
  const { summary, summaryLoading } = useBarangRackSummary({ gudang_id: params.gudang_id });

  // Debounce pencarian cepat kode/nama.
  useEffect(() => {
    if (keyword === (params.keyword || '')) return undefined;
    const t = setTimeout(() => setParams((prev) => ({ ...prev, keyword, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [keyword, params.keyword, setParams]);

  const activeFilter = FILTER_KEYS.filter((k) => params[k]).length;

  const onResetHandle = () => {
    setKeyword('');
    resetParams();
  };

  return (
    <MainCard
      title={
        <Button variant="contained" component={Link} href={`/barang-rack/create`}>
          Add Rack Barang
        </Button>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          <OutlinedInput
            size="small"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Cari kode / nama rack..."
            startAdornment={
              <InputAdornment position="start">
                <SearchNormal1 size={16} />
              </InputAdornment>
            }
            sx={{ width: { xs: 160, sm: 240 } }}
          />
          <List component="nav" sx={{ p: 0, '& .MuiListItemIcon-root': { minWidth: 32 } }}>
            <ListItemButton onClick={() => setOpenFilter(true)}>
              <ListItemIcon>
                <Badge color="primary" badgeContent={activeFilter} invisible={!activeFilter}>
                  <Filter />
                </Badge>
              </ListItemIcon>
            </ListItemButton>
          </List>
        </Stack>
      }
      content={false}
    >
      <BarangRackSummary summary={summary} loading={summaryLoading} params={params} setParams={setParams} />

      <Stack spacing={2} sx={{ pt: 2 }}>
        {barangRackError ? (
          <Typography variant="body2" color="error" sx={{ px: 2 }}>
            Error fetching data: {barangRackError?.diagnostic?.message || JSON.stringify(barangRackError)}
          </Typography>
        ) : null}

        {barangRackLoading || barangRackValidating ? <LinearProgress sx={{ height: 3 }} /> : null}

        {!barangRackError && (
          <>
            <ListTableBarangRack data={{ data: barangRack }} />

            <Stack sx={{ p: 2 }}>
              <Paginate
                page={page || params.page}
                total={total || 0}
                lastPage={lastPage || 1}
                perPage={perPage || params.perPages}
                onPageChange={(newPage) => setParams((prev) => ({ ...prev, page: newPage }))}
              />
            </Stack>
          </>
        )}
      </Stack>

      <FilterBarangRack
        data={params}
        setData={setParams}
        onReset={onResetHandle}
        open={openFilter}
        count={total || 0}
        onClose={() => setOpenFilter(false)}
      />
    </MainCard>
  );
};

export default BarangRackScreen;
