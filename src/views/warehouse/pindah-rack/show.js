'use client';

import { Fragment, useState } from 'react';
import moment from 'moment';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import AlertNotification from 'components/@extended/AlertNotification';
import BtnBack from 'components/BtnBack';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import { errorMessage, useGetRackMoveAccess, useShowRackMove, voidRackMove } from 'api/rack-move';
import { formatQty, movementLabel } from './utils';

moment.locale('id');

const statusColor = { POSTED: 'success', VOID: 'error' };
const money = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 });

function Info({ label, children }) {
  return (
    <Stack spacing={0.25}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" component="div" fontWeight={600}>{children || '-'}</Typography>
    </Stack>
  );
}

export default function RackMoveShowScreen({ id }) {
  const { data, dataLoading, dataError, mutate } = useShowRackMove(id);
  const { permissions } = useGetRackMoveAccess();
  const [voidOpen, setVoidOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState('');

  const header = data?.header;
  const items = data?.items || [];
  const movements = data?.movements || [];
  const itemById = new Map(items.map((item) => [item.id, item]));

  const handleVoid = async () => {
    setVoiding(true);
    setVoidError('');
    try {
      const result = await voidRackMove(id, reason.trim());
      openNotification({ open: true, title: 'success', message: result.message, alert: { color: 'success' } });
      setVoidOpen(false);
      setReason('');
      await mutate();
    } catch (error) {
      setVoidError(errorMessage(error, 'Void pindah rack gagal'));
    } finally {
      setVoiding(false);
    }
  };

  if (dataLoading) return <Stack sx={{ py: 8 }} alignItems="center"><CircularProgress size={28} /></Stack>;
  if (dataError || !header) return <Alert severity="warning">{dataError?.message || 'Dokumen pindah rack tidak ditemukan.'}</Alert>;

  const totalNilai = items.reduce((sum, item) => sum + Number(item.nilai || 0), 0);

  return (
    <Fragment>
      <Breadcrumbs
        custom
        heading={`Pindah Rack ${header.kode}`}
        links={[
          { title: 'Home', to: APP_DEFAULT_PATH },
          { title: 'Barang Pindah Rack', to: '/warehouse/pindah-rack' },
          { title: header.kode }
        ]}
      />
      <MainCard
        title={<BtnBack href="/warehouse/pindah-rack" />}
        secondary={
          header.status === 'POSTED' && permissions?.can_void ? (
            <Button color="error" variant="outlined" onClick={() => setVoidOpen(true)}>Void</Button>
          ) : null
        }
        content
      >
        <AlertNotification />
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={6} md={2}><Info label="Kode">{header.kode}</Info></Grid>
          <Grid item xs={6} md={2}><Info label="Tanggal">{header.trx_date ? moment(header.trx_date).format('DD MMMM YYYY') : '-'}</Info></Grid>
          <Grid item xs={6} md={3}><Info label="Gudang">{header.gudang?.kode ? `${header.gudang.kode} - ${header.gudang.nama}` : '-'}</Info></Grid>
          <Grid item xs={6} md={2}><Info label="Mode">{header.mode === 'RACK' ? 'Pindah seluruh isi rack' : 'Per barang'}</Info></Grid>
          <Grid item xs={6} md={3}><Info label="Status"><Chip size="small" label={header.status} color={statusColor[header.status] || 'default'} /></Info></Grid>
          <Grid item xs={12} md={7}><Info label="Alasan">{header.alasan}</Info></Grid>
          <Grid item xs={6} md={3}><Info label="Diposting oleh">{header.posted_by_name ? `${header.posted_by_name} · ${moment(header.posted_at).format('DD-MM-YYYY HH:mm')}` : '-'}</Info></Grid>
          <Grid item xs={6} md={2}><Info label="Nilai barang (info)">Rp {money(totalNilai)}</Info></Grid>
        </Grid>
        {header.status === 'VOID' && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Di-void oleh {header.void_by_name || '-'} pada {header.void_at ? moment(header.void_at).format('DD-MM-YYYY HH:mm') : '-'} — {header.void_reason}
          </Alert>
        )}

        <Typography variant="h6" sx={{ mb: 1 }}>Barang dipindahkan</Typography>
        <Box sx={{ width: '100%', overflowX: 'auto', mb: 3 }}>
          <Table size="small" sx={{ minWidth: 900, '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Barang</TableCell>
                <TableCell>Rack asal → tujuan</TableCell>
                <TableCell align="right">Qty input</TableCell>
                <TableCell align="right">Qty satuan order</TableCell>
                <TableCell align="right">Harga beli (info)</TableCell>
                <TableCell>Keterangan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{item.barang_kode}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.barang_nama}{item.num_part ? ` · ${item.num_part}` : ''}</Typography>
                  </TableCell>
                  <TableCell>{item.rack_from_kode || item.rack_from} → {item.rack_to_kode || item.rack_to}</TableCell>
                  <TableCell align="right">{item.qty_input != null ? `${formatQty(item.qty_input)} ${item.uom_input || ''}` : '-'}</TableCell>
                  <TableCell align="right">{formatQty(item.qty_order)} {item.satuan_order || ''}</TableCell>
                  <TableCell align="right">{money(item.harga)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'normal', maxWidth: 260 }}>{item.narasi || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        <Typography variant="h6" sx={{ mb: 1 }}>Riwayat movement stok</Typography>
        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 900, '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
            <TableHead>
              <TableRow>
                <TableCell>Waktu</TableCell>
                <TableCell>Barang</TableCell>
                <TableCell>Rack</TableCell>
                <TableCell>Pergerakan</TableCell>
                <TableCell align="right">Sebelum</TableCell>
                <TableCell align="right">Perubahan</TableCell>
                <TableCell align="right">Sesudah</TableCell>
                <TableCell>Oleh</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {movements.length === 0 && (
                <TableRow><TableCell colSpan={8} align="center" sx={{ color: 'text.secondary' }}>Belum ada movement</TableCell></TableRow>
              )}
              {movements.map((m) => {
                const item = itemById.get(m.line_id) || {};
                return (
                  <TableRow key={m.id}>
                    <TableCell>{moment(m.created_at).format('DD-MM-YYYY HH:mm')}</TableCell>
                    <TableCell>{item.barang_kode || m.barang_id}</TableCell>
                    <TableCell>{m.rack_kode || m.rack_id}</TableCell>
                    <TableCell>
                      <Chip size="small" variant="outlined" color={m.qty_delta > 0 ? 'success' : 'warning'} label={movementLabel(m.source_type, m.direction)} />
                    </TableCell>
                    <TableCell align="right">{formatQty(m.qty_before)}</TableCell>
                    <TableCell align="right">{m.qty_delta > 0 ? '+' : ''}{formatQty(m.qty_delta)} {m.uom || ''}</TableCell>
                    <TableCell align="right">{formatQty(m.qty_after)}</TableCell>
                    <TableCell>{m.created_by_name || '-'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </MainCard>

      <Dialog open={voidOpen} onClose={() => !voiding && setVoidOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Void pindah rack {header.kode}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Barang akan dikembalikan dari rack tujuan ke rack asal dan tercatat sebagai movement void. Void ditolak bila stok di rack tujuan sudah tidak mencukupi atau rack sedang stok opname.
          </Typography>
          <TextField autoFocus fullWidth multiline minRows={2} label="Alasan void" value={reason} inputProps={{ maxLength: 255 }} onChange={(event) => setReason(event.target.value)}
            helperText="Minimal 5 karakter" />
          {voidError && <Alert severity="error" sx={{ mt: 2 }}>{voidError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button color="secondary" onClick={() => setVoidOpen(false)} disabled={voiding}>Batal</Button>
          <Button color="error" variant="contained" onClick={handleVoid} disabled={voiding || reason.trim().length < 5}>
            {voiding ? <CircularProgress size={18} color="inherit" /> : 'Void'}
          </Button>
        </DialogActions>
      </Dialog>
    </Fragment>
  );
}
