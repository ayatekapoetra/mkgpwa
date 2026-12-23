'use client';

import Link from 'next/link';
import moment from 'moment';
import { Alert, Box, Button, Chip, Divider, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

import { useAssetPurchase } from 'api/asset-purchases';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { date, humanize, money } from './presentation';
import { StatusChip } from './shared';

/** Status kapitalisasi unit (label lokal: PENDING di tempat lain berarti approval menunggu). */
const CAPITALIZATION_LABELS = { PENDING: ['Belum', 'default'], READY: ['Siap kapitalisasi', 'info'], CAPITALIZED: ['Terkapitalisasi', 'success'], NOT_CAPITALIZED: ['Tidak dikapitalisasi', 'default'] };
const dateTime = (value) => { const parsed = moment(value); return value && parsed.isValid() ? parsed.format('DD-MM-YYYY HH:mm') : '-'; };

function Info({ label, value }) {
  return <Grid item xs={6} md={4}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={650} sx={{ wordBreak: 'break-word' }}>{value || value === 0 ? value : '-'}</Typography></Grid>;
}

/** Detail satu penerimaan aset: data serah terima, hasil pemeriksaan, lokasi, dan unit aset yang dibentuk. */
export default function AssetReceiptDetail({ purchaseId, receiptId }) {
  const detail = useAssetPurchase(purchaseId);
  const purchase = detail.row;

  if (detail.loading) return <LoadingScreen fullScreen={false} message="Memuat penerimaan" />;
  if (detail.error || !purchase) return <ErrorScreen error={detail.error || { message: 'Pengajuan tidak ditemukan' }} variant="data" showDetails={false} />;
  const receipt = (purchase.receipts || []).find((row) => String(row.id) === String(receiptId));
  if (!receipt) return <ErrorScreen error={{ message: 'Penerimaan tidak ditemukan' }} variant="data" showDetails={false} />;

  const item = (purchase.items || []).find((row) => Number(row.id) === Number(receipt.purchase_item_id));
  const units = (purchase.units || []).filter((row) => Number(row.receipt_id) === Number(receipt.id) && !row.deleted_at);
  const totalCost = units.reduce((sum, row) => sum + Number(row.acquisition_cost_candidate || 0), 0);
  const location = [receipt.location_business_name, receipt.location_branch_name].filter(Boolean).join(' · ');
  const base = `/asset-purchases/${purchaseId}`;

  return <>
    <Breadcrumbs custom heading="Detail Penerimaan Aset" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Pembelian Aset', to: '/asset-purchases' }, { title: purchase.document_number || purchaseId, to: base }, { title: 'Penerimaan', to: `${base}/receipts` }, { title: receipt.receipt_number }]} />
    <MainCard content={false}>
      <Box sx={{ p: { xs: 2.5, md: 3 }, bgcolor: 'primary.lighter' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="overline">Penerimaan Aset</Typography>
            <Typography variant="h2">{receipt.receipt_number}</Typography>
            <Stack direction="row" gap={1} sx={{ mt: 1 }}><StatusChip status={receipt.status} />{receipt.inspection_result && <StatusChip status={receipt.inspection_result} />}</Stack>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ md: 'center' }}>
            <Button variant="outlined" component={Link} href={`${base}/receipts`}>Kembali ke daftar penerimaan</Button>
            {units.length > 0 && <Button variant="contained" component={Link} href={`${base}/units`}>Lengkapi data unit</Button>}
          </Stack>
        </Stack>
      </Box>
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Grid container spacing={2}>
          <Grid item xs={12} lg={8}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h5" sx={{ mb: 2 }}>Informasi</Typography>
              <Grid container spacing={2}>
                <Info label="Pengajuan" value={purchase.document_number} />
                <Info label="Item" value={item?.description} />
                <Info label="Tanggal terima" value={date(receipt.receipt_date)} />
                <Info label="Nomor BAST" value={receipt.handover_number} />
                <Info label="Tanggal BAST" value={receipt.handover_date ? date(receipt.handover_date) : null} />
                <Info label="Hasil pemeriksaan" value={receipt.inspection_result ? humanize(receipt.inspection_result) : null} />
                <Info label="Jumlah diterima" value={Number(receipt.quantity_received || 0)} />
                <Info label="Jumlah layak" value={Number(receipt.quantity_accepted || 0)} />
                <Info label="Jumlah ditolak" value={Number(receipt.quantity_rejected || 0)} />
                <Info label="Lokasi aset" value={location} />
                <Info label="Diterima oleh" value={receipt.received_by_name} />
                <Info label="Dicatat pada" value={dateTime(receipt.created_at)} />
                <Grid item xs={12}><Typography variant="caption" color="text.secondary">Catatan</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{receipt.notes || '-'}</Typography></Grid>
              </Grid>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2.5, mt: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="h5">Unit aset dari penerimaan ini ({units.length})</Typography>
                {units.length > 0 && <Typography variant="body2" color="text.secondary">Total kandidat: <b>{money(totalCost)}</b></Typography>}
              </Stack>
              {units.length ? <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1.25 } }}>
                  <TableHead><TableRow><TableCell>No</TableCell><TableCell>Nama aset</TableCell><TableCell>No. rangka / mesin / polisi</TableCell><TableCell align="right">Harga perolehan kandidat</TableCell><TableCell>Kepemilikan</TableCell><TableCell>Kapitalisasi</TableCell></TableRow></TableHead>
                  <TableBody>
                    {units.map((row) => <TableRow key={row.id}>
                      <TableCell>{row.unit_sequence}</TableCell>
                      <TableCell>{row.asset_name}</TableCell>
                      <TableCell>{[row.chassis_number, row.engine_number, row.registration_number].filter(Boolean).join(' / ') || <Typography variant="caption" color="warning.main">belum diisi</Typography>}</TableCell>
                      <TableCell align="right">{money(row.acquisition_cost_candidate)}</TableCell>
                      <TableCell>{row.ownership_status === 'FINANCIER_OWNED' ? 'Milik leasing (SGU)' : 'Milik perusahaan'}</TableCell>
                      <TableCell>{(() => { const [label, color] = CAPITALIZATION_LABELS[row.capitalization_status] || [humanize(row.capitalization_status), 'default']; return <Chip size="small" color={color} label={label} />; })()}</TableCell>
                    </TableRow>)}
                  </TableBody>
                </Table>
              </Box> : <Typography color="text.secondary">Tidak ada unit aset — semua barang pada penerimaan ini ditolak.</Typography>}
            </Paper>
          </Grid>
          <Grid item xs={12} lg={4}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h5">Penjelasan</Typography>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={1.25}>
                <Typography variant="body2" color="text.secondary">Penerimaan mencatat barang yang benar-benar datang. Setiap barang <b>layak</b> dibentuk menjadi satu <b>unit aset</b>; barang ditolak tidak dibentuk.</Typography>
                <Box sx={{ p: 1.25, borderRadius: 1, border: '1px solid', borderColor: 'primary.main', bgcolor: 'primary.lighter' }}>
                  <Typography variant="subtitle2" color="primary.main">Langkah berikutnya</Typography>
                  <Typography variant="caption" color="text.secondary" component="div">1. Lengkapi data unit (nomor rangka, mesin, polisi, harga perolehan) di tab Unit Aset.</Typography>
                  <Typography variant="caption" color="text.secondary" component="div">2. Setelah semua barang diterima, ajukan <b>Siap Kapitalisasi</b> — akuntansi membuat kartu aset tetap & penyusutan.</Typography>
                </Box>
                <Alert severity="info">Penerimaan tidak membuat jurnal dan <b>tidak dapat diubah</b> karena unit aset sudah dibentuk. Bila ada kesalahan, hubungi administrator.</Alert>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </MainCard>
  </>;
}
