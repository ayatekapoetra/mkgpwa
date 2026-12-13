'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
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
import { Add, Edit, Filter, Link2 } from 'iconsax-react';

import MainCard from 'components/MainCard';
import Paginate from 'components/Paginate';
import useFilterStorage from 'hooks/useFilterStorage';
import { COA_FILTER_KEY, COA_MAPPING_STATUS, COA_PATH, errorMessage, useCoaAccess, useCoaList, useCoaMeta } from 'api/master-coa';
import MappingDialog from './MappingDialog';
import FilterCoa from './filter';

// aktif '' = hanya COA aktif (default backend), 'N' = nonaktif, 'ALL' = semua.
const defaultParams = { page: 1, perPages: 50, bisnis_id: '', search: '', coa_tipe: '', mapping: '', aktif: '' };

function SummaryCard({ label, value, color, active, onClick, note }) {
  return (
    <Card
      variant="outlined"
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        height: '100%',
        borderColor: active ? `${color}.main` : 'divider',
        bgcolor: active ? `${color}.lighter` : 'background.paper',
        transition: 'border-color 150ms ease',
        '&:hover': { borderColor: `${color}.main` }
      }}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h3" sx={{ mt: 0.5, color: value && color !== 'primary' ? `${color}.dark` : 'text.primary' }}>
          {value ?? '–'}
        </Typography>
        {note ? (
          <Typography variant="caption" color="text.secondary">
            {note}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function MasterCoaScreen() {
  const [params, setParams, resetParams] = useFilterStorage(COA_FILTER_KEY, defaultParams);
  const [openFilter, setOpenFilter] = useState(false);
  const [mapTarget, setMapTarget] = useState(null);
  const { coas, page, lastPage, total, perPage, summary, verified, coaLoading, coaValidating, coaError, coaMutate } = useCoaList(params);
  const { access } = useCoaAccess();
  const { meta } = useCoaMeta();

  const toggleFilterHandle = () => setOpenFilter(!openFilter);

  const update = (patch) => setParams((prev) => ({ ...prev, ...patch, page: 1 }));
  const canMap = Boolean(access?.can_edit_keu);

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          {access?.can_insert ? (
            <Button variant="contained" startIcon={<Add />} component={Link} href={`${COA_PATH}/create`}>
              Tambah COA
            </Button>
          ) : (
            <Typography variant="h5">Chart of Account</Typography>
          )}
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
      <Stack spacing={2} sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          COA yang dipakai transaksi mkgapp (pembayaran, Pengajuan Dana, dst.) beserta pemetaannya ke COA mkgkeu. Jurnal otomatis memakai akun mkgkeu hasil
          pemetaan ini.
        </Typography>

        <Grid container spacing={1.5}>
          {[
            { key: '', label: 'Total COA', value: summary?.total, color: 'primary' },
            { key: 'terpetakan', label: 'Terpetakan', value: summary?.terpetakan, color: 'success' },
            { key: 'kosong', label: 'Belum dipetakan', value: summary?.kosong, color: 'warning' },
            { key: 'bermasalah', label: 'Bermasalah', value: summary?.bermasalah, color: 'error', note: 'akun tidak ada, nonaktif, atau tipe beda' }
          ].map((card) => (
            <Grid item xs={6} md={3} key={card.label}>
              <SummaryCard {...card} active={params.mapping === card.key} onClick={() => update({ mapping: card.key })} />
            </Grid>
          ))}
        </Grid>
        {summary?.tidak_terhubung ? (
          <Typography variant="caption" color="text.secondary">
            {summary.tidak_terhubung} COA berada di unit bisnis yang belum memiliki COA mkgkeu (tidak ikut integrasi akunting).
          </Typography>
        ) : null}

        {!verified ? <Alert severity="info">Tabel COA mkgkeu tidak tersedia di server ini, sehingga pemetaan belum bisa diverifikasi.</Alert> : null}
        {coaError ? <Alert severity="error">{errorMessage(coaError, 'Gagal memuat COA')}</Alert> : null}
      </Stack>

      {coaLoading || coaValidating ? <LinearProgress sx={{ height: 2 }} /> : null}

      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: 960 }}>
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, whiteSpace: 'nowrap' } }}>
              <TableCell sx={{ width: 90 }}>Unit</TableCell>
              <TableCell sx={{ width: 110 }}>Kode</TableCell>
              <TableCell>Nama akun</TableCell>
              <TableCell sx={{ width: 130 }}>Tipe</TableCell>
              <TableCell sx={{ width: 300 }}>Akun mkgkeu</TableCell>
              <TableCell sx={{ width: 160 }}>Status</TableCell>
              <TableCell align="right" sx={{ width: 100 }}>
                Aksi
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!coaLoading && coas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} sx={{ textAlign: 'center', py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    Tidak ada COA yang sesuai filter.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              coas.map((row) => {
                const status = COA_MAPPING_STATUS[row.keu_mapping_status] || COA_MAPPING_STATUS.KOSONG;
                return (
                  <TableRow key={row.id} hover sx={{ opacity: row.aktif === 'N' ? 0.6 : 1 }}>
                    <TableCell>
                      <Typography variant="body2">{row.bisnis_initial || '-'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                        {row.kode}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.coa_name}
                      </Typography>
                      {row.grp_name || row.reff ? (
                        <Typography variant="caption" color="text.secondary">
                          {[row.grp_name, row.reff].filter(Boolean).join(' · ')}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.tipe_name || '-'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Saldo normal {row.dk === 'k' ? 'kredit' : 'debit'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.alias ? (
                        <>
                          <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                            {row.alias}
                          </Typography>
                          <Typography variant="caption" color={row.keu_coa_name ? 'text.secondary' : 'error.main'}>
                            {row.keu_coa_name || 'tidak ditemukan di mkgkeu'}
                          </Typography>
                        </>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          –
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip title={status.hint}>
                        <Chip size="small" variant="light" color={status.color} label={status.label} />
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        {canMap && row.integrated ? (
                          <Tooltip title="Petakan ke akun mkgkeu">
                            <IconButton color="primary" size="small" onClick={() => setMapTarget(row)}>
                              <Link2 size={18} />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        <Tooltip title="Ubah COA">
                          <IconButton size="small" component={Link} href={`${COA_PATH}/${row.id}`}>
                            <Edit size={18} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Box>

      <Stack sx={{ p: 2 }}>
        <Paginate page={page} total={total} lastPage={lastPage} perPage={perPage} onPageChange={(newPage) => setParams((prev) => ({ ...prev, page: newPage }))} />
      </Stack>

      <FilterCoa
        data={params}
        setData={setParams}
        onReset={resetParams}
        open={openFilter}
        count={total}
        tipes={meta.tipes}
        onClose={toggleFilterHandle}
      />

      <MappingDialog coa={mapTarget} open={Boolean(mapTarget)} onClose={() => setMapTarget(null)} onSaved={() => coaMutate()} />
    </MainCard>
  );
}
