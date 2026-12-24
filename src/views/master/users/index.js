'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import { Add, Edit, Filter } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import useFilterStorage from 'hooks/useFilterStorage';
import { JENKEL_OPTIONS, USERS_FILTER_KEY, USERS_PATH, errorMessage, useUserAccess, useUserList, useUserMeta } from 'api/master-users';
import FilterUsers from './filter';

const defaultParams = { page: 1, perPages: 25, search: '', usertype: '', bisnis_id: '', aktif: '' };
const jenkelLabel = (v) => JENKEL_OPTIONS.find((o) => o.value === v)?.label || '';

/** Master › Users: daftar user + tambah user; ubah data & reset password di halaman detail. */
export default function MasterUsersScreen() {
  const [params, setParams, resetParams] = useFilterStorage(USERS_FILTER_KEY, defaultParams);
  const [openFilter, setOpenFilter] = useState(false);
  const { users, page, lastPage, total, perPage, usersLoading, usersValidating, usersError } = useUserList(params);
  const { meta } = useUserMeta();
  const { access } = useUserAccess();

  const toggleFilterHandle = () => setOpenFilter(!openFilter);
  const activeFilters = ['search', 'usertype', 'bisnis_id', 'aktif'].filter((k) => params[k]).length;

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h5">Users</Typography>
          <Chip size="small" variant="light" color="secondary" label={`${total} user`} />
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          {access?.can_create ? (
            <Button component={Link} href={`${USERS_PATH}/create`} variant="contained" startIcon={<Add />}>
              Tambah User
            </Button>
          ) : null}
          <List component="nav" sx={{ p: 0, '& .MuiListItemIcon-root': { minWidth: 32 } }}>
            <ListItemButton onClick={toggleFilterHandle}>
              <ListItemIcon>
                <Filter variant={activeFilters ? 'Bold' : 'Linear'} />
              </ListItemIcon>
            </ListItemButton>
          </List>
        </Stack>
      }
      content={false}
    >
      <Stack spacing={1.5} sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Data akun, profil, dan unit bisnis user aplikasi. Tambah user baru, ubah data, dan reset password dari menu ini.
        </Typography>
        {usersError ? <Alert severity="error">{errorMessage(usersError, 'Gagal memuat data user')}</Alert> : null}
      </Stack>

      {usersLoading || usersValidating ? <LinearProgress sx={{ height: 2 }} /> : null}

      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: 900 }}>
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, whiteSpace: 'nowrap' } }}>
              <TableCell>Username</TableCell>
              <TableCell>Nama lengkap</TableCell>
              <TableCell>Email</TableCell>
              <TableCell sx={{ width: 150 }}>Usertype</TableCell>
              <TableCell>Unit bisnis</TableCell>
              <TableCell sx={{ width: 90 }}>Status</TableCell>
              <TableCell align="right" sx={{ width: 70 }}>
                Aksi
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!usersLoading && users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} sx={{ textAlign: 'center', py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    Tidak ada user yang sesuai filter.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              users.map((row) => (
                <TableRow key={row.id} hover sx={{ opacity: row.aktif === 'N' ? 0.6 : 1 }}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {row.username}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      #{row.id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{row.nama_lengkap || '–'}</Typography>
                    {row.handphone || row.jenkel ? (
                      <Typography variant="caption" color="text.secondary">
                        {[row.handphone, jenkelLabel(row.jenkel)].filter(Boolean).join(' · ')}
                      </Typography>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                      {row.email || '–'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" variant="light" color={['developer', 'administrator'].includes(String(row.usertype).toLowerCase()) ? 'primary' : 'secondary'} label={row.usertype || '–'} />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                      {row.bisnis_units.length ? (
                        row.bisnis_units.map((b) => (
                          <Tooltip key={b.id} title={b.name}>
                            <Chip size="small" variant="outlined" label={b.initial || b.kode || b.id} />
                          </Tooltip>
                        ))
                      ) : (
                        <Typography variant="caption" color="warning.main">
                          Belum ada unit
                        </Typography>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" variant="light" color={row.aktif === 'N' ? 'error' : 'success'} label={row.aktif === 'N' ? 'Nonaktif' : 'Aktif'} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Detail & ubah user">
                      <IconButton size="small" component={Link} href={`${USERS_PATH}/${row.id}`}>
                        <Edit size={18} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Box>

      <Stack sx={{ p: 2 }}>
        <Paginate page={page} total={total} lastPage={lastPage} perPage={perPage} onPageChange={(newPage) => setParams((prev) => ({ ...prev, page: newPage }))} />
      </Stack>

      <FilterUsers
        data={params}
        setData={setParams}
        onReset={resetParams}
        open={openFilter}
        count={total}
        usertypes={meta.usertypes}
        onClose={toggleFilterHandle}
      />
    </MainCard>
  );
}
