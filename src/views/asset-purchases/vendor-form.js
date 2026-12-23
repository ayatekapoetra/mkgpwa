'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { ceilRupiah, humanize, money } from './presentation';

const today = () => new Date().toISOString().slice(0, 10);
const num = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
/** Rupiah dibulatkan ke atas ke rupiah penuh (sama dengan server). */
const toMoney = (value) => Math.max(0, ceilRupiah(num(value))).toFixed(2);
const PPN_RATE = 0.11;
const PRICE_FIELDS = ['gross_amount', 'discount_amount', 'other_cost_amount'];
/** Harga bersih (bruto − diskon + biaya lain) dan PPN standar 11%-nya, dibulatkan ke atas ke rupiah penuh. */
const netOf = (values) => Math.max(0, ceilRupiah(num(values.gross_amount)) - ceilRupiah(num(values.discount_amount)) + ceilRupiah(num(values.other_cost_amount)));
const standardPpn = (values) => ceilRupiah(netOf(values) * PPN_RATE).toFixed(2);

const emptyForm = { vendor_id: '', offer_number: '', offer_date: today(), valid_until: '', gross_amount: '', discount_amount: '', tax_amount: '', other_cost_amount: '', payment_terms: '', delivery_terms: '', warranty_terms: '' };

/**
 * PRD Pembelian Aset v1.1 #13 — Vendor & Harga: satu vendor per pengajuan, ditentukan manual oleh perusahaan.
 * Simpan = vendor final; status Disetujui → Pengadaan. PUT /asset-purchases/:id/vendor.
 */
export default function VendorForm({ purchaseId }) {
  const router = useRouter();
  const detail = useAssetPurchase(purchaseId);
  // PRD v1.1 #14: vendor dipilih dari Master Pihak Pembiayaan (Leasing).
  const providers = useAssetList(assetEndpoints.providers, { page: 1, per_page: 100 });
  const [form, setForm] = useState(emptyForm);
  // PPN otomatis 11% dari harga bersih; menjadi "custom" begitu user mengetik nilai PPN sendiri.
  const [ppnCustom, setPpnCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const purchase = detail.row;
  const current = useMemo(() => (purchase?.vendor_offers || []).find((row) => !row.deleted_at && (Number(row.is_selected) === 1 || Number(row.id) === Number(purchase?.selected_vendor_offer_id))) || null, [purchase]);

  useEffect(() => {
    if (!current) return;
    const text = (value) => (value == null ? '' : String(value));
    const loaded = {
      vendor_id: text(current.vendor_id), offer_number: text(current.offer_number), offer_date: text(current.offer_date).slice(0, 10) || today(),
      valid_until: text(current.valid_until).slice(0, 10), gross_amount: text(Number(current.gross_amount) || ''), discount_amount: text(Number(current.discount_amount) || ''),
      tax_amount: text(Number(current.tax_amount) || ''), other_cost_amount: text(Number(current.other_cost_amount) || ''),
      payment_terms: text(current.payment_terms), delivery_terms: text(current.delivery_terms), warranty_terms: text(current.warranty_terms)
    };
    setForm(loaded);
    setPpnCustom(num(loaded.tax_amount).toFixed(2) !== standardPpn(loaded));
  }, [current]);

  const set = (name) => (event) => {
    const value = event.target.value;
    if (name === 'tax_amount') setPpnCustom(true);
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // Harga berubah & PPN belum custom → PPN mengikuti 11% dari harga bersih.
      if (PRICE_FIELDS.includes(name) && !ppnCustom) next.tax_amount = netOf(next) > 0 ? standardPpn(next) : '';
      return next;
    });
  };
  const resetPpn = () => { setPpnCustom(false); setForm((prev) => ({ ...prev, tax_amount: netOf(prev) > 0 ? standardPpn(prev) : '' })); };

  if (detail.loading) return <LoadingScreen fullScreen={false} message="Memuat pengajuan" />;
  if (detail.error || !purchase) return <ErrorScreen error={detail.error || { message: 'Pengajuan tidak ditemukan' }} variant="data" showDetails={false} />;

  const activeProviders = (providers.rows || []).filter((row) => row.aktif !== 'N' && row.is_active !== false);
  const net = Math.max(0, num(form.gross_amount) - num(form.discount_amount) + num(form.other_cost_amount));
  const total = net + num(form.tax_amount);
  const blockers = [];
  if (!detail.permissions.can_procure) blockers.push('Anda tidak memiliki hak pengadaan (procure).');
  if (!['APPROVED', 'PROCUREMENT'].includes(purchase.status)) blockers.push('Vendor hanya dapat diisi setelah pengajuan disetujui dan sebelum kontrak/penerimaan.');
  if ((purchase.contracts || []).some((row) => row.status !== 'CANCELLED')) blockers.push('Sudah ada kontrak pembiayaan — vendor tidak dapat diubah.');
  const valid = !blockers.length && form.vendor_id && form.offer_date && net > 0;
  const estimate = Number(purchase.approved_amount || purchase.estimated_amount || 0);

  const submit = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        offer_number: form.offer_number.trim() || null,
        valid_until: form.valid_until || null,
        gross_amount: toMoney(form.gross_amount),
        discount_amount: toMoney(form.discount_amount),
        tax_amount: toMoney(form.tax_amount),
        other_cost_amount: toMoney(form.other_cost_amount),
        payment_terms: form.payment_terms.trim() || null,
        delivery_terms: form.delivery_terms.trim() || null,
        warranty_terms: form.warranty_terms.trim() || null
      };
      await assetMutation('put', `${assetEndpoints.purchase(purchaseId)}/vendor`, payload, purchase.version);
      openNotification({ open: true, title: 'success', message: 'Vendor & harga tersimpan — status Pengadaan.', alert: { color: 'success' } });
      router.push(`/asset-purchases/${purchaseId}`);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Vendor gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  return <>
    <Breadcrumbs custom heading="Vendor & Harga" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Pembelian Aset', to: '/asset-purchases' }, { title: purchase.document_number || purchaseId, to: `/asset-purchases/${purchaseId}` }, { title: 'Vendor & Harga' }]} />
    <MainCard title={`Vendor & harga — ${purchase.document_number || ''}`}>
      <Stack spacing={2.5}>
        {blockers.map((text) => <Alert key={text} severity="warning">{text}</Alert>)}
        <Typography variant="body2" color="text.secondary">Vendor ditentukan perusahaan. Isi harga final sesuai penawaran/quotation vendor; data ini dipakai untuk PO, kontrak pembiayaan, dan harga perolehan aset. Nilai disetujui: <b>{money(estimate)}</b>.</Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField select fullWidth required label="Vendor (Master Pihak Pembiayaan)" value={form.vendor_id} onChange={set('vendor_id')} disabled={saving}
              helperText={!providers.loading && !activeProviders.length ? 'Belum ada data — tambahkan di Master › Pihak Pembiayaan (Leasing)' : ' '}>
              {activeProviders.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.name || row.nama_legal} ({humanize(row.provider_type)}{row.code ? ` · ${row.code}` : ''})</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={6}><TextField fullWidth label="No. penawaran / quotation" value={form.offer_number} onChange={set('offer_number')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Tanggal penawaran" InputLabelProps={{ shrink: true }} value={form.offer_date} onChange={set('offer_date')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="date" label="Berlaku s.d." InputLabelProps={{ shrink: true }} value={form.valid_until} onChange={set('valid_until')} /></Grid>
        </Grid>

        <Divider textAlign="left"><Typography variant="subtitle2">Harga</Typography></Divider>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}><TextField fullWidth required type="number" inputProps={{ min: 0, step: '0.01' }} label="Harga bruto (Rp)" value={form.gross_amount} onChange={set('gross_amount')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Diskon (Rp)" value={form.discount_amount} onChange={set('discount_amount')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Biaya lain (Rp)" value={form.other_cost_amount} onChange={set('other_cost_amount')} helperText="Ongkir, karoseri, dll." /></Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label={ppnCustom ? 'PPN (Rp) — custom' : 'PPN (Rp) — otomatis 11%'} value={form.tax_amount} onChange={set('tax_amount')}
              helperText={ppnCustom
                ? <Button size="small" sx={{ p: 0, minWidth: 0 }} onClick={resetPpn}>Kembalikan ke otomatis 11%</Button>
                : 'Ubah nilai bila PPN berbeda (custom)'} />
          </Grid>
        </Grid>
        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={4}><Typography variant="caption" color="text.secondary">Harga setelah diskon + biaya lain</Typography><Typography fontWeight={700}>{money(net)}</Typography></Grid>
            <Grid item xs={6} md={4}><Typography variant="caption" color="text.secondary">Total termasuk PPN</Typography><Typography fontWeight={700}>{money(total)}</Typography></Grid>
            <Grid item xs={12} md={4}><Typography variant="caption" color="text.secondary">Selisih vs nilai disetujui</Typography><Typography fontWeight={700} color={total > estimate ? 'error.main' : 'success.main'}>{money(total - estimate)}</Typography></Grid>
          </Grid>
        </Paper>

        <Divider textAlign="left"><Typography variant="subtitle2">Ketentuan (tercetak di PO)</Typography></Divider>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={2} label="Pembayaran" value={form.payment_terms} onChange={set('payment_terms')} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={2} label="Pengiriman" value={form.delivery_terms} onChange={set('delivery_terms')} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={2} label="Garansi" value={form.warranty_terms} onChange={set('warranty_terms')} /></Grid>
        </Grid>

        <Box display="flex" justifyContent="flex-end" gap={1}>
          <Button component={Link} href={`/asset-purchases/${purchaseId}`} disabled={saving}>Batal</Button>
          <Button variant="contained" disabled={saving || !valid} onClick={submit}>{saving ? 'Menyimpan...' : 'Simpan vendor'}</Button>
        </Box>
      </Stack>
    </MainCard>
  </>;
}
