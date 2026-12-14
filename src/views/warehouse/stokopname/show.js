'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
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
import Divider from '@mui/material/Divider';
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
import BtnBack from 'components/BtnBack';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import {
  useShowStokopname,
  useGetStokopnameAudit,
  requestApprovalStokopname,
  approveStokopname,
  closeStokopname,
  cancelStokopname,
  getStokopnameErrorMessage
} from 'api/stokopname';

moment.locale('id');

const ACTIONS = {
  'request-approval': { label: 'Request Approval', run: requestApprovalStokopname, success: 'Dokumen berhasil diajukan approval' },
  approve: { label: 'Approve', run: approveStokopname, success: 'Dokumen berhasil disetujui, stok rack sudah disesuaikan' },
  close: { label: 'Close', run: closeStokopname, success: 'Dokumen berhasil ditutup' }
};

const statusConfig = {
  draft: { color: 'default', label: 'Draft' },
  open: { color: 'info', label: 'Open' },
  approval: { color: 'warning', label: 'Approval' },
  close: { color: 'success', label: 'Close' },
  cancel: { color: 'error', label: 'Dibatalkan' }
};

const formatQty = (value) => {
  const amount = Number(value || 0);
  return amount.toLocaleString('id-ID', { maximumFractionDigits: 2 });
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  return `Rp ${amount.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const auditEventLabels = {
  CREATE: 'Dokumen Dibuat',
  UPDATE: 'Draft Diperbarui',
  REQUEST_APPROVAL: 'Diajukan Approval',
  APPROVE: 'Dokumen Disetujui',
  CLOSE: 'Dokumen Ditutup',
  CANCEL: 'Dokumen Dibatalkan'
};

export default function StokopnameShowScreen({ id }) {
  const { data, dataLoading, dataError, mutate } = useShowStokopname(id);
  const { data: audits, dataLoading: auditLoading } = useGetStokopnameAudit(id);
  const [acting, setActing] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');

  const handleCancel = async () => {
    setActing('cancel');
    setCancelError('');
    try {
      const result = await cancelStokopname(id, cancelReason.trim());
      if (result && result.success === false) throw new Error(result.message || 'Gagal membatalkan dokumen');
      openNotification({ open: true, title: 'Berhasil', message: result?.message || 'Dokumen berhasil dibatalkan', alert: { color: 'success' } });
      setCancelOpen(false);
      setCancelReason('');
      mutate();
    } catch (error) {
      if (error?.code === 'INVALID_STATUS_TRANSITION') mutate();
      setCancelError(getStokopnameErrorMessage(error, { action: 'cancel', label: 'membatalkan dokumen' }));
    } finally {
      setActing('');
    }
  };

  const header = data?.header || null;
  const items = data?.items || [];
  const permissions = data?.permissions || null;

  const handleAction = async (action) => {
    const config = ACTIONS[action];
    if (!config) return;
    setActing(action);
    try {
      await config.run(id);
      openNotification({ open: true, title: 'Berhasil', message: config.success, alert: { color: 'success' } });
      mutate();
    } catch (error) {
      if (error?.code === 'INVALID_STATUS_TRANSITION' || error?.code === 'NOT_FOUND') mutate();
      openNotification({
        open: true,
        title: `${config.label} gagal`,
        message: getStokopnameErrorMessage(error, { action, label: config.label.toLowerCase() }),
        alert: { color: 'error' },
        autoHideDuration: 12000
      });
    } finally {
      setActing('');
    }
  };

  if (dataLoading) {
    return (
      <Stack sx={{ py: 8 }} alignItems="center">
        <CircularProgress size={28} />
      </Stack>
    );
  }

  if (dataError || !header) {
    return <Alert severity="warning">Gagal memuat data Stockopname.</Alert>;
  }

  const status = statusConfig[header.status] || { color: 'default', label: header.status };

  return (
    <Fragment>
      <Breadcrumbs
        custom
        heading={header.kode || 'Detail Stockopname'}
        links={[
          { title: 'Home', to: APP_DEFAULT_PATH },
          { title: 'Stockopname', to: '/warehouse/stokopname' },
          { title: header.kode || 'Detail', to: `/warehouse/stokopname/${id}` }
        ]}
      />
      <MainCard title={<BtnBack href="/warehouse/stokopname" />} content>
        <Stack spacing={3}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Chip size="small" label={status.label} color={status.color} sx={{ textTransform: 'capitalize', fontWeight: 600 }} />
            {permissions?.can_update ? (
              <Button component={Link} href={`/warehouse/stokopname/${id}/edit`} variant="outlined" size="small">
                Edit
              </Button>
            ) : null}
            <Button component={Link} href={`/warehouse/stokopname/${id}/rekap`} variant="outlined" size="small">
              Rekap
            </Button>
            {permissions?.can_request_approval ? (
              <Button variant="contained" size="small" disabled={acting === 'request-approval'} onClick={() => handleAction('request-approval')}>
                {acting === 'request-approval' ? 'Memproses...' : 'Request Approval'}
              </Button>
            ) : null}
            {permissions?.can_approve ? (
              <Button variant="contained" color="warning" size="small" disabled={acting === 'approve'} onClick={() => handleAction('approve')}>
                {acting === 'approve' ? 'Memproses...' : 'Approve'}
              </Button>
            ) : null}
            {permissions?.can_close ? (
              <Button variant="contained" color="success" size="small" disabled={acting === 'close'} onClick={() => handleAction('close')}>
                {acting === 'close' ? 'Memproses...' : 'Close'}
              </Button>
            ) : null}
            {permissions?.can_cancel ? (
              <Button variant="outlined" color="error" size="small" disabled={Boolean(acting)} onClick={() => setCancelOpen(true)}>
                Batalkan
              </Button>
            ) : null}
          </Stack>
          {header.status === 'cancel' ? (
            <Alert severity="error">Dokumen ini dibatalkan — tidak ada penyesuaian stok. Alasan tercatat di riwayat audit.</Alert>
          ) : null}

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Typography variant="caption" color="text.secondary">
                Gudang
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {header.gudang ? `${header.gudang.kode} - ${header.gudang.nama}` : '-'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="caption" color="text.secondary">
                Tanggal
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {header.opname_date ? moment(header.opname_date).format('DD-MM-YYYY') : '-'}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary">
                Keterangan
              </Typography>
              <Typography variant="body2">{header.keterangan || '-'}</Typography>
            </Grid>
          </Grid>

          <Divider />

          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Barang</TableCell>
                  <TableCell>Rack</TableCell>
                  <TableCell align="right">Qty Aktual</TableCell>
                  <TableCell>Satuan</TableCell>
                  <TableCell>ScanBy</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography variant="body2" color="text.secondary">
                        Tidak ada item.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {item.kd_barang || '-'} — {item.nm_barang || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {item.rack_code ? `${item.rack_code} - ${item.rack_name || ''}` : '-'}
                      </TableCell>
                      <TableCell align="right">{formatQty(item.qty_aktual)}</TableCell>
                      <TableCell>{item.satuan || '-'}</TableCell>
                      <TableCell>{item.scanby || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Riwayat Audit
            </Typography>
            {auditLoading ? (
              <CircularProgress size={18} />
            ) : audits.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Belum ada riwayat.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {audits.map((audit) => (
                  <Stack key={audit.id} direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" color="text.secondary" sx={{ minWidth: 140 }}>
                      {audit.created_at ? moment(audit.created_at).format('DD-MM-YYYY HH:mm') : '-'}
                    </Typography>
                    <Typography variant="body2">{auditEventLabels[audit.event_type] || audit.event_type}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {audit.created_by_name || '-'}
                    </Typography>
                    {audit.reason ? (
                      <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        — {audit.reason}
                      </Typography>
                    ) : null}
                  </Stack>
                ))}
              </Stack>
            )}
          </Box>
        </Stack>
      </MainCard>

      <Dialog open={cancelOpen} onClose={() => acting !== 'cancel' && setCancelOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Batalkan Stockopname {header.kode}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Dokumen akan berstatus Dibatalkan dan tidak dapat dilanjutkan. Stok tidak berubah (penyesuaian stok hanya terjadi saat Approve),
            dan rack di dokumen ini tidak lagi dianggap sedang opname.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={2}
            label="Alasan pembatalan"
            value={cancelReason}
            inputProps={{ maxLength: 1000 }}
            onChange={(event) => setCancelReason(event.target.value)}
            helperText="Minimal 5 karakter, mis. hitungan sudah tidak berlaku"
          />
          {cancelError ? (
            <Alert severity="error" sx={{ mt: 2, whiteSpace: 'pre-line' }}>
              {cancelError}
            </Alert>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button color="secondary" onClick={() => setCancelOpen(false)} disabled={acting === 'cancel'}>
            Kembali
          </Button>
          <Button color="error" variant="contained" onClick={handleCancel} disabled={acting === 'cancel' || cancelReason.trim().length < 5}>
            {acting === 'cancel' ? <CircularProgress size={18} color="inherit" /> : 'Batalkan Dokumen'}
          </Button>
        </DialogActions>
      </Dialog>
    </Fragment>
  );
}
