'use client';

import { useState } from 'react';
import { mutate as globalMutate } from 'swr';
import Link from 'next/link';

import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import LinearProgress from '@mui/material/LinearProgress';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import useFilterStorage from 'hooks/useFilterStorage';
import { Filter } from 'iconsax-react';

import { openNotification } from 'api/notification';
import { AKUN_TYPES, errorMessage, syncAllAkunKeu, useAkunKasBankAccess, useGetAkunKasBank } from 'api/akun-kas-bank';
import ListTableAkunKasBank from './listtable';
import FilterAkunKasBank from './filter';

const defaultParams = {
  page: 1,
  perPages: 25,
  name: '',
  rekening: '',
  bisnis_id: '',
  mapping: '',
  aktif: 'Y'
};

export default function AkunKasBankScreen({ type = 'bank' }) {
  const cfg = AKUN_TYPES[type];
  const [openFilter, setOpenFilter] = useState(false);
  const [params, setParams, resetParams] = useFilterStorage(cfg.filterKey, defaultParams);
  const { akun, akunVerified, akunLoading, akunError, akunValidating } = useGetAkunKasBank(type, params);
  const { access } = useAkunKasBankAccess(type);

  const [syncing, setSyncing] = useState(false);

  const toggleFilterHandle = () => setOpenFilter(!openFilter);

  const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

  // Sinkron Akun KEU semua bank/kas (sesuai filter unit bisnis) ke mapping mkgkeu — peran akuntansi.
  const syncAllHandle = async () => {
    setSyncing(true);
    try {
      const resp = await syncAllAkunKeu(type, params.bisnis_id);
      const { synced = 0, failed = 0, results = [] } = resp?.rows || {};
      await globalMutate((key) => typeof key === 'string' && key.startsWith(cfg.key));
      if (failed) {
        const first = results.find((r) => r.status === 'FAILED');
        notify('warning', `${synced} tersinkron, ${failed} gagal. ${first ? `${first.name}: ${first.message}` : ''}`);
      } else {
        notify('success', synced ? `${synced} ${cfg.title.toLowerCase()} tersinkron ke KEU.` : 'Tidak ada yang perlu disinkronkan.');
      }
    } catch (err) {
      notify('error', errorMessage(err, 'Sinkron Akun KEU gagal'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          {access?.can_insert ? (
            <Button variant="contained" component={Link} href={`${cfg.path}/create`}>
              Add {cfg.title}
            </Button>
          ) : (
            <Typography variant="h5">{cfg.title}</Typography>
          )}
          {access?.can_edit_keu ? (
            <Button variant="outlined" onClick={syncAllHandle} disabled={syncing}>
              {syncing ? 'Menyinkronkan...' : 'Sinkronkan Akun KEU'}
            </Button>
          ) : null}
        </Stack>
      }
      secondary={
        <List component="nav" sx={{ p: 0, '& .MuiListItemIcon-root': { minWidth: 32 } }}>
          <ListItemButton onClick={toggleFilterHandle}>
            <ListItemIcon>
              <Filter />
            </ListItemIcon>
          </ListItemButton>
        </List>
      }
      content={false}
    >
      <Stack spacing={2}>
        {akunError ? (
          <Typography variant="body2" color="error" sx={{ px: 2, pt: 2 }}>
            {errorMessage(akunError, 'Gagal memuat data')}
          </Typography>
        ) : null}

        {akunLoading || akunValidating ? <LinearProgress sx={{ height: 3 }} /> : null}

        {!akunError && !akunVerified ? (
          <Alert severity="info" sx={{ mx: 2, mt: 2 }}>
            Tabel akun KEU tidak tersedia di server ini, sehingga kode akun KEU belum bisa diverifikasi.
          </Alert>
        ) : null}

        {!akunError && (
          <>
            <ListTableAkunKasBank type={type} data={akun?.rows || []} />

            <Stack sx={{ p: 2 }}>
              <Paginate
                page={akun?.page || params.page}
                total={akun?.total || 0}
                lastPage={akun?.lastPage || 1}
                perPage={akun?.perPage || params.perPages}
                onPageChange={(newPage) => setParams((prev) => ({ ...prev, page: newPage }))}
              />
            </Stack>
          </>
        )}
      </Stack>

      <FilterAkunKasBank
        type={type}
        data={params}
        setData={setParams}
        onReset={resetParams}
        open={openFilter}
        count={akun?.total || 0}
        onClose={toggleFilterHandle}
      />
    </MainCard>
  );
}
