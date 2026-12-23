'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { DocumentUpload, Trash } from 'iconsax-react';

import { assetEndpoints, assetMutation, getAssetErrorMessage, useAssetPurchase } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { FINANCED_TYPES, INTEREST_METHODS, ceilRupiah, humanize, money } from './presentation';
import { parseInstallmentWorkbook } from './installment-table';

/** Nama leasing dianggap sama bila kata intinya (tanpa PT/CV/tanda baca) saling memuat. */
const nameKey = (value) => String(value || '').toLowerCase().replace(/\b(pt|cv|tbk)\b\.?/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const sameName = (a, b) => { const x = nameKey(a); const y = nameKey(b); return Boolean(x && y && (x.includes(y) || y.includes(x))); };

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
  const [form, setForm] = useState({ contract_number: '', contract_date: today(), start_date: firstOfNextMonth(), down_payment_amount: '', tenor_months: '36', interest_rate: '', interest_method: 'FLAT' });
  const [saving, setSaving] = useState(false);
  // PRD v1.1 #15: jadwal dari tabel angsuran leasing yang di-upload (xlsx).
  const [schedule, setSchedule] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [showSchedule, setShowSchedule] = useState(false);
  const fileRef = useRef(null);
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }));

  const purchase = detail.row;
  const offer = useMemo(() => (purchase?.vendor_offers || []).find((row) => Number(row.is_selected) === 1 || row.is_selected === true || Number(row.id) === Number(purchase?.selected_vendor_offer_id)) || null, [purchase]);
  const price = offer ? num(offer.total_amount) : 0;
  const dp = num(form.down_payment_amount);
  const principal = schedule ? num(schedule.principal_amount) : Math.max(0, price - dp);
  const maturity = addMonths(form.start_date, form.tenor_months);
  const preview = schedule
    ? { first: num(schedule.first_payment), totalInterest: num(schedule.total_interest) }
    : previewSchedule(principal, form.interest_rate, form.interest_method, form.tenor_months);

  const applySchedule = (block) => {
    setSchedule(block);
    setCandidates([]);
    const tablePrincipal = num(block.principal_amount);
    setForm((current) => ({
      ...current,
      contract_number: block.contract_number || current.contract_number,
      tenor_months: String(block.tenor_months),
      interest_rate: String(block.estimated_rate ?? ''),
      interest_method: 'CUSTOM_SCHEDULE',
      // DP = harga − pokok tabel, dibulatkan ke atas ke rupiah penuh (407.576.999,14 → 407.577.000).
      down_payment_amount: price > tablePrincipal ? String(ceilRupiah(price - tablePrincipal)) : '0'
    }));
    openNotification({ open: true, title: 'success', message: `Tabel angsuran ${block.contract_number || ''} diterapkan (${block.tenor_months} bulan).`, alert: { color: 'success' } });
  };

  const clearSchedule = () => {
    setSchedule(null);
    setShowSchedule(false);
    setForm((current) => ({ ...current, interest_method: 'FLAT' }));
  };

  const onUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const blocks = parseInstallmentWorkbook(XLSX, await file.arrayBuffer());
      const usable = blocks.filter((block) => !block.errors.length);
      if (!usable.length) {
        const reasons = blocks.flatMap((block) => block.errors).slice(0, 3).join('; ');
        openNotification({ open: true, title: 'error', message: `Tabel angsuran tidak dikenali. Format: No | Payment Amount | Interest | Principal | Principal Balance.${reasons ? ` (${reasons})` : ''}`, alert: { color: 'error' } });
        return;
      }
      // Urutkan: yang cocok dengan vendor pengajuan lebih dulu.
      const ranked = [...usable].sort((a, b) => Number(sameName(b.provider_name, offer?.vendor_name)) - Number(sameName(a.provider_name, offer?.vendor_name)));
      if (ranked.length === 1) applySchedule(ranked[0]);
      else setCandidates(ranked);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: `File tidak dapat dibaca: ${error.message}`, alert: { color: 'error' } });
    }
  };

  if (detail.loading) return <LoadingScreen fullScreen={false} message="Memuat pengajuan" />;
  if (detail.error || !purchase) return <ErrorScreen error={detail.error || { message: 'Pengajuan tidak ditemukan' }} variant="data" showDetails={false} />;

  const blockers = [];
  if (!detail.permissions.can_manage_contract) blockers.push('Anda tidak memiliki hak mengelola kontrak pembiayaan.');
  if (!FINANCED_TYPES.includes(purchase.financing_type)) blockers.push(`Skema ${humanize(purchase.financing_type)} tidak memerlukan kontrak pembiayaan.`);
  if (purchase.status !== 'PROCUREMENT' || !offer) blockers.push('Isi vendor & harga terlebih dahulu (tab Vendor & Harga).');
  if ((purchase.contracts || []).some((row) => row.status !== 'CANCELLED')) blockers.push('Pengajuan ini sudah memiliki kontrak.');

  const valid = !blockers.length && form.contract_number.trim() && form.contract_date && form.start_date && num(form.tenor_months) >= 1 && (schedule ? dp >= 0 : dp < price);
  const scheduleWarnings = [];
  if (schedule && offer?.vendor_name && schedule.provider_name && !sameName(schedule.provider_name, offer.vendor_name)) scheduleWarnings.push(`Nama leasing di tabel (${schedule.provider_name}) berbeda dengan vendor pengajuan (${offer.vendor_name}).`);
  if (schedule && Math.abs(principal + dp - price) >= 1) scheduleWarnings.push(`Pokok tabel + DP (${money(principal + dp)}) berbeda dari harga aset (${money(price)}). Selisih biasanya biaya asuransi/administrasi yang ikut dibiayai leasing — periksa DP.`);
  if (schedule && schedule.pattern === 'EMBEDDED') scheduleWarnings.push('Tabel tidak merinci bunga per bulan; total bunga dialokasikan proporsional terhadap angsuran. Bunga % adalah setara flat.');

  const submit = async (activate) => {
    setSaving(true);
    try {
      const payload = { ...form, pihak_pembiayaan_id: offer?.vendor_id, contract_number: form.contract_number.trim(), down_payment_amount: Math.max(0, dp).toFixed(2), interest_rate: num(form.interest_rate), tenor_months: Math.trunc(num(form.tenor_months)), activate };
      if (schedule) Object.assign(payload, { interest_method: 'CUSTOM_SCHEDULE', activate: true, installments: schedule.installments.map((row) => ({ principal_amount: row.principal_amount, interest_amount: row.interest_amount })) });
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

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Skema</Typography><Typography fontWeight={600}>{humanize(purchase.financing_type)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Kepemilikan</Typography><Typography fontWeight={600}>{humanize(purchase.ownership_scheme)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Harga aset (vendor)</Typography><Typography fontWeight={600}>{offer ? money(price) : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Nomor penawaran</Typography><Typography fontWeight={600}>{offer?.offer_number || '-'}</Typography></Grid>
          </Grid>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, borderStyle: 'dashed' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between">
            <Box>
              <Typography fontWeight={700}>Tabel angsuran dari leasing (opsional)</Typography>
              <Typography variant="body2" color="text.secondary">{schedule ? `${schedule.provider_name || '-'} · ${schedule.contract_number || '-'} · ${schedule.tenor_months} bulan · ${schedule.pattern === 'SPLIT' ? 'bunga dirinci' : 'bunga tergabung'}` : 'Upload .xlsx berkolom No | Payment Amount | Interest | Principal | Principal Balance — nomor kontrak, tenor, bunga, dan jadwal terisi otomatis.'}</Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <input ref={fileRef} type="file" hidden accept=".xlsx,.xls" onChange={onUpload} />
              <Button variant="outlined" startIcon={<DocumentUpload size={17} />} disabled={saving || Boolean(blockers.length)} onClick={() => fileRef.current?.click()}>{schedule ? 'Ganti tabel' : 'Upload tabel angsuran'}</Button>
              {schedule && <Button color="error" startIcon={<Trash size={17} />} onClick={clearSchedule}>Hapus</Button>}
            </Stack>
          </Stack>
          {scheduleWarnings.map((text) => <Alert key={text} severity="warning" sx={{ mt: 1.5 }}>{text}</Alert>)}
          {schedule && <Box mt={1.5}>
            <Button size="small" onClick={() => setShowSchedule((v) => !v)}>{showSchedule ? 'Sembunyikan jadwal' : `Lihat jadwal (${schedule.installments.length} baris)`}</Button>
            {showSchedule && <Box sx={{ maxHeight: 320, overflow: 'auto', mt: 1 }}>
              <Table size="small" stickyHeader>
                <TableHead><TableRow><TableCell>No</TableCell><TableCell>Jatuh tempo</TableCell><TableCell align="right">Angsuran</TableCell><TableCell align="right">Bunga</TableCell><TableCell align="right">Pokok</TableCell><TableCell align="right">Sisa pokok</TableCell></TableRow></TableHead>
                <TableBody>{schedule.installments.map((row) => <TableRow key={row.installment_number}><TableCell>{row.installment_number}</TableCell><TableCell>{addMonths(form.start_date, row.installment_number)}</TableCell><TableCell align="right">{money(row.total_due)}</TableCell><TableCell align="right">{money(row.interest_amount)}</TableCell><TableCell align="right">{money(row.principal_amount)}</TableCell><TableCell align="right">{money(row.balance_after)}</TableCell></TableRow>)}</TableBody>
              </Table>
            </Box>}
          </Box>}
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}><TextField fullWidth label="Pihak pembiayaan (= vendor pengajuan)" value={offer?.vendor_name || '-'} InputProps={{ readOnly: true }} helperText="Diubah lewat tab Vendor & Harga" /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth required label="Nomor kontrak" value={form.contract_number} onChange={set('contract_number')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Tanggal kontrak" InputLabelProps={{ shrink: true }} value={form.contract_date} onChange={set('contract_date')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Mulai angsuran" InputLabelProps={{ shrink: true }} value={form.start_date} onChange={set('start_date')} helperText="Angsuran ke-1 = 1 bulan setelah tanggal ini" /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="number" inputProps={{ min: 1, max: 240, readOnly: Boolean(schedule) }} label="Tenor (bulan)" value={form.tenor_months} onChange={set('tenor_months')} helperText={schedule ? 'Dari tabel leasing' : ' '} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Uang muka / DP (Rp)" value={form.down_payment_amount} onChange={set('down_payment_amount')} error={!schedule && dp >= price && price > 0} helperText={!schedule && dp >= price && price > 0 ? 'DP harus lebih kecil dari harga aset' : ' '} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label={schedule ? 'Bunga (% per tahun, estimasi)' : 'Bunga (% per tahun)'} value={form.interest_rate} onChange={set('interest_rate')} helperText={schedule ? 'Informasi; jadwal mengikuti tabel' : ' '} /></Grid>
          <Grid item xs={6} md={3}>
            <TextField select fullWidth label="Metode bunga" value={form.interest_method} onChange={set('interest_method')} disabled={Boolean(schedule)}>
              {(schedule ? ['CUSTOM_SCHEDULE'] : INTEREST_METHODS).map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
            </TextField>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Pokok pembiayaan</Typography><Typography fontWeight={700}>{money(principal)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Jatuh tempo kontrak</Typography><Typography fontWeight={700}>{maturity || '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">{schedule ? 'Angsuran ke-1 (tabel)' : 'Perkiraan angsuran ke-1'}</Typography><Typography fontWeight={700}>{preview ? money(preview.first) : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">{schedule ? 'Total bunga (tabel)' : 'Perkiraan total bunga'}</Typography><Typography fontWeight={700}>{preview ? money(preview.totalInterest) : '-'}</Typography></Grid>
          </Grid>
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>{schedule ? 'Jadwal mengikuti tabel leasing yang di-upload; jatuh tempo = tanggal mulai + i bulan.' : 'Perkiraan; jadwal final dihitung server saat kontrak diaktifkan.'} Akun hutang & bunga ditentukan akuntansi (mkgkeu).</Typography>
        </Paper>

        <Divider />
        <Box display="flex" justifyContent="flex-end" gap={1} flexWrap="wrap">
          <Button component={Link} href={`/asset-purchases/${purchaseId}`} disabled={saving}>Batal</Button>
          <Button variant="outlined" disabled={saving || !valid || Boolean(schedule)} onClick={() => submit(false)} title={schedule ? 'Tabel upload langsung diaktifkan' : undefined}>Simpan draft</Button>
          <Button variant="contained" disabled={saving || !valid} onClick={() => submit(true)}>{saving ? 'Menyimpan...' : 'Simpan & aktifkan'}</Button>
        </Box>
      </Stack>
    </MainCard>
    <Dialog open={candidates.length > 0} onClose={() => setCandidates([])} fullWidth maxWidth="md">
      <DialogTitle>Pilih kontrak dari tabel angsuran</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={1.5}>File berisi {candidates.length} kontrak. Pilih kontrak untuk pengajuan ini{offer?.vendor_name ? ` (vendor: ${offer.vendor_name})` : ''}.</Typography>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead><TableRow><TableCell>Leasing</TableCell><TableCell>No. kontrak</TableCell><TableCell align="right">Tenor</TableCell><TableCell align="right">Pokok</TableCell><TableCell align="right">Total bunga</TableCell><TableCell align="right">Angsuran-1</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>{candidates.map((block, index) => <TableRow key={`${block.sheet}-${block.contract_number}-${index}`} hover>
              <TableCell>{block.provider_name || '-'}{sameName(block.provider_name, offer?.vendor_name) ? <Chip size="small" color="success" label="cocok vendor" sx={{ ml: 1 }} /> : null}</TableCell>
              <TableCell>{block.contract_number || '-'}</TableCell>
              <TableCell align="right">{block.tenor_months}</TableCell>
              <TableCell align="right">{money(block.principal_amount)}</TableCell>
              <TableCell align="right">{money(block.total_interest)}</TableCell>
              <TableCell align="right">{money(block.first_payment)}</TableCell>
              <TableCell><Button size="small" variant="contained" onClick={() => applySchedule(block)}>Pakai</Button></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </Box>
      </DialogContent>
      <DialogActions><Button onClick={() => setCandidates([])}>Batal</Button></DialogActions>
    </Dialog>
  </>;
}
