'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Divider, Grid, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';

import { assetEndpoints, assetMutation, getAssetErrorMessage, useAssetList, useAssetPurchase } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { FINANCED_TYPES, INTEREST_METHODS, humanize, money } from './presentation';

const today = () => new Date().toISOString().slice(0, 10);
const firstOfNextMonth = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 1, 12).toISOString().slice(0, 10); };
const addMonths = (dateText, months) => {
  if (!dateText || !months) return '';
  const [y, m, d] = dateText.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + Number(months), 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
};
const num = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

/** Perkiraan angsuran (sama dengan AssetPurchasePolicy.installmentSchedule di server; nilai final dihitung server). */
function previewSchedule(principal, ratePerYear, method, tenor) {
  const n = Math.trunc(num(tenor));
  if (!principal || n < 1) return null;
  const r = num(ratePerYear) / 100 / 12;
  const cents = Math.round(principal * 100);
  let outstanding = cents;
  let first = null;
  let totalInterest = 0;
  const pmt = method === 'ANNUITY' && r > 0 ? Math.round(cents * r / (1 - Math.pow(1 + r, -n))) : null;
  const even = Math.trunc(cents / n);
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    let interest;
    let part;
    if (pmt != null) {
      interest = Math.round(outstanding * r);
      part = last ? outstanding : Math.min(outstanding, Math.max(0, pmt - interest));
    } else {
      interest = method === 'EFFECTIVE' ? Math.round(outstanding * r) : Math.round(cents * r);
      part = last ? outstanding : even;
    }
    if (i === 0) first = (part + interest) / 100;
    totalInterest += interest;
    outstanding -= part;
  }
  return { first, totalInterest: totalInterest / 100 };
}

/**
 * PRD Pembelian Aset v1.1 #12 — form kontrak pembiayaan tunggal (tanpa proposal, tanpa akun).
 * Skema, kepemilikan, dan harga aset diambil dari pengajuan & penawaran vendor terpilih; pokok = harga − DP.
 */
export default function ContractForm({ purchaseId }) {
  const router = useRouter();
  const detail = useAssetPurchase(purchaseId);
  const providers = useAssetList(assetEndpoints.providers, { page: 1, per_page: 100 });
  const [form, setForm] = useState({ pihak_pembiayaan_id: '', contract_number: '', contract_date: today(), start_date: firstOfNextMonth(), down_payment_amount: '', tenor_months: '36', interest_rate: '', interest_method: 'FLAT' });
  const [saving, setSaving] = useState(false);
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }));

  const purchase = detail.row;
  const offer = useMemo(() => (purchase?.vendor_offers || []).find((row) => Number(row.is_selected) === 1 || row.is_selected === true || Number(row.id) === Number(purchase?.selected_vendor_offer_id)) || null, [purchase]);
  const activeProviders = (providers.rows || []).filter((row) => row.aktif !== 'N' && row.is_active !== false);
  const price = offer ? num(offer.total_amount) : 0;
  const dp = num(form.down_payment_amount);
  const principal = Math.max(0, price - dp);
  const maturity = addMonths(form.start_date, form.tenor_months);
  const preview = previewSchedule(principal, form.interest_rate, form.interest_method, form.tenor_months);

  if (detail.loading) return <LoadingScreen fullScreen={false} message="Memuat pengajuan" />;
  if (detail.error || !purchase) return <ErrorScreen error={detail.error || { message: 'Pengajuan tidak ditemukan' }} variant="data" showDetails={false} />;

  const blockers = [];
  if (!detail.permissions.can_manage_contract) blockers.push('Anda tidak memiliki hak mengelola kontrak pembiayaan.');
  if (!FINANCED_TYPES.includes(purchase.financing_type)) blockers.push(`Skema ${humanize(purchase.financing_type)} tidak memerlukan kontrak pembiayaan.`);
  if (purchase.status !== 'PROCUREMENT' || !offer) blockers.push('Pilih penawaran vendor terlebih dahulu (tab Penawaran Vendor).');
  if ((purchase.contracts || []).some((row) => row.status !== 'CANCELLED')) blockers.push('Pengajuan ini sudah memiliki kontrak.');

  const valid = !blockers.length && form.pihak_pembiayaan_id && form.contract_number.trim() && form.contract_date && form.start_date && num(form.tenor_months) >= 1 && dp < price;

  const submit = async (activate) => {
    setSaving(true);
    try {
      const payload = { ...form, contract_number: form.contract_number.trim(), down_payment_amount: Math.max(0, dp).toFixed(2), interest_rate: num(form.interest_rate), tenor_months: Math.trunc(num(form.tenor_months)), activate };
      const response = await assetMutation('post', `${assetEndpoints.purchase(purchaseId)}/contracts`, payload);
      const saved = response?.rows || response?.data || response;
      openNotification({ open: true, title: 'success', message: activate ? 'Kontrak dibuat dan diaktifkan — jadwal angsuran terbentuk.' : 'Draft kontrak tersimpan.', alert: { color: 'success' } });
      router.push(saved?.id ? `/asset-financing-contracts/${saved.id}` : `/asset-purchases/${purchaseId}`);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Kontrak gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  return <>
    <Breadcrumbs custom heading="Kontrak Pembiayaan" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Pembelian Aset', to: '/asset-purchases' }, { title: purchase.document_number || purchaseId, to: `/asset-purchases/${purchaseId}` }, { title: 'Kontrak' }]} />
    <MainCard title={`Kontrak pembiayaan — ${purchase.document_number || ''}`}>
      <Stack spacing={2.5}>
        {blockers.map((text) => <Alert key={text} severity="warning">{text}</Alert>)}
        {!providers.loading && !activeProviders.length ? <Alert severity="info" action={<Button color="inherit" size="small" component={Link} href="/financing-providers/create">Tambah leasing</Button>}>Belum ada pihak pembiayaan. Tambahkan dulu di Master › Pihak Pembiayaan (Leasing).</Alert> : null}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Skema</Typography><Typography fontWeight={600}>{humanize(purchase.financing_type)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Kepemilikan</Typography><Typography fontWeight={600}>{humanize(purchase.ownership_scheme)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Harga aset (penawaran terpilih)</Typography><Typography fontWeight={600}>{offer ? money(price) : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Nomor penawaran</Typography><Typography fontWeight={600}>{offer?.offer_number || '-'}</Typography></Grid>
          </Grid>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField select fullWidth required label="Pihak pembiayaan (leasing)" value={form.pihak_pembiayaan_id} onChange={set('pihak_pembiayaan_id')}>
              {activeProviders.map((row) => <MenuItem key={row.id} value={row.id}>{row.name || row.nama_legal} {row.code ? `(${row.code})` : ''}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={6}><TextField fullWidth required label="Nomor kontrak" value={form.contract_number} onChange={set('contract_number')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Tanggal kontrak" InputLabelProps={{ shrink: true }} value={form.contract_date} onChange={set('contract_date')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Mulai angsuran" InputLabelProps={{ shrink: true }} value={form.start_date} onChange={set('start_date')} helperText="Angsuran ke-1 = 1 bulan setelah tanggal ini" /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="number" inputProps={{ min: 1, max: 240 }} label="Tenor (bulan)" value={form.tenor_months} onChange={set('tenor_months')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Uang muka / DP (Rp)" value={form.down_payment_amount} onChange={set('down_payment_amount')} error={dp >= price && price > 0} helperText={dp >= price && price > 0 ? 'DP harus lebih kecil dari harga aset' : ' '} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Bunga (% per tahun)" value={form.interest_rate} onChange={set('interest_rate')} /></Grid>
          <Grid item xs={6} md={3}>
            <TextField select fullWidth label="Metode bunga" value={form.interest_method} onChange={set('interest_method')}>
              {INTEREST_METHODS.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
            </TextField>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Pokok pembiayaan</Typography><Typography fontWeight={700}>{money(principal)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Jatuh tempo kontrak</Typography><Typography fontWeight={700}>{maturity || '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Perkiraan angsuran ke-1</Typography><Typography fontWeight={700}>{preview ? money(preview.first) : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Perkiraan total bunga</Typography><Typography fontWeight={700}>{preview ? money(preview.totalInterest) : '-'}</Typography></Grid>
          </Grid>
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>Perkiraan; jadwal final dihitung server saat kontrak diaktifkan. Akun hutang & bunga ditentukan akuntansi (mkgkeu).</Typography>
        </Paper>

        <Divider />
        <Box display="flex" justifyContent="flex-end" gap={1} flexWrap="wrap">
          <Button component={Link} href={`/asset-purchases/${purchaseId}`} disabled={saving}>Batal</Button>
          <Button variant="outlined" disabled={saving || !valid} onClick={() => submit(false)}>Simpan draft</Button>
          <Button variant="contained" disabled={saving || !valid} onClick={() => submit(true)}>{saving ? 'Menyimpan...' : 'Simpan & aktifkan'}</Button>
        </Box>
      </Stack>
    </MainCard>
  </>;
}
