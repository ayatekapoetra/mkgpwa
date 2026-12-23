'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Chip, Divider, Grid, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';

import { assetEndpoints, assetMutation, getAssetErrorMessage, useAssetPurchase } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import OptionBisnisUnit from 'components/OptionBisnisUnit';
import OptionCabang from 'components/OptionCabang';
import { APP_DEFAULT_PATH } from 'config';
import { humanize, money } from './presentation';

const today = () => new Date().toISOString().slice(0, 10);
const int = (value) => { const n = parseInt(String(value ?? ''), 10); return Number.isFinite(n) ? n : 0; };
const num = (value) => { const n = Number(value); return Number.isFinite(n) ? n : 0; };

/** Sama dengan AssetPurchasePolicy.RECEIVABLE_PURCHASE_STATUSES (backend). */
const RECEIVABLE_STATUSES = ['PROCUREMENT', 'CONTRACTED', 'ACCEPTED'];
const COUNTED_RECEIPTS = ['ACCEPTED', 'PARTIALLY_ACCEPTED'];
const INSPECTION_RESULTS = [
  ['PASSED', 'Lulus — semua sesuai'],
  ['PASSED_WITH_CONDITIONS', 'Lulus dengan catatan'],
  ['FAILED', 'Tidak lulus — barang ditolak'],
  ['NOT_APPLICABLE', 'Tidak diperiksa']
];

const GUIDE = {
  item: { title: '1. Barang yang diterima', items: [['Item', 'Barang pada pengajuan yang datang. Sisa = jumlah dipesan − yang sudah diterima layak sebelumnya.'], ['Penerimaan bertahap', 'Barang boleh datang sebagian (mis. 1 dari 3 unit). Catat setiap kedatangan sebagai penerimaan terpisah.']] },
  document: { title: '2. Dokumen serah terima', items: [['Nomor penerimaan', 'Kosongkan untuk nomor otomatis (TRM/tahun/bulan/urut).'], ['Tanggal terima', 'Tanggal barang tiba. Dipakai sebagai tanggal diterima pada unit aset.'], ['BAST', 'Nomor & tanggal Berita Acara Serah Terima dari vendor/dealer (bila ada).']] },
  inspection: { title: '3. Jumlah & pemeriksaan', items: [['Jumlah diterima', 'Jumlah fisik yang datang.'], ['Hasil pemeriksaan', 'Kondisi barang saat diperiksa. "Tidak lulus" = semua barang ditolak/dikembalikan.'], ['Jumlah layak', 'Barang yang diterima dalam kondisi baik. Hanya jumlah ini yang dibentuk menjadi unit aset; selisihnya tercatat ditolak.']] },
  location: { title: '4. Lokasi aset', items: [['Bisnis & cabang', 'Tempat aset ditempatkan/digunakan. Bawaan = bisnis & cabang pemohon.'], ['Catatan', 'Kondisi, kelengkapan (kunci, STNK, buku manual), atau alasan penolakan.']] }
};

function Section({ id, title, active, onFocus, children }) {
  return <Paper variant="outlined" onFocusCapture={() => onFocus(id)} onMouseDown={() => onFocus(id)} sx={{ p: 2.5, borderColor: active ? 'primary.main' : 'divider' }}>
    <Typography variant="h5">{title}</Typography>
    <Divider sx={{ my: 2 }} />
    {children}
  </Paper>;
}

function GuidePanel({ active, outcome }) {
  return <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5">Tentang penerimaan aset</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Mencatat barang yang <b>benar-benar datang</b> dari vendor. Dari penerimaan ini sistem membentuk <b>unit aset</b> (satu baris per unit) yang nanti dikapitalisasi menjadi aset tetap oleh akuntansi.
      </Typography>
      <Divider sx={{ my: 1.5 }} />
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Petunjuk pengisian</Typography>
      <Stack spacing={1.25}>
        {Object.entries(GUIDE).map(([key, guide]) => {
          const current = key === active;
          return <Box key={key} sx={{ p: 1.25, borderRadius: 1, border: '1px solid', borderColor: current ? 'primary.main' : 'divider', bgcolor: current ? 'primary.lighter' : 'transparent' }}>
            <Typography variant="subtitle2" color={current ? 'primary.main' : 'text.primary'}>{guide.title}</Typography>
            {current
              ? <Stack spacing={0.75} sx={{ mt: 0.75 }}>{guide.items.map(([label, text]) => <Box key={label}><Typography variant="caption" fontWeight={700} component="div">{label}</Typography><Typography variant="caption" color="text.secondary" component="div">{text}</Typography></Box>)}</Stack>
              : <Typography variant="caption" color="text.secondary" component="div">{guide.items.map(([label]) => label).join(' · ')}</Typography>}
          </Box>;
        })}
      </Stack>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5">Setelah disimpan</Typography>
      <Divider sx={{ my: 1.5 }} />
      <Stack spacing={1}>
        {outcome.map((text) => <Typography key={text} variant="body2" color="text.secondary">• {text}</Typography>)}
      </Stack>
      <Alert severity="info" sx={{ mt: 1.5 }}>Penerimaan <b>tidak membuat jurnal</b>. Akuntansi (mkgkeu) mencatatnya sebagai informasi; jurnal aset tetap dibuat saat kapitalisasi.</Alert>
    </Paper>
  </Stack>;
}

/**
 * PRD Pembelian Aset v1.1 — form Penerimaan Aset (POST /asset-purchases/:id/receipts).
 * Item, sisa, lokasi bawaan, dan pratinjau unit aset diturunkan dari detail pengajuan.
 */
export default function AssetReceiptForm({ purchaseId }) {
  const router = useRouter();
  const detail = useAssetPurchase(purchaseId);
  const purchase = detail.row;
  const [active, setActive] = useState('item');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    purchase_item_id: '', receipt_number: '', receipt_date: today(), handover_number: '', handover_date: '',
    quantity_received: '', inspection_result: 'PASSED', quantity_accepted: '', location_business_id: '', location_branch_id: '', notes: ''
  });
  const acceptedTouched = useRef(false);
  const initialised = useRef(false);

  const items = useMemo(() => (purchase?.items || []).filter((row) => row.status !== 'CANCELLED' && !row.deleted_at), [purchase]);
  const receivedOf = (itemId) => (purchase?.receipts || [])
    .filter((row) => Number(row.purchase_item_id) === Number(itemId) && COUNTED_RECEIPTS.includes(row.status))
    .reduce((sum, row) => sum + num(row.quantity_accepted), 0);
  const remainingOf = (item) => Math.max(0, int(item.quantity) - receivedOf(item.id));
  const item = items.find((row) => String(row.id) === String(form.purchase_item_id)) || null;
  const remaining = item ? remainingOf(item) : 0;

  // Isian awal: item pertama yang masih bersisa, jumlah = sisa, lokasi = bisnis & cabang pemohon.
  useEffect(() => {
    if (!purchase || initialised.current) return;
    initialised.current = true;
    const first = items.find((row) => remainingOf(row) > 0) || items[0];
    const qty = first ? String(remainingOf(first)) : '';
    setForm((prev) => ({
      ...prev,
      purchase_item_id: first ? String(first.id) : '',
      quantity_received: qty,
      quantity_accepted: qty,
      location_business_id: purchase.requesting_business_id ? String(purchase.requesting_business_id) : '',
      location_branch_id: purchase.requesting_branch_id ? String(purchase.requesting_branch_id) : ''
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase]);

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const setFieldValue = (name, value) => setForm((prev) => ({ ...prev, [name]: value, ...(name === 'location_business_id' ? { location_branch_id: '' } : {}) }));
  const chooseItem = (value) => {
    const row = items.find((i) => String(i.id) === String(value));
    const qty = row ? String(remainingOf(row)) : '';
    acceptedTouched.current = false;
    setForm((prev) => ({ ...prev, purchase_item_id: String(value), quantity_received: qty, quantity_accepted: prev.inspection_result === 'FAILED' ? '0' : qty }));
  };
  const changeReceived = (value) => setForm((prev) => ({ ...prev, quantity_received: value, quantity_accepted: prev.inspection_result === 'FAILED' ? '0' : (acceptedTouched.current ? prev.quantity_accepted : value) }));
  const changeInspection = (value) => setForm((prev) => ({ ...prev, inspection_result: value, quantity_accepted: value === 'FAILED' ? '0' : (prev.inspection_result === 'FAILED' ? prev.quantity_received : prev.quantity_accepted) }));

  if (detail.loading) return <LoadingScreen fullScreen={false} message="Memuat pengajuan" />;
  if (detail.error || !purchase) return <ErrorScreen error={detail.error || { message: 'Pengajuan tidak ditemukan' }} variant="data" showDetails={false} />;

  const received = int(form.quantity_received);
  const accepted = form.inspection_result === 'FAILED' ? 0 : int(form.quantity_accepted);
  const rejected = Math.max(0, received - accepted);
  const totalRemaining = items.reduce((sum, row) => sum + remainingOf(row), 0);
  const completesPurchase = item && accepted >= remaining && totalRemaining - accepted <= 0;

  // Perkiraan harga perolehan kandidat per unit (sama dengan server: penawaran terpilih tanpa PPN ÷ total quantity).
  const offer = (purchase.vendor_offers || []).find((row) => !row.deleted_at && (Number(row.is_selected) === 1 || Number(row.id) === Number(purchase.selected_vendor_offer_id)));
  const costBase = offer ? num(offer.gross_amount) - num(offer.discount_amount) + num(offer.other_cost_amount) : num(purchase.approved_amount || purchase.estimated_amount);
  const totalQty = items.reduce((sum, row) => sum + int(row.quantity), 0);
  const unitCost = totalQty ? costBase / totalQty : 0;

  const blockers = [];
  if (!detail.permissions.can_receive) blockers.push('Anda tidak memiliki hak penerimaan aset (receive).');
  if (!RECEIVABLE_STATUSES.includes(purchase.status)) blockers.push(`Penerimaan baru bisa dicatat setelah vendor ditetapkan (status Pengadaan/Terkontrak). Status saat ini: ${humanize(purchase.status)}.`);
  if (items.length && !totalRemaining) blockers.push('Semua barang pada pengajuan ini sudah diterima lengkap.');

  const issues = [];
  if (!item) issues.push('Pilih item yang diterima.');
  if (!form.receipt_date) issues.push('Isi tanggal terima.');
  if (received <= 0) issues.push('Jumlah diterima minimal 1.');
  if (accepted > received) issues.push('Jumlah layak tidak boleh melebihi jumlah diterima.');
  if (item && accepted > remaining) issues.push(`Jumlah layak melebihi sisa item (${remaining}).`);
  if (item?.requires_inspection && !['PASSED', 'PASSED_WITH_CONDITIONS'].includes(form.inspection_result)) issues.push('Item ini wajib lulus pemeriksaan sebelum diterima.');
  if (!form.location_business_id) issues.push('Pilih bisnis lokasi aset.');
  if (rejected > 0 && !form.notes.trim()) issues.push('Isi catatan alasan barang ditolak.');
  if (form.handover_date && !form.handover_number.trim()) issues.push('Isi nomor BAST bila tanggal BAST diisi.');

  const outcome = [
    accepted > 0 ? `${accepted} unit aset dibentuk dari "${item?.description || '-'}" (tab Unit Aset), harga perolehan kandidat ± ${money(unitCost)}/unit — dapat dikoreksi.` : 'Tidak ada unit aset dibentuk (tidak ada barang layak).',
    rejected > 0 ? `${rejected} barang tercatat ditolak.` : null,
    purchase.ownership_scheme === 'SGU' ? 'Kepemilikan unit: milik leasing (SGU) sampai transfer kepemilikan setelah lunas.' : 'Kepemilikan unit: milik perusahaan.',
    completesPurchase ? 'Semua barang lengkap → status pengajuan menjadi Diterima; lanjutkan ke Siap Kapitalisasi.' : `Status pengajuan tetap ${humanize(purchase.status)}; sisa barang setelah ini: ${Math.max(0, totalRemaining - accepted)}.`
  ].filter(Boolean);

  const submit = async () => {
    setSaving(true);
    try {
      await assetMutation('post', `${assetEndpoints.purchase(purchaseId)}/receipts`, {
        purchase_item_id: Number(form.purchase_item_id),
        receipt_number: form.receipt_number.trim() || null,
        receipt_date: form.receipt_date,
        handover_number: form.handover_number.trim() || null,
        handover_date: form.handover_date || null,
        quantity_received: received,
        quantity_accepted: accepted,
        inspection_result: form.inspection_result,
        location_business_id: Number(form.location_business_id),
        location_branch_id: form.location_branch_id ? Number(form.location_branch_id) : null,
        notes: form.notes.trim() || null
      });
      openNotification({ open: true, title: 'success', message: `Penerimaan tersimpan — ${accepted} unit aset dibentuk.`, alert: { color: 'success' } });
      router.push(`/asset-purchases/${purchaseId}/receipts`);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Penerimaan gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  const disabled = blockers.length > 0 || saving;

  return <>
    <Breadcrumbs custom heading="Penerimaan Aset" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Pembelian Aset', to: '/asset-purchases' }, { title: purchase.document_number || purchaseId, to: `/asset-purchases/${purchaseId}` }, { title: 'Penerimaan' }]} />
    <MainCard title={`Penerimaan aset — ${purchase.document_number || ''}`}>
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Stack spacing={2}>
            {blockers.map((text) => <Alert key={text} severity="warning">{text}</Alert>)}

            <Section id="item" title="1. Barang yang diterima" active={active === 'item'} onFocus={setActive}>
              <Stack spacing={2}>
                <TextField select fullWidth required label="Item pengajuan" value={form.purchase_item_id} disabled={disabled} onChange={(e) => chooseItem(e.target.value)}>
                  {items.map((row) => {
                    const left = remainingOf(row);
                    return <MenuItem key={row.id} value={String(row.id)} disabled={!left}>{row.description} — dipesan {int(row.quantity)}, sisa {left}{row.asset_condition ? ` · ${humanize(row.asset_condition)}` : ''}</MenuItem>;
                  })}
                </TextField>
                {item && <Stack direction="row" gap={1} flexWrap="wrap">
                  <Chip size="small" label={`Dipesan: ${int(item.quantity)}`} />
                  <Chip size="small" label={`Sudah diterima: ${receivedOf(item.id)}`} />
                  <Chip size="small" color={remaining ? 'primary' : 'default'} label={`Sisa: ${remaining}`} />
                  {item.requires_inspection ? <Chip size="small" color="warning" label="Wajib lulus pemeriksaan" /> : null}
                  {offer?.vendor_name && <Chip size="small" variant="outlined" label={`Vendor: ${offer.vendor_name}`} />}
                </Stack>}
              </Stack>
            </Section>

            <Section id="document" title="2. Dokumen serah terima" active={active === 'document'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}><TextField fullWidth label="Nomor penerimaan" placeholder="Kosongkan = otomatis" value={form.receipt_number} disabled={disabled} onChange={(e) => set('receipt_number', e.target.value)} /></Grid>
                <Grid item xs={12} md={6}><TextField fullWidth required type="date" label="Tanggal terima" InputLabelProps={{ shrink: true }} value={form.receipt_date} disabled={disabled} onChange={(e) => set('receipt_date', e.target.value)} /></Grid>
                <Grid item xs={12} md={6}><TextField fullWidth label="Nomor BAST" value={form.handover_number} disabled={disabled} onChange={(e) => set('handover_number', e.target.value)} helperText="Berita Acara Serah Terima (bila ada)" /></Grid>
                <Grid item xs={12} md={6}><TextField fullWidth type="date" label="Tanggal BAST" InputLabelProps={{ shrink: true }} value={form.handover_date} disabled={disabled} onChange={(e) => set('handover_date', e.target.value)} /></Grid>
              </Grid>
            </Section>

            <Section id="inspection" title="3. Jumlah & pemeriksaan" active={active === 'inspection'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={6} md={3}><TextField fullWidth required type="number" inputProps={{ min: 1, max: remaining || undefined }} label="Jumlah diterima" value={form.quantity_received} disabled={disabled} onChange={(e) => changeReceived(e.target.value)} /></Grid>
                <Grid item xs={12} md={5}>
                  <TextField select fullWidth required label="Hasil pemeriksaan" value={form.inspection_result} disabled={disabled} onChange={(e) => changeInspection(e.target.value)}>
                    {INSPECTION_RESULTS.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={6} md={2}><TextField fullWidth required type="number" inputProps={{ min: 0, max: received }} label="Jumlah layak" value={form.inspection_result === 'FAILED' ? '0' : form.quantity_accepted} disabled={disabled || form.inspection_result === 'FAILED'} onChange={(e) => { acceptedTouched.current = true; set('quantity_accepted', e.target.value); }} /></Grid>
                <Grid item xs={6} md={2}><TextField fullWidth label="Ditolak" value={rejected} InputProps={{ readOnly: true }} /></Grid>
              </Grid>
            </Section>

            <Section id="location" title="4. Lokasi aset" active={active === 'location'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}><OptionBisnisUnit value={form.location_business_id} name="location_business_id" label="Bisnis lokasi" setFieldValue={setFieldValue} disabled={disabled} /></Grid>
                <Grid item xs={12} md={6}><OptionCabang value={form.location_branch_id} bisnisId={form.location_business_id} name="location_branch_id" label="Cabang lokasi" setFieldValue={setFieldValue} disabled={disabled || !form.location_business_id} /></Grid>
                <Grid item xs={12}><TextField fullWidth multiline minRows={2} label={rejected > 0 ? 'Catatan (wajib: alasan ditolak)' : 'Catatan'} value={form.notes} disabled={disabled} onChange={(e) => set('notes', e.target.value)} placeholder="Kondisi, kelengkapan (kunci, STNK, buku manual), dll." /></Grid>
              </Grid>
            </Section>

            {!blockers.length && issues.length > 0 && <Alert severity="warning"><Typography variant="subtitle2">Belum bisa disimpan:</Typography><Box component="ul" sx={{ m: 0, pl: 2.5 }}>{issues.map((text) => <li key={text}><Typography variant="body2">{text}</Typography></li>)}</Box></Alert>}
            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1}>
              <Button component={Link} href={`/asset-purchases/${purchaseId}/receipts`} disabled={saving}>Batal</Button>
              <Button variant="contained" disabled={disabled || issues.length > 0} onClick={submit}>{saving ? 'Menyimpan...' : 'Simpan penerimaan'}</Button>
            </Stack>
          </Stack>
        </Grid>
        <Grid item xs={12} lg={4}><GuidePanel active={active} outcome={outcome} /></Grid>
      </Grid>
    </MainCard>
  </>;
}
