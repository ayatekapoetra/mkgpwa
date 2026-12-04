'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { openNotification } from 'api/notification';
import { errorMessage, fetchAddressOptions, fetchSupplierOptions, fieldErrors, getActivePricePeriod, getPo, previewPoPrice, revisePo, savePo, submitPo, usePoAccess } from 'api/fuel-management';
import {
  EMPTY_PO_FORM,
  formatMoney2,
  formatNumber,
  formatRp,
  numToInput,
  parseDecimal,
  periodLabel,
  poFromRow,
  priceOverridden,
  rincianRows,
  toPoPayload,
  validatePoForm,
  addressLabel
} from './utils';

const FAB_SAFE_PX = 80;
const LIST_PATH = '/fuel-management/purchase-orders';
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const supplierLabel = (o) => (o ? `${o.kode ? `${o.kode} — ` : ''}${o.nama || ''}` : '');
const topLabel = (s) => (s ? (Number(s.tempo_hari) > 0 ? `Tempo ${formatNumber(s.tempo_hari, 0)} hari` : 'Cash (tempo 0 hari)') : '-');

function RincianPanel({ preview, loading, error, qty, profile }) {
  const rows = rincianRows(preview?.komponen, preview?.profile || profile);
  return (
    <MainCard title="Rincian harga per liter" secondary={null} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
        Elemen mengikuti pengaturan supplier di Master
      </Typography>
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {error}
        </Alert>
      )}
      {!preview && !loading && !error && <Typography color="text.secondary">Pilih supplier dan isi harga dasar & qty untuk melihat rincian.</Typography>}
      {preview && (
        <Stack spacing={0.75} aria-live="polite">
          {rows.map((r) => (
            <Stack key={r.key} direction="row" justifyContent="space-between">
              <Typography variant="body2">{r.label}</Typography>
              <Typography variant="body2">{r.value === null ? '-' : formatMoney2(r.value)}</Typography>
            </Stack>
          ))}
          <Divider sx={{ my: 1 }} />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="subtitle2">Harga satuan / L</Typography>
            <Typography variant="subtitle2">{formatMoney2(preview.harga_satuan)}</Typography>
          </Stack>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="subtitle2">Total per L (+ OAT)</Typography>
            <Typography variant="subtitle2">{formatMoney2(preview.total_per_liter)}</Typography>
          </Stack>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="subtitle1">Total {formatNumber(qty, 0)} L</Typography>
            <Typography variant="subtitle1">{formatRp(preview.total, 0)}</Typography>
          </Stack>
        </Stack>
      )}
    </MainCard>
  );
}

// Form PO: dipakai halaman Buat (id kosong) dan Edit/Revisi (id ada) dengan layout sama.
export default function PurchaseOrderForm({ id }) {
  const router = useRouter();
  const { poAccess, poAccessLoading } = usePoAccess();
  const [values, setValues] = useState(EMPTY_PO_FORM());
  const [errors, setErrors] = useState({});
  const [po, setPo] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState('');
  const [suppliers, setSuppliers] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [optError, setOptError] = useState('');
  const [period, setPeriod] = useState(null);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const autoFill = useRef(true); // isi harga dari periode hanya saat supplier/tanggal berubah (bukan saat memuat PO)

  const isRevise = !!id && String(po?.status || '').toUpperCase() === 'DISETUJUI';
  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  // Opsi supplier & alamat.
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchSupplierOptions(), fetchAddressOptions()])
      .then(([s, a]) => {
        if (cancelled) return;
        setSuppliers(s);
        setAddresses(a);
        if (!id && a.length === 1) setValues((v) => (v.address ? v : { ...v, address: a[0] }));
      })
      .catch(() => !cancelled && setOptError('Gagal memuat daftar supplier / alamat kirim'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    try {
      const rows = await getPo(id);
      const data = rows?.po || rows;
      setPo(data);
      autoFill.current = false;
      setValues(poFromRow(data, suppliers, addresses));
      setPeriod(data?.snapshot_periode || null);
    } catch (err) {
      setLoadError(errorMessage(err, 'Gagal memuat PO'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const pemasokId = values.pemasok?.pemasok_id ?? values.pemasok?.id;

  // Harga periode aktif saat supplier / tanggal PO berubah.
  useEffect(() => {
    if (!pemasokId || !values.tanggal_po) {
      setPeriod(null);
      return undefined;
    }
    let cancelled = false;
    setPeriodLoading(true);
    getActivePricePeriod(pemasokId, values.tanggal_po)
      .then((p) => {
        if (cancelled) return;
        setPeriod(p);
        if (autoFill.current && p) {
          setValues((v) => ({ ...v, price_period_id: p.id, harga_dasar: numToInput(p.harga_dasar), oat: numToInput(p.oat ?? 0) }));
        } else if (autoFill.current) {
          setValues((v) => ({ ...v, price_period_id: null }));
        }
        autoFill.current = true;
      })
      .catch(() => !cancelled && setPeriod(null))
      .finally(() => !cancelled && setPeriodLoading(false));
    return () => {
      cancelled = true;
    };
  }, [pemasokId, values.tanggal_po]);

  // Rincian per liter (debounce).
  const hd = parseDecimal(values.harga_dasar);
  const qty = parseDecimal(values.qty_liter);
  const oat = String(values.oat ?? '').trim() === '' ? 0 : parseDecimal(values.oat);
  const previewKey = useDebouncedValue(`${pemasokId}|${values.tanggal_po}|${qty}|${hd}|${oat}`, 400);
  useEffect(() => {
    if (!pemasokId || Number.isNaN(hd) || hd <= 0 || Number.isNaN(qty) || qty <= 0 || Number.isNaN(oat)) {
      setPreview(null);
      setPreviewError('');
      return undefined;
    }
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError('');
    previewPoPrice({ pemasok_id: pemasokId, tanggal_po: values.tanggal_po, qty_liter: qty, harga_dasar: hd, oat })
      .then((r) => !cancelled && setPreview(r))
      .catch((err) => {
        if (cancelled) return;
        setPreview(null);
        setPreviewError(errorMessage(err, 'Gagal menghitung rincian harga'));
      })
      .finally(() => !cancelled && setPreviewLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey]);

  // Pulihkan objek supplier/alamat dari opsi setelah daftar termuat (saat edit).
  useEffect(() => {
    if (!po || !suppliers.length) return;
    setValues((v) => {
      const s = suppliers.find((x) => String(x.pemasok_id ?? x.id) === String(po.pemasok_id));
      const a = addresses.find((x) => String(x.id) === String(po.address_id));
      return { ...v, pemasok: s || v.pemasok, address: a || v.address };
    });
  }, [po, suppliers, addresses]);

  const override = useMemo(() => priceOverridden(values, period), [values, period]);

  const save = async (submit) => {
    const found = validatePoForm(values, { revise: isRevise });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      let savedId = id;
      if (isRevise) {
        await revisePo(id, toPoPayload(values, { revise: true }));
      } else {
        const res = await savePo(id, toPoPayload(values));
        savedId = id || res?.rows?.id || res?.rows?.po?.id || res?.id;
        if (submit) {
          try {
            await submitPo(savedId);
          } catch (err) {
            // Draft sudah tersimpan; jangan buat draft ganda saat user mengulang — arahkan ke detail.
            notify('warning', `Draft tersimpan, tetapi pengajuan gagal: ${errorMessage(err, 'Gagal mengajukan PO')}`);
            router.push(savedId ? `${LIST_PATH}/${savedId}` : LIST_PATH);
            return;
          }
        }
      }
      notify('success', isRevise ? 'Revisi diajukan, menunggu persetujuan.' : submit ? 'PO diajukan untuk persetujuan.' : 'Draft PO disimpan.');
      router.push(savedId ? `${LIST_PATH}/${savedId}` : LIST_PATH);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(errorMessage(err, 'Gagal menyimpan PO'));
    } finally {
      setSaving(false);
    }
  };

  const text = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  if (!poAccessLoading && poAccess && !(id ? poAccess.update : poAccess.insert)) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin {id ? 'mengubah' : 'membuat'} Purchase Order Solar.</Alert>
      </MainCard>
    );
  }

  const title = !id ? 'Buat Purchase Order Solar' : isRevise ? `Revisi PO ${po?.nomor || ''}` : `Edit PO ${po?.nomor || '(draft)'}`;
  const noPeriod = !!pemasokId && !periodLoading && !period;

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {loading && <LinearProgress sx={{ mb: 2 }} />}
      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Coba lagi</Button>}>
          {loadError}
        </Alert>
      )}
      {!loading && !loadError && (
        <Grid container spacing={2}>
          <Grid item xs={12} lg={8}>
            <MainCard>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                }}
              >
                {optError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {optError}
                  </Alert>
                )}
                {formError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {formError}
                  </Alert>
                )}
                {isRevise && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    PO ini sudah disetujui. Perubahan diajukan sebagai Rev. {(Number(po?.revisi_ke) || 0) + 1}; PDF tetap versi yang disetujui sampai revisi disetujui.
                  </Alert>
                )}
                <Grid container spacing={1}>
                  <Grid item xs={12} md={4}>
                    <TextField fullWidth size="small" label="Nomor PO" value={po?.nomor || 'Otomatis saat diajukan'} InputProps={{ readOnly: true }} helperText=" " />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    {text('tanggal_po', 'Tanggal PO *', { type: 'date', InputLabelProps: { shrink: true } })}
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField fullWidth size="small" label="Dibuat oleh" value={po?.createdby_nama || 'Otomatis (user login)'} InputProps={{ readOnly: true }} helperText=" " />
                  </Grid>
                  <Grid item xs={12} md={8}>
                    <Autocomplete
                      size="small"
                      options={suppliers}
                      value={values.pemasok}
                      onChange={(_, v) => set('pemasok', v)}
                      getOptionLabel={supplierLabel}
                      isOptionEqualToValue={(a, b) => String(a.pemasok_id ?? a.id) === String(b.pemasok_id ?? b.id)}
                      renderInput={(p) => <TextField {...p} label="Supplier BBM *" error={!!errors.pemasok} helperText={errors.pemasok || ' '} />}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField fullWidth size="small" label="TOP" value={topLabel(values.pemasok)} InputProps={{ readOnly: true }} helperText=" " />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    {text('nama_barang', 'Nama barang *')}
                  </Grid>
                  <Grid item xs={6} md={3}>
                    {text('qty_liter', 'Qty (liter) *', { inputProps: { inputMode: 'decimal' } })}
                  </Grid>
                  <Grid item xs={6} md={3}>
                    {text('tanggal_kirim', 'Tanggal kirim *', { type: 'date', InputLabelProps: { shrink: true } })}
                  </Grid>
                  <Grid item xs={12}>
                    <Autocomplete
                      size="small"
                      options={addresses}
                      value={values.address}
                      onChange={(_, v) => set('address', v)}
                      getOptionLabel={addressLabel}
                      isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                      renderInput={(p) => <TextField {...p} label="Alamat kirim *" error={!!errors.address} helperText={errors.address || ' '} />}
                    />
                  </Grid>
                </Grid>

                <Typography variant="subtitle1" sx={{ mt: 1, mb: 1 }}>
                  Harga periode
                </Typography>
                {periodLoading && <LinearProgress sx={{ mb: 1 }} />}
                {period && (
                  <Alert severity="info" sx={{ mb: 1.5 }}>
                    Periode berlaku: {periodLabel(period)} (diambil otomatis, boleh diubah)
                  </Alert>
                )}
                {noPeriod && (
                  <Alert severity="warning" sx={{ mb: 1.5 }}>
                    Belum ada harga periode untuk supplier dan tanggal ini — isi harga dasar & OAT secara manual.
                  </Alert>
                )}
                <Grid container spacing={1}>
                  <Grid item xs={12} md={6}>
                    {text('harga_dasar', 'Harga dasar (Rp/L) *', {
                      inputProps: { inputMode: 'decimal' },
                      helperText: errors.harga_dasar || (override.harga_dasar ? 'diubah dari harga periode' : ' '),
                      FormHelperTextProps: { sx: override.harga_dasar && !errors.harga_dasar ? { color: 'warning.main' } : undefined }
                    })}
                  </Grid>
                  <Grid item xs={12} md={6}>
                    {text('oat', 'OAT / biaya angkut (Rp/L)', {
                      inputProps: { inputMode: 'decimal' },
                      helperText: errors.oat || (override.oat ? 'diubah dari harga periode' : ' '),
                      FormHelperTextProps: { sx: override.oat && !errors.oat ? { color: 'warning.main' } : undefined }
                    })}
                  </Grid>
                  <Grid item xs={12}>
                    {text('catatan', 'Catatan', { multiline: true, minRows: 2 })}
                  </Grid>
                  {isRevise && (
                    <Grid item xs={12}>
                      {text('alasan_revisi', 'Alasan revisi *', { multiline: true, minRows: 2 })}
                    </Grid>
                  )}
                </Grid>

                <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 2 }}>
                  <Button onClick={() => router.push(id ? `${LIST_PATH}/${id}` : LIST_PATH)} disabled={saving}>
                    Batal
                  </Button>
                  {!isRevise && (
                    <Button variant="outlined" color="secondary" onClick={() => save(false)} disabled={saving}>
                      {saving ? 'Menyimpan…' : 'Simpan Draft'}
                    </Button>
                  )}
                  <Button variant="contained" onClick={() => save(true)} disabled={saving}>
                    {saving ? 'Memproses…' : isRevise ? 'Ajukan Revisi' : 'Ajukan'}
                  </Button>
                </Stack>
              </form>
            </MainCard>
          </Grid>
          <Grid item xs={12} lg={4}>
            <RincianPanel preview={preview} loading={previewLoading} error={previewError} qty={qty} profile={po?.snapshot_profil} />
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
