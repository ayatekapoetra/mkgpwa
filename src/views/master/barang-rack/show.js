'use client';

import { Fragment, useMemo, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSWRConfig } from 'swr';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  InputAdornment,
  OutlinedInput,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { BoxTick, Calendar, Clock, SearchNormal1, Timer1, Trash, Warning2 } from 'iconsax-react';

import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import BtnBack from 'components/BtnBack';

import { openNotification } from 'api/notification';
import { destroyBarangRack, endpoints, getBarangRackError, updateBarangRack, useShowBarangRack } from 'api/barang-rack';

import RackForm from './rack-form';
import { SO_STATUS, daysToDue, formatDate, formatNumber, fromNow } from './utils';

const breadcrumbLinks = [{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Rack Barang', to: '/barang-rack' }, { title: 'Show' }];

function StatTile({ icon, label, value, caption, color = 'primary' }) {
  const theme = useTheme();
  const main = theme.palette[color]?.main || theme.palette.primary.main;
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%' }}>
      <Box sx={{ width: 36, height: 36, borderRadius: 1.5, display: 'grid', placeItems: 'center', color: main, bgcolor: alpha(main, 0.12), flexShrink: 0 }}>
        {icon}
      </Box>
      <Stack sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="subtitle1" fontWeight={700} noWrap>
          {value}
        </Typography>
        {caption ? (
          <Typography variant="caption" color="text.secondary" noWrap>
            {caption}
          </Typography>
        ) : null}
      </Stack>
    </Stack>
  );
}

function SoTimeline({ rack }) {
  const theme = useTheme();
  const meta = SO_STATUS[rack.so_status] || SO_STATUS.not_required;
  const cycle = Number(rack.cycle_time_days || 0);
  const due = daysToDue(rack.next_due_at);
  const elapsed = cycle && due !== null ? Math.min(cycle, Math.max(0, cycle - due)) : 0;
  const pct = cycle ? Math.min(100, (elapsed / cycle) * 100) : 0;
  const barColor = rack.so_status === 'locked' ? theme.palette.error.main : pct > 75 ? theme.palette.warning.main : theme.palette.success.main;

  return (
    <Stack spacing={1.25} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" spacing={1} alignItems="center">
          <Timer1 size={18} variant="Bulk" />
          <Typography variant="subtitle2">Siklus Stockopname</Typography>
        </Stack>
        <Chip size="small" color={meta.color} variant={rack.so_status === 'not_required' ? 'outlined' : 'light'} label={meta.label} />
      </Stack>
      {cycle ? (
        <>
          <Box sx={{ height: 8, borderRadius: 999, bgcolor: alpha(barColor, 0.15), overflow: 'hidden' }}>
            <Box sx={{ width: `${rack.so_status === 'locked' ? 100 : pct}%`, height: '100%', borderRadius: 999, bgcolor: barColor }} />
          </Box>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption" color="text.secondary">
              SO terakhir: {formatDate(rack.last_opname_at)}
            </Typography>
            <Typography variant="caption" color={rack.so_status === 'locked' ? 'error.main' : 'text.secondary'} fontWeight={600}>
              {rack.next_due_at
                ? due >= 0
                  ? `Jatuh tempo ${formatDate(rack.next_due_at)} (${due} hari lagi)`
                  : `Lewat ${Math.abs(due)} hari`
                : 'Belum pernah SO'}
            </Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Cycle time {cycle} hari · dikelola dari menu Rack Cycle Time
          </Typography>
        </>
      ) : (
        <Typography variant="caption" color="text.secondary">
          Rack ini belum memiliki cycle time stockopname. Atur dari menu Warehouse › Rack Cycle Time bila diperlukan.
        </Typography>
      )}
    </Stack>
  );
}

function ItemsTable({ items = [], total = 0 }) {
  const [q, setQ] = useState('');
  const theme = useTheme();
  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return items;
    return items.filter((it) => [it.kode, it.nama, it.numpart].some((v) => String(v || '').toLowerCase().includes(k)));
  }, [items, q]);
  const maxQty = Math.max(1, ...items.map((it) => it.qty));

  return (
    <MainCard
      title={
        <Stack>
          <Typography variant="subtitle1">Isi Rack</Typography>
          <Typography variant="caption" color="text.secondary">
            {formatNumber(total)} jenis barang dengan stok &gt; 0{items.length < total ? ` · menampilkan ${items.length} qty terbesar` : ''}
          </Typography>
        </Stack>
      }
      secondary={
        <OutlinedInput
          size="small"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari barang..."
          startAdornment={
            <InputAdornment position="start">
              <SearchNormal1 size={16} />
            </InputAdornment>
          }
          sx={{ width: { xs: 150, sm: 220 } }}
        />
      }
      content={false}
      sx={{ mt: 3 }}
    >
      <TableContainer sx={{ maxHeight: 440 }}>
        <Table stickyHeader size="small" sx={{ minWidth: 640 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 48 }}>#</TableCell>
              <TableCell>Barang</TableCell>
              <TableCell>Part Number</TableCell>
              <TableCell align="right" sx={{ width: 200 }}>
                Qty
              </TableCell>
              <TableCell sx={{ width: 140 }}>Update</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                  {items.length === 0 ? 'Rack ini kosong' : 'Barang tidak ditemukan'}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((it, idx) => (
                <TableRow key={`${it.barang_id}-${idx}`} hover>
                  <TableCell sx={{ color: 'text.secondary' }}>{idx + 1}</TableCell>
                  <TableCell>
                    <Stack sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 320 }}>
                        {it.nama}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        {it.kode}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{it.numpart || '-'}</TableCell>
                  <TableCell align="right">
                    <Stack spacing={0.5} alignItems="flex-end">
                      <Typography variant="body2" fontWeight={700}>
                        {formatNumber(it.qty, 2)}{' '}
                        <Typography component="span" variant="caption" color="text.secondary">
                          {it.satuan}
                        </Typography>
                      </Typography>
                      <Box sx={{ width: 120, height: 4, borderRadius: 999, bgcolor: alpha(theme.palette.info.main, 0.12) }}>
                        <Box sx={{ width: `${(it.qty / maxQty) * 100}%`, height: '100%', borderRadius: 999, bgcolor: 'info.main', ml: 'auto' }} />
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {fromNow(it.updated_at)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </MainCard>
  );
}

export default function ShowBarangRackScreen() {
  const route = useRouter();
  const { id } = useParams();
  const { mutate } = useSWRConfig();
  const { barangRack: rack, barangRackLoading, barangRackError, barangRackMutate } = useShowBarangRack(id);
  const [openDelete, setOpenDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const initialValues = useMemo(
    () => ({ gudang_id: rack?.gudang_id ? String(rack.gudang_id) : '', kode: rack?.kode || '', nama: rack?.nama || '' }),
    [rack]
  );

  const hasStock = Number(rack?.item_count || 0) > 0;
  const inOpname = Number(rack?.open_opname || 0) > 0;
  const deleteBlocked = hasStock || inOpname;

  const refreshLists = () => mutate((key) => typeof key === 'string' && key.startsWith(endpoints.key + '/'));

  const onSubmit = async (payload) => {
    await updateBarangRack(id, payload);
    refreshLists();
    barangRackMutate();
    openNotification({ open: true, title: 'success', message: 'Rack Barang berhasil diupdate...', alert: { color: 'success' } });
    route.push('/barang-rack');
  };

  const onDeleteHandle = async () => {
    setDeleting(true);
    try {
      await destroyBarangRack(id);
      refreshLists();
      openNotification({ open: true, title: 'success', message: `Rack ${rack?.kode} berhasil dihapus...`, alert: { color: 'success' } });
      setOpenDelete(false);
      route.push('/barang-rack');
    } catch (err) {
      openNotification({ open: true, title: 'error', message: getBarangRackError(err, 'Gagal menghapus data'), alert: { color: 'error' } });
    } finally {
      setDeleting(false);
    }
  };

  if (barangRackLoading) {
    return (
      <MainCard content>
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={52} />
              <Skeleton variant="rounded" height={52} />
              <Skeleton variant="rounded" width={240} height={40} />
            </Stack>
          </Grid>
          <Grid item xs={12} md={5}>
            <Skeleton variant="rounded" height={190} />
          </Grid>
        </Grid>
      </MainCard>
    );
  }

  if (barangRackError || !rack) {
    return (
      <MainCard title={<BtnBack href={'/barang-rack'} />}>
        <Alert severity="error">{getBarangRackError(barangRackError, 'Rack tidak ditemukan')}</Alert>
      </MainCard>
    );
  }

  const aside = (
    <>
      <Grid container spacing={1.5}>
        <Grid item xs={6}>
          <StatTile
            icon={<BoxTick size={20} variant="Bulk" />}
            color={hasStock ? 'success' : 'secondary'}
            label="Jenis barang"
            value={formatNumber(rack.item_count)}
            caption={hasStock ? `stok update ${fromNow(rack.stock_updated_at)}` : 'rack kosong'}
          />
        </Grid>
        <Grid item xs={6}>
          <StatTile
            icon={<Calendar size={20} variant="Bulk" />}
            color="info"
            label="Dibuat"
            value={formatDate(rack.created_at)}
            caption={rack.updated_at ? `diubah ${fromNow(rack.updated_at)}` : null}
          />
        </Grid>
      </Grid>
      <SoTimeline rack={rack} />
      {rack.is_duplicate ? (
        <Alert severity="warning" icon={<Warning2 size={20} />}>
          Kode <b>{rack.kode}</b> dipakai lebih dari satu rack aktif di gudang ini. Ubah kode agar unik.
        </Alert>
      ) : null}
    </>
  );

  return (
    <Fragment>
      <Breadcrumbs custom heading={'Edit Rack Barang'} links={breadcrumbLinks} />
      <MainCard title={<BtnBack href={'/barang-rack'} />} secondary={null} content={true}>
        <RackForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          submitLabel="Update"
          onDelete={() => setOpenDelete(true)}
          gudangLocked={hasStock}
          aside={aside}
        />
      </MainCard>

      <ItemsTable items={rack.items || []} total={rack.item_count || 0} />

      <Dialog open={openDelete} onClose={() => !deleting && setOpenDelete(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          {deleteBlocked ? (
            <Alert severity="error" icon={<Warning2 size={20} />}>
              Rack <b>{rack.kode}</b> tidak dapat dihapus:
              <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2 }}>
                {hasStock ? <li>masih berisi {formatNumber(rack.item_count)} jenis barang</li> : null}
                {inOpname ? <li>sedang dipakai di {rack.open_opname} dokumen stockopname yang belum close</li> : null}
              </Box>
            </Alert>
          ) : (
            <Stack spacing={1}>
              <Typography>
                Apakah Anda yakin ingin menghapus Rack &quot;{rack.kode} · {rack.nama}&quot;?
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'text.secondary' }}>
                <Clock size={16} />
                <Typography variant="body2" color="textSecondary">
                  Rack akan dinonaktifkan (soft delete) dan tidak tampil lagi di daftar master. Riwayat transaksi tetap tersimpan.
                </Typography>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDelete(false)} color="secondary" disabled={deleting}>
            {deleteBlocked ? 'Tutup' : 'Batal'}
          </Button>
          {!deleteBlocked ? (
            <Button
              onClick={onDeleteHandle}
              color="error"
              variant="contained"
              disabled={deleting}
              startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : <Trash />}
            >
              Hapus
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </Fragment>
  );
}
