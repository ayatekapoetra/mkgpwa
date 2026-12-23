'use client';

import { useState } from 'react';
import moment from 'moment';
import Link from 'next/link';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Paper, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { Add, DocumentDownload, Edit, TickCircle } from 'iconsax-react';

import { assetEndpoints, getAssetErrorMessage, getAssetPurchasePoPdf, isVersionConflict, runApprovalAction, runPurchaseAction, useAssetDetail, useAssetList, useAssetPurchase } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { FINANCED_TYPES, date, humanize, money, rowValue, assetGroupLabel, assetGroupOf } from './presentation';
import { StateContent, StatusChip } from './shared';
import UnitsSection from './units-section';
import CapitalizationDialog from './capitalization-dialog';

const tabs = [
  ['summary', 'Ringkasan'], ['items', 'Item'], ['approval', 'Approval'], ['offers', 'Vendor & Harga'], ['financing', 'Pembiayaan'],
  ['payments', 'Pembayaran'], ['receipts', 'Penerimaan'], ['units', 'Unit Aset'], ['documents', 'Dokumen'], ['integration', 'Integrasi Accounting'], ['audit', 'Audit']
];

const sectionEndpoints = {
  approval: assetEndpoints.approvalSteps,
  receipts: assetEndpoints.receipts, units: assetEndpoints.units
};

const sectionConfig = {
  // Penerimaan tidak dapat diubah (unit aset sudah dibentuk saat disimpan) → tanpa tombol Edit.
  receipts: { title: 'Penerimaan aset', permission: 'can_receive', createPath: (id) => `/asset-purchases/${id}/receipts/create` }
};

function Info({ label, value }) { return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={650} sx={{ mt: .3, wordBreak: 'break-word' }}>{value ?? '-'}</Typography></Box>; }

function RowCards({ rows, kind, canSelect, onSelect, editPath }) {
  if (!rows.length) return <Typography color="text.secondary">Belum ada data.</Typography>;
  return <Grid container spacing={1.5}>{rows.map((row, index) => <Grid item xs={12} md={6} key={row.id || index}><Card variant="outlined" sx={{ height: '100%', borderColor: row.is_selected ? 'success.main' : 'divider' }}><CardContent><Stack spacing={1.25}><Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="caption" color="text.secondary">{kind} {index + 1}</Typography><Typography variant="h6">{rowValue(row, 'offer_number', 'proposal_number', 'receipt_number', 'document_number', 'unit_sequence')}</Typography></Box>{row.status ? <StatusChip status={row.status} /> : row.is_selected ? <Chip size="small" color="success" label="Dipilih" /> : null}</Stack><Divider />{Object.entries(row).filter(([key, value]) => !['id', 'status', 'is_selected', 'created_at', 'updated_at'].includes(key) && ['string', 'number'].includes(typeof value)).slice(0, 6).map(([key, value]) => <Stack key={key} direction="row" justifyContent="space-between" gap={2}><Typography variant="caption" color="text.secondary">{humanize(key)}</Typography><Typography variant="body2" textAlign="right">{String(value)}</Typography></Stack>)}<Stack direction="row" spacing={1}>{canSelect && !row.is_selected && <Button variant="outlined" startIcon={<TickCircle size={16} />} onClick={() => onSelect(row)}>Pilih</Button>}{editPath && <Button component={Link} href={editPath(row.id)} startIcon={<Edit size={15} />}>Edit</Button>}</Stack></Stack></CardContent></Card></Grid>)}</Grid>;
}

function ActionDialog({ action, open, onClose, onSubmit, loading }) {
  const needsReason = ['reject', 'return', 'cancel'].includes(action);
  const [reason, setReason] = useState('');
  return <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm"><DialogTitle>{humanize(action)} pengajuan</DialogTitle><DialogContent><Typography sx={{ mb: 2 }}>Pastikan data dan dokumen pendukung sudah diperiksa.</Typography>{needsReason && <TextField fullWidth required multiline minRows={3} label="Alasan" value={reason} onChange={(e) => setReason(e.target.value)} />}</DialogContent><DialogActions><Button onClick={onClose}>Batal</Button><Button variant="contained" color={action === 'reject' ? 'error' : 'primary'} disabled={loading || (needsReason && !reason.trim())} onClick={() => onSubmit({ reason: reason.trim() })}>{loading ? 'Memproses...' : 'Konfirmasi'}</Button></DialogActions></Dialog>;
}

function ApprovalSection({ purchase, permissions, onMutatePurchase }) {
  const result = useAssetList(assetEndpoints.approvalSteps(purchase.id));
  const [action, setAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const active = result.rows.find((row) => ['PENDING', 'ACTIVE'].includes(row.status) || row.is_actionable);
  const process = async (payload) => {
    setLoading(true);
    try {
      await runApprovalAction(purchase.id, active.id, action, payload, purchase.version);
      openNotification({ open: true, title: 'success', message: 'Keputusan approval tersimpan', alert: { color: 'success' } });
      setAction(null);
      await onMutatePurchase?.();
      result.mutate();
    } catch (error) {
      if (isVersionConflict(error)) {
        await onMutatePurchase?.();
        await result.mutate();
        openNotification({
          open: true,
          title: 'Perhatian',
          message: 'Data telah diperbarui oleh sesi lain; tampilan dimuat ulang dengan versi terbaru — silakan ulangi aksi Anda.',
          alert: { color: 'warning' }
        });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error), alert: { color: 'error' } });
    } finally {
      setLoading(false);
    }
  };
  return <StateContent loading={result.loading} error={result.error} empty={!result.rows.length} onRetry={result.mutate}><Stack spacing={1.5}>{result.rows.map((step) => <Paper variant="outlined" sx={{ p: 2 }} key={step.id}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}><Box><Typography fontWeight={700}>{step.sequence}. {step.name || humanize(step.step_type)}</Typography><Typography variant="body2" color="text.secondary">{step.approver_name || step.approver_role || humanize(step.approver_type)} · quorum {step.approval_count || 0}/{step.required_approvals || 1}</Typography></Box><StatusChip status={step.status} /></Stack></Paper>)}{permissions.can_approve && active && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><Button variant="contained" color="success" onClick={() => setAction('approve')}>Setujui step aktif</Button>{permissions.can_reject && <Button color="error" onClick={() => setAction('reject')}>Tolak</Button>}{permissions.can_return && <Button color="warning" onClick={() => setAction('return')}>Kembalikan</Button>}</Stack>}<ActionDialog action={action} open={Boolean(action)} onClose={() => setAction(null)} onSubmit={process} loading={loading} /></Stack></StateContent>;
}

/** Kartu penerimaan aset: item, jumlah diterima/layak/ditolak, hasil pemeriksaan, BAST. */
function ReceiptCards({ rows, purchase }) {
  const itemName = (id) => (purchase.items || []).find((item) => Number(item.id) === Number(id))?.description || '-';
  const fields = (row) => [
    ['Item', itemName(row.purchase_item_id)],
    ['Tanggal terima', date(row.receipt_date)],
    ['Diterima / layak / ditolak', `${Number(row.quantity_received || 0)} / ${Number(row.quantity_accepted || 0)} / ${Number(row.quantity_rejected || 0)}`],
    ['Hasil pemeriksaan', row.inspection_result ? humanize(row.inspection_result) : '-'],
    ['BAST', row.handover_number ? `${row.handover_number}${row.handover_date ? ` · ${date(row.handover_date)}` : ''}` : '-'],
    ['Catatan', row.notes || '-']
  ];
  return <Grid container spacing={1.5}>{rows.map((row, index) => <Grid item xs={12} md={6} key={row.id}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Stack spacing={1.25}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="caption" color="text.secondary">Penerimaan {index + 1}</Typography><Typography variant="h6">{row.receipt_number}</Typography></Box><StatusChip status={row.status} /></Stack>
    <Divider />
    {fields(row).map(([label, value]) => <Stack key={label} direction="row" justifyContent="space-between" gap={2}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" textAlign="right" sx={{ wordBreak: 'break-word' }}>{value}</Typography></Stack>)}
    <Box><Button component={Link} href={`/asset-purchases/${purchase.id}/receipts/${row.id}`} variant="outlined" size="small">Lihat detail</Button></Box>
  </Stack></CardContent></Card></Grid>)}</Grid>;
}

function LazyResourceSection({ tab, purchase, permissions, onMutatePurchase }) {
  const endpoint = sectionEndpoints[tab]?.(purchase.id);
  const result = useAssetList(endpoint, {}, Boolean(endpoint));
  const config = sectionConfig[tab];
  const select = async (row) => {
    try {
      await import('api/asset-purchases').then(({ assetMutation }) => assetMutation('post', `${endpoint}/${row.id}/select`, {}, purchase.version));
      await onMutatePurchase?.();
      result.mutate();
      openNotification({ open: true, title: 'success', message: 'Pilihan berhasil diperbarui', alert: { color: 'success' } });
    } catch (error) {
      if (isVersionConflict(error)) {
        await onMutatePurchase?.();
        await result.mutate();
        openNotification({
          open: true,
          title: 'Perhatian',
          message: 'Data telah diperbarui oleh sesi lain; data dimuat ulang dengan versi terbaru — silakan ulangi pilihan Anda.',
          alert: { color: 'warning' }
        });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error), alert: { color: 'error' } });
    }
  };
  return <Stack spacing={2}>{config && permissions[config.permission] && <Box><Button variant="contained" startIcon={<Add />} component={Link} href={config.createPath(purchase.id)}>Tambah {config.title}</Button></Box>}<StateContent loading={result.loading} error={result.error} empty={!result.rows.length} onRetry={result.mutate}>{tab === 'receipts' ? <ReceiptCards rows={result.rows} purchase={purchase} /> : <RowCards rows={result.rows} kind={config?.title || humanize(tab)} canSelect={['offers', 'financing'].includes(tab) && permissions[config?.permission]} onSelect={select} editPath={config?.editPath ? (rowId) => config.editPath(purchase.id, rowId) : null} />}</StateContent></Stack>;
}

/** PRD v1.1 #13 — Vendor & Harga: satu vendor per pengajuan, ditentukan manual (tanpa banding penawaran). */
function VendorSection({ purchase, permissions }) {
  const vendor = (purchase.vendor_offers || []).find((row) => !row.deleted_at && (Number(row.is_selected) === 1 || Number(row.id) === Number(purchase.selected_vendor_offer_id))) || null;
  const locked = (purchase.contracts || []).some((row) => row.status !== 'CANCELLED');
  const editable = permissions.can_procure && ['APPROVED', 'PROCUREMENT'].includes(purchase.status) && !locked;
  return <Stack spacing={1.5}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
      <Box><Typography variant="h5">Vendor & harga</Typography><Typography variant="body2" color="text.secondary">Vendor ditentukan perusahaan; harga final dipakai untuk PO, kontrak pembiayaan, dan harga perolehan aset.</Typography></Box>
      {editable && <Button variant={vendor ? 'outlined' : 'contained'} startIcon={vendor ? <Edit size={17} /> : <Add />} component={Link} href={`/asset-purchases/${purchase.id}/vendor`}>{vendor ? 'Ubah vendor' : 'Isi vendor'}</Button>}
    </Stack>
    {!vendor && <Alert severity={purchase.status === 'APPROVED' ? 'info' : 'warning'}>{purchase.status === 'APPROVED' ? 'Isi vendor dan harga final untuk melanjutkan ke pengadaan.' : 'Vendor diisi setelah pengajuan disetujui.'}</Alert>}
    {vendor && <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography fontWeight={700}>{vendor.vendor_name || `Vendor #${vendor.vendor_id}`}{vendor.vendor_code ? ` (${vendor.vendor_code})` : ''}</Typography>
      <Typography variant="body2" color="text.secondary">{vendor.offer_number ? `Penawaran ${vendor.offer_number} · ` : ''}{date(vendor.offer_date)}{vendor.valid_until ? ` · berlaku s.d. ${date(vendor.valid_until)}` : ''}</Typography>
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid item xs={6} md={3}><Info label="Harga bruto" value={money(vendor.gross_amount)} /></Grid>
        <Grid item xs={6} md={3}><Info label="Diskon / biaya lain" value={`${money(vendor.discount_amount)} / ${money(vendor.other_cost_amount)}`} /></Grid>
        <Grid item xs={6} md={3}><Info label="PPN" value={money(vendor.tax_amount)} /></Grid>
        <Grid item xs={6} md={3}><Info label="Total" value={money(vendor.total_amount)} /></Grid>
        {[['Pembayaran', vendor.payment_terms], ['Pengiriman', vendor.delivery_terms], ['Garansi', vendor.warranty_terms]].filter(([, value]) => value).map(([label, value]) => <Grid item xs={12} md={4} key={label}><Info label={label} value={value} /></Grid>)}
      </Grid>
      {locked && <Typography variant="caption" color="text.secondary">Vendor terkunci karena sudah ada kontrak pembiayaan.</Typography>}
    </Paper>}
  </Stack>;
}

/** PRD v1.1 #12 — satu kontrak pembiayaan per pengajuan (tanpa proposal). */
function ContractSection({ purchase, permissions }) {
  const financed = FINANCED_TYPES.includes(purchase.financing_type);
  const contracts = (purchase.contracts || []).filter((row) => !row.deleted_at);
  const hasActive = contracts.some((row) => row.status !== 'CANCELLED');
  const offerSelected = purchase.status === 'PROCUREMENT' && Boolean(purchase.selected_vendor_offer_id);
  if (!financed) return <Alert severity="info">Skema {humanize(purchase.financing_type)} tidak memerlukan kontrak pembiayaan — pembayaran langsung ke vendor lewat Instruksi Pembayaran Aset.</Alert>;
  return <Stack spacing={1.5}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
      <Box><Typography variant="h5">Kontrak pembiayaan</Typography><Typography variant="body2" color="text.secondary">Harga aset dari tab Vendor & Harga; jadwal angsuran terbentuk saat kontrak diaktifkan.</Typography></Box>
      {permissions.can_manage_contract && !hasActive && <Button variant="contained" startIcon={<Add />} disabled={!offerSelected} component={offerSelected ? Link : 'button'} href={offerSelected ? `/asset-purchases/${purchase.id}/contracts/create` : undefined}>Buat kontrak</Button>}
    </Stack>
    {!hasActive && !offerSelected && <Alert severity="warning">Isi vendor & harga terlebih dahulu (tab Vendor & Harga) sebelum membuat kontrak.</Alert>}
    {contracts.map((row) => <Paper key={row.id} variant="outlined" sx={{ p: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1.5}>
        <Box><Typography fontWeight={700}>{row.contract_number}</Typography><Typography variant="body2" color="text.secondary">{humanize(row.financing_type)} · {humanize(row.ownership_scheme)} · {row.tenor_months} bulan · bunga {Number(row.interest_rate || 0)}% ({humanize(row.interest_method)})</Typography></Box>
        <Stack direction="row" spacing={1} alignItems="center"><StatusChip status={row.status} /><Button size="small" component={Link} href={`/asset-financing-contracts/${row.id}`}>Buka kontrak & jadwal</Button></Stack>
      </Stack>
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid item xs={6} md={3}><Info label="Harga aset" value={money(row.asset_price)} /></Grid>
        <Grid item xs={6} md={3}><Info label="Uang muka" value={money(row.down_payment_amount)} /></Grid>
        <Grid item xs={6} md={3}><Info label="Pokok pembiayaan" value={money(row.principal_amount)} /></Grid>
        <Grid item xs={6} md={3}><Info label="Jatuh tempo" value={date(row.maturity_date)} /></Grid>
      </Grid>
    </Paper>)}
  </Stack>;
}

/** Kartu instruksi pembayaran: teks informatif (kode pengajuan/kontrak, penerima, rekening), bukan ID. */
function PaymentCards({ rows }) {
  const fields = (row) => [
    ['Pengajuan', row.asset_purchase_number || '-'],
    ['Kontrak', row.contract_number || 'Tanpa kontrak'],
    ['Penerima', row.payee_name_snapshot || '-'],
    ['Tujuan · kanal', `${humanize(row.payment_purpose)} · ${humanize(row.payment_channel)}`],
    ['Rekening sumber', row.company_wallet_name ? `${row.company_wallet_name}${row.company_wallet_account ? ` (${row.company_wallet_account})` : ''}` : '-'],
    ['Nilai', money(row.amount, row.currency_code || 'IDR')],
    ['Jatuh tempo', date(row.due_date)],
    ['Dibuat pada', row.created_at && moment(row.created_at).isValid() ? moment(row.created_at).format('DD-MM-YYYY HH:mm') : '-']
  ];
  return <Grid container spacing={1.5}>{rows.map((row, index) => <Grid item xs={12} md={6} key={row.id}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Stack spacing={1.25}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="caption" color="text.secondary">Instruksi Pembayaran {index + 1}</Typography><Typography variant="h6">{row.instruction_number}</Typography></Box><StatusChip status={row.status} /></Stack>
    <Divider />
    {fields(row).map(([label, value]) => <Stack key={label} direction="row" justifyContent="space-between" gap={2}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" textAlign="right">{value}</Typography></Stack>)}
    <Box><Button component={Link} href={`/asset-payment-instructions/${row.id}`} variant="outlined" size="small">Buka detail</Button></Box>
  </Stack></CardContent></Card></Grid>)}</Grid>;
}

function PurchasePayments({ purchase, permissions }) {
  const result = useAssetList(assetEndpoints.payments, { asset_purchase_id: purchase.id });
  return <Stack spacing={2}>{permissions.can_create_payment_instruction && <Box><Button variant="contained" startIcon={<Add />} component={Link} href={`/asset-payment-instructions/create?purchase=${purchase.id}`}>Buat instruksi pembayaran</Button></Box>}<StateContent loading={result.loading} error={result.error} empty={!result.rows.length} onRetry={result.mutate}><PaymentCards rows={result.rows} /></StateContent></Stack>;
}

export default function AssetPurchaseDetail({ id, initialTab = 'summary' }) {
  const result = useAssetPurchase(id);
  const [tab, setTab] = useState(initialTab);
  const [action, setAction] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [capitalizationOpen, setCapitalizationOpen] = useState(false);
  const purchase = result.row;
  if (result.loading) return <LoadingScreen fullScreen={false} message="Memuat pembelian aset" />;
  if (result.error || !purchase) return <ErrorScreen error={result.error || { message: 'Pembelian aset tidak ditemukan' }} variant="data" showDetails={false} />;
  if (!result.permissions.can_read) return <ErrorScreen error={{ message: 'Anda tidak memiliki hak akses untuk melihat pembelian aset ini.' }} variant="data" showDetails={false} />;

  const handlePrintPoPdf = async () => {
    setLoadingPdf(true);
    try {
      const response = await getAssetPurchasePoPdf(id);
      const contentDisposition = response.headers?.['content-disposition'] || '';
      const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
      const filename = filenameMatch?.[1] || `PO-Asset-${purchase.document_number || id}.pdf`;
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      openNotification({
        open: true,
        title: 'success',
        message: 'PO PDF berhasil diunduh',
        alert: { color: 'success' }
      });
    } catch (error) {
      openNotification({
        open: true,
        title: 'error',
        message: getAssetErrorMessage(error, 'Gagal mengunduh PO PDF'),
        alert: { color: 'error' }
      });
    } finally {
      setLoadingPdf(false);
    }
  };

  const processAction = async (payload) => {
    setLoadingAction(true);
    try {
      await runPurchaseAction(id, action, payload, purchase.version);
      openNotification({ open: true, title: 'success', message: 'Status pengajuan berhasil diperbarui', alert: { color: 'success' } });
      setAction(null);
      result.mutate();
    } catch (error) {
      if (isVersionConflict(error)) {
        await result.mutate();
        openNotification({
          open: true,
          title: 'Perhatian',
          message: 'Data telah diperbarui oleh sesi lain; tampilan dimuat ulang dengan versi terbaru — silakan ulangi aksi Anda.',
          alert: { color: 'warning' }
        });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error), alert: { color: 'error' } });
    } finally {
      setLoadingAction(false);
    }
  };
  const embedded = { items: purchase.items || [], documents: purchase.documents || purchase.files || [], integration: purchase.integration_links || purchase.integrations || [], audit: purchase.histories || purchase.audit || [] };

  return <>
    <Breadcrumbs custom heading="Detail Pembelian Aset" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Pembelian Aset', to: '/asset-purchases' }, { title: purchase.document_number || id }]} />
    <MainCard content={false}>
      <Box sx={{ p: { xs: 2.5, md: 3 } }}><Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}><Box><Typography variant="overline" color="primary.main">Pembelian Aset</Typography><Typography variant="h2">{rowValue(purchase, 'document_number', 'number')}</Typography><Typography color="text.secondary" sx={{ mt: .5 }}>{purchase.purpose || '-'}</Typography><Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}><StatusChip status={purchase.status} /><Chip variant="outlined" label={humanize(purchase.asset_type)} /><Chip variant="outlined" label={humanize(purchase.financing_type)} /><Chip variant="outlined" label={`Revisi ${purchase.revision_number || 0}`} /></Stack></Box><Box sx={{ textAlign: { md: 'right' } }}><Typography variant="caption" color="text.secondary">Nilai pengajuan</Typography><Typography variant="h3" color="primary.main">{money(purchase.approved_amount || purchase.estimated_amount, purchase.currency_code)}</Typography><Stack direction="row" spacing={1} justifyContent={{ md: 'flex-end' }} sx={{ mt: 1.5 }}>{purchase.status === 'APPROVED' && <Button variant="outlined" color="primary" startIcon={loadingPdf ? <CircularProgress size={16} color="inherit" /> : <DocumentDownload size={17} />} disabled={loadingPdf} onClick={handlePrintPoPdf}>Cetak PO (PDF)</Button>}{result.permissions.can_update && ['DRAFT', 'RETURNED'].includes(purchase.status) && <Button component={Link} href={`/asset-purchases/${id}/edit`} startIcon={<Edit size={17} />}>Edit</Button>}{result.permissions.can_submit && ['DRAFT', 'RETURNED'].includes(purchase.status) && <Button variant="contained" onClick={() => setAction('submit')}>Submit</Button>}{result.permissions.can_return && !['DRAFT', 'COMPLETED', 'CANCELLED', 'CAPITALIZATION_PENDING'].includes(purchase.status) && <Button color="warning" onClick={() => setAction('return')}>Return</Button>}{result.permissions.can_capitalize_request && purchase.status === 'ACCEPTED' && <Button variant="contained" color="success" onClick={() => setCapitalizationOpen(true)}>Siap Kapitalisasi</Button>}</Stack>{purchase.status === 'CAPITALIZATION_PENDING' && <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1 }}>Menunggu akuntansi membuat kartu aset tetap — status Selesai otomatis setelah diterima mkgkeu.</Typography>}</Box></Stack></Box>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', overflowX: 'auto' }}><Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">{tabs.filter(([value]) => value !== 'audit' || result.permissions.can_view_audit).map(([value, label]) => <Tab key={value} value={value} label={label} />)}</Tabs></Box>
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        {tab === 'summary' && <Grid container spacing={2}><Grid item xs={12} md={8}><Paper variant="outlined" sx={{ p: 2.5 }}><Typography variant="h5" sx={{ mb: 2 }}>Informasi transaksi</Typography><Grid container spacing={2}>{[['Tanggal dokumen', date(purchase.document_date)], ['Jenis aset', humanize(purchase.asset_type)], ['Kelompok aset', assetGroupLabel(assetGroupOf(purchase.category_code)) || purchase.category_code], ['Pembiayaan', humanize(purchase.financing_type)], ['Kepemilikan', humanize(purchase.ownership_scheme)], ['Versi', purchase.version]].map(([label, value]) => <Grid item xs={6} md={4} key={label}><Info label={label} value={value} /></Grid>)}</Grid></Paper></Grid><Grid item xs={12} md={4}><Paper variant="outlined" sx={{ p: 2.5 }}><Typography variant="h5" sx={{ mb: 2 }}>Organisasi</Typography><Stack spacing={2}><Info label="Bisnis pemohon" value={purchase.requesting_business_name || purchase.requesting_business_id} /><Info label="Cabang pemohon" value={purchase.requesting_branch_name || purchase.requesting_branch_id || '-'} /></Stack></Paper></Grid></Grid>}
        {tab === 'approval' && <ApprovalSection purchase={purchase} permissions={result.permissions} onMutatePurchase={result.mutate} />}
        {tab === 'offers' && <VendorSection purchase={purchase} permissions={result.permissions} />}
        {tab === 'receipts' && <LazyResourceSection tab={tab} purchase={purchase} permissions={result.permissions} onMutatePurchase={result.mutate} />}
        {tab === 'units' && <UnitsSection purchase={purchase} permissions={result.permissions} onMutate={result.mutate} />}
        {tab === 'financing' && <ContractSection purchase={purchase} permissions={result.permissions} />}
        {tab === 'payments' && <PurchasePayments purchase={purchase} permissions={result.permissions} />}
        {['items', 'documents', 'integration', 'audit'].includes(tab) && <RowCards rows={embedded[tab] || []} kind={tabs.find(([value]) => value === tab)?.[1]} />}
      </Box>
    </MainCard>
    <ActionDialog action={action} open={Boolean(action)} onClose={() => setAction(null)} onSubmit={processAction} loading={loadingAction} />
    {capitalizationOpen && <CapitalizationDialog open={capitalizationOpen} onClose={() => setCapitalizationOpen(false)} purchase={purchase} onDone={result.mutate} />}
  </>;
}