'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { openNotification } from 'api/notification';
import {
  errorMessage,
  fetchReceiptAttachmentBlob,
  fetchReceivablePos,
  fetchTankOptions,
  fetchTransportirOptions,
  fieldErrors,
  getReceipt,
  listReceiptAttachments,
  previewReceipt,
  saveReceipt,
  submitReceipt,
  uploadReceiptAttachment,
  deleteReceiptAttachment,
  useReceiptAccess
} from 'api/fuel-management';
import { AttachButton, AttachmentChips, openAttachment } from '../purchase-orders/PoAttachments';
import { addPickedFiles, normalizeAttachmentList, runUploadQueue, savedToItem, uploadable } from '../purchase-orders/attachments';
import {
  EMPTY_RECEIPT_FORM,
  RECEIPT_LIST_PATH,
  canPreview,
  fmtL,
  formatNumber,
  formatSelisih,
  normalizePreview,
  parseDecimal,
  normalizeReceiptDetail,
  normalizeReceivable,
  poInfoText,
  poOptionLabel,
  receiptToForm,
  selisihColor,
  tankInfo,
  toPreviewPayload,
  toReceiptPayload,
  validateReceiptForm
} from './utils';

const FAB_SAFE_PX = 80;
// HP: tombol aksi lebar penuh & mudah disentuh; desktop (sm ke atas) tidak berubah.
const BTN_XS = { width: { xs: 1, sm: 'auto' }, minHeight: { xs: 44, sm: 'auto' } };
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

export default function ReceiptForm({ id }) {
  const router = useRouter();
  const { receiptAccess, receiptAccessLoading } = useReceiptAccess();
  const [values, setValues] = useState(EMPTY_RECEIPT_FORM());
  const [errors, setErrors] = useState({});
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState('');
  const [pos, setPos] = useState([]);
  const [transportirs, setTransportirs] = useState([]);
  const [tanks, setTanks] = useState([]);
  const [optError, setOptError] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [atts, setAtts] = useState([]);
  const [attError, setAttError] = useState('');
  const [postSave, setPostSave] = useState(null); // { id } bila draft sudah tersimpan tetapi ada langkah lanjutan gagal

  const targetId = postSave?.id || id;
  const updateAtt = useCallback((key, patch) => setAtts((a) => a.map((it) => (it.key === key ? { ...it, ...patch } : it))), []);
  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  // Opsi: PO receivable, transportir, tangki aktif.
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchReceivablePos(), fetchTransportirOptions(), fetchTankOptions()])
      .then(([p, t, k]) => {
        if (cancelled) return;
        setPos(normalizeReceivable(p));
        setTransportirs(t);
        setTanks(k);
      })
      .catch((err) => !cancelled && setOptError(errorMessage(err, 'Gagal memuat daftar PO / transportir / tangki')));
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    try {
      const d = normalizeReceiptDetail(await getReceipt(id));
      if (!d) throw new Error('Penerimaan tidak ditemukan');
      setReceipt(d.receipt);
      setValues(receiptToForm(d.receipt, {}));
    } catch (err) {
      setLoadError(errorMessage(err, 'Gagal memuat penerimaan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Pulihkan objek PO / transportir / tangki dari opsi setelah termuat (Edit).
  useEffect(() => {
    if (!receipt) return;
    setValues((v) => {
      const po = pos.find((p) => String(p.id) === String(receipt.po_id));
      const tr = transportirs.find((t) => String(t.id) === String(receipt.transportir_id));
      const tk = tanks.find((t) => String(t.id) === String(receipt.tank_id));
      return { ...v, po: po || v.po, transportir: tr || v.transportir, tank: tk || v.tank };
    });
  }, [receipt, pos, transportirs, tanks]);

  // Lampiran tersimpan (Edit).
  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    listReceiptAttachments(id)
      .then((res) => {
        if (cancelled) return;
        const n = normalizeAttachmentList(res);
        setAtts((cur) => [...n.active.map(savedToItem), ...cur.filter((it) => it.source === 'local')]);
        setAttError('');
      })
      .catch((err) => !cancelled && setAttError(errorMessage(err, 'Gagal memuat lampiran')));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const uploadItems = useCallback(
    (rid, list) => runUploadQueue(list, (it) => uploadReceiptAttachment(rid, it.file, (p) => updateAtt(it.key, { progress: p })), updateAtt, (e) => errorMessage(e, 'Gagal mengunggah')),
    [updateAtt]
  );

  const onPickFiles = (files) => setAtts((cur) => addPickedFiles(cur, files));

  const onRemoveAtt = async (item) => {
    if (item.source === 'local') {
      setAtts((a) => a.filter((x) => x.key !== item.key));
      return;
    }
    try {
      await deleteReceiptAttachment(targetId, item.id);
      setAtts((a) => a.filter((x) => x.key !== item.key));
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal menghapus lampiran'));
    }
  };

  const onRetryAtt = async (item) => {
    if (!targetId) return;
    await uploadItems(targetId, [item]);
  };

  const onOpenAtt = (item) => openAttachment(item, targetId, fetchReceiptAttachmentBlob, (m) => notify('error', m));

  // Hitung liter/total/selisih di server (debounce).
  const previewKey = useDebouncedValue(JSON.stringify(canPreview(values) ? toPreviewPayload(values) : null), 400);
  useEffect(() => {
    const payload = JSON.parse(previewKey);
    if (!payload) {
      setPreview(null);
      setPreviewError('');
      return undefined;
    }
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError('');
    previewReceipt(payload)
      .then((r) => !cancelled && setPreview(normalizePreview(r)))
      .catch((err) => {
        if (cancelled) return;
        setPreview(null);
        setPreviewError(errorMessage(err, 'Gagal menghitung sonding'));
      })
      .finally(() => !cancelled && setPreviewLoading(false));
    return () => {
      cancelled = true;
    };
  }, [previewKey]);

  const poSelected = values.po;
  const editable = !receipt || ['DRAFT', 'DITOLAK'].includes(receipt.status);

  const save = async (submit) => {
    const found = validateReceiptForm(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      // Bila draft sudah tersimpan (postSave) perbarui draft yang sama — tidak membuat penerimaan ganda.
      const existingId = postSave?.id || id;
      const res = await saveReceipt(existingId, toReceiptPayload(values));
      const savedId = existingId || res?.rows?.id || res?.rows?.receipt?.id || res?.id;
      const list = uploadable(atts);
      if (savedId && list.length) {
        const r = await uploadItems(savedId, list);
        if (r.failed) {
          setPostSave({ id: savedId });
          notify('warning', `Draft tersimpan, tetapi ${r.failed} lampiran gagal diunggah. Hapus atau "Coba lagi" lampiran merah, lalu klik tombol simpan/ajukan lagi.`);
          return;
        }
      }
      if (submit) {
        try {
          await submitReceipt(savedId);
        } catch (err) {
          setPostSave({ id: savedId });
          setFormError(`Draft tersimpan, tetapi pengajuan gagal: ${errorMessage(err, 'Gagal mengajukan')}`);
          return;
        }
      }
      notify('success', submit ? 'Penerimaan diajukan untuk verifikasi.' : 'Draft penerimaan disimpan.');
      router.push(savedId ? `${RECEIPT_LIST_PATH}/${savedId}` : RECEIPT_LIST_PATH);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(errorMessage(err, 'Gagal menyimpan penerimaan'));
    } finally {
      setSaving(false);
    }
  };

  const text = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} InputLabelProps={{ shrink: true }} {...extra} />
  );
  const unit = (u) => ({ InputProps: { endAdornment: <InputAdornment position="end">{u}</InputAdornment> }, inputProps: { inputMode: 'decimal' } });

  const sjParsed = parseDecimal(values.qty_surat_jalan);
  const sjValue = Number.isNaN(sjParsed) ? null : sjParsed;
  const hasTotal = preview && preview.total_masuk !== null;
  const roStyle = { '& .MuiInputBase-root': { bgcolor: 'action.hover' } };

  if (!receiptAccessLoading && receiptAccess && !(id ? receiptAccess.update : receiptAccess.insert)) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin {id ? 'mengubah' : 'membuat'} Penerimaan Solar.</Alert>
      </MainCard>
    );
  }

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 2 }}>
        {id ? `Edit Penerimaan ${receipt?.nomor || ''}` : 'Terima Solar'}
      </Typography>
      {loading && <LinearProgress sx={{ mb: 2 }} />}
      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Coba lagi</Button>}>
          {loadError}
        </Alert>
      )}
      {!loading && !loadError && (
        <MainCard>
          <form noValidate onSubmit={(e) => e.preventDefault()}>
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
            {receipt?.status === 'DITOLAK' && receipt.alasan_tolak && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Ditolak PJ BBM: {receipt.alasan_tolak}. Perbaiki lalu ajukan ulang.
              </Alert>
            )}
            {!editable && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Penerimaan berstatus {receipt.status} tidak dapat diubah.
              </Alert>
            )}

            <Typography variant="h5" sx={{ mb: 1.5 }}>
              Pengiriman
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={8}>
                <Autocomplete
                  size="small"
                  options={pos}
                  value={values.po}
                  onChange={(_, v) => set('po', v)}
                  getOptionLabel={poOptionLabel}
                  isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
                  disabled={!editable || !!id}
                  noOptionsText="Tidak ada PO yang dapat diterima"
                  renderInput={(p) => <TextField {...p} label="PO *" error={!!errors.po} helperText={errors.po || ' '} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} />}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                {text('tanggal_terima', 'Tanggal terima *', { type: 'date', disabled: !editable })}
              </Grid>
              {poSelected && (
                <Grid item xs={12}>
                  <Alert severity="info" icon={false} sx={{ mb: 1 }} data-testid="receipt-po-info">
                    {poInfoText(poSelected)}
                  </Alert>
                </Grid>
              )}
              <Grid item xs={12} md={4}>
                <Autocomplete
                  size="small"
                  options={transportirs}
                  value={values.transportir}
                  onChange={(_, v) => set('transportir', v)}
                  getOptionLabel={(o) => o?.nama || ''}
                  isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
                  disabled={!editable}
                  renderInput={(p) => <TextField {...p} label="Transportir *" error={!!errors.transportir} helperText={errors.transportir || ' '} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} />}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                {text('no_plat', 'No. Plat *', { disabled: !editable, inputProps: { maxLength: 20 } })}
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                {text('qty_surat_jalan', 'Qty surat jalan *', { disabled: !editable, ...unit('L') })}
              </Grid>
              <Grid item xs={12} sm={6}>
                {text('t2_k1_cm', 'T2 kompartemen 1 *', { disabled: !editable, ...unit('cm') })}
              </Grid>
              <Grid item xs={12} sm={6}>
                {text('t2_k2_cm', 'T2 kompartemen 2', { disabled: !editable, ...unit('cm'), helperText: errors.t2_k2_cm || 'Kosongkan bila truk 1 kompartemen' })}
              </Grid>
            </Grid>

            <Typography variant="h5" sx={{ mt: 3, mb: 1.5 }}>
              Sonding tangki tujuan
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }} role="group" aria-label="No. Tangki">
              <Typography variant="body2" sx={{ mr: 1 }}>
                No. Tangki *
              </Typography>
              {tanks.map((t) => {
                const on = String(values.tank?.id) === String(t.id);
                return (
                  <Button key={t.id} size="small" variant={on ? 'contained' : 'outlined'} aria-pressed={on} disabled={!editable} onClick={() => set('tank', t)} sx={{ minWidth: { xs: 72, md: 56 }, minHeight: { xs: 44, md: 'auto' }, fontSize: { xs: '1rem', md: 'inherit' } }}>
                    {t.kode}
                  </Button>
                );
              })}
              {values.tank && (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                  {tankInfo(values.tank)}
                </Typography>
              )}
            </Stack>
            {errors.tank && (
              <Typography variant="caption" color="error" role="alert">
                {errors.tank}
              </Typography>
            )}
            {!tanks.length && !optError && (
              <Typography variant="caption" color="text.secondary">
                Memuat tangki…
              </Typography>
            )}

            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12} sm={6} md={3}>
                {text('sonding_awal_cm', 'Sonding awal *', { disabled: !editable, ...unit('cm') })}
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField fullWidth size="small" label="= liter (otomatis)" value={preview ? formatNumber(preview.sonding_awal_liter, 2, 2) : ''} helperText=" " InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true, endAdornment: <InputAdornment position="end">L</InputAdornment> }} sx={roStyle} />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                {text('sonding_akhir_cm', 'Sonding akhir *', { disabled: !editable, ...unit('cm') })}
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField fullWidth size="small" label="= liter (otomatis)" value={preview ? formatNumber(preview.sonding_akhir_liter, 2, 2) : ''} helperText=" " InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true, endAdornment: <InputAdornment position="end">L</InputAdornment> }} sx={roStyle} />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                {text('penambahan_liter', 'Penambahan', { disabled: !editable, ...unit('L'), helperText: errors.penambahan_liter || 'Koreksi liter (+/−)' })}
              </Grid>
              <Grid item xs={12} sm={6} md={9}>
                {text('penambahan_keterangan', 'Keterangan penambahan', { disabled: !editable, placeholder: '—', helperText: errors.penambahan_keterangan || 'Wajib diisi bila penambahan ≠ 0 (mis. solar terpakai saat bongkar)' })}
              </Grid>
            </Grid>

            {previewError && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {previewError}
              </Alert>
            )}
            {preview?.warnings?.map((w) => (
              <Alert key={w} severity="warning" sx={{ mb: 1 }}>
                {w}
              </Alert>
            ))}

            <Box sx={{ mt: 1, p: 2, border: 1, borderColor: 'success.main', borderRadius: 1.5, bgcolor: 'success.lighter' }} data-testid="receipt-hasil">
              <Typography variant="subtitle1" color="success.dark" sx={{ mb: 1 }}>
                Hasil {previewLoading && '…'}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    Total masuk
                  </Typography>
                  <Typography variant="h5">{hasTotal ? fmtL(preview.total_masuk) : '-'}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    Qty surat jalan
                  </Typography>
                  <Typography variant="h5">{fmtL(sjValue)}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    Selisih vs surat jalan
                  </Typography>
                  <Typography variant="h5" sx={{ color: hasTotal ? selisihColor(preview.selisih_liter, preview.selisih_pct) : 'text.secondary' }} data-testid="receipt-selisih">
                    {hasTotal ? formatSelisih(preview.selisih_liter, preview.selisih_pct) : '-'}
                  </Typography>
                </Grid>
              </Grid>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Total masuk = (sonding akhir − sonding awal) liter + penambahan
              </Typography>
            </Box>

            {attError && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                {attError}
              </Alert>
            )}
            {postSave && (
              <Alert
                severity="warning"
                sx={{ mt: 2 }}
                action={
                  <Button color="inherit" size="small" onClick={() => router.push(`${RECEIPT_LIST_PATH}/${postSave.id}`)}>
                    Buka detail
                  </Button>
                }
              >
                Draft sudah tersimpan. Klik Simpan/Ajukan lagi untuk melanjutkan (tidak membuat penerimaan baru), atau buka detail.
              </Alert>
            )}
            <AttachmentChips items={atts} readOnly={!editable} onOpen={onOpenAtt} onRemove={onRemoveAtt} onRetry={onRetryAtt} />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} useFlexGap sx={{ mt: 2, flexWrap: { sm: 'wrap' } }} data-testid="receipt-actions">
              {editable && <AttachButton disabled={saving} onPick={onPickFiles} camera fullWidthXs />}
              <Box sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }} />
              <Button sx={BTN_XS} onClick={() => router.push(targetId ? `${RECEIPT_LIST_PATH}/${targetId}` : RECEIPT_LIST_PATH)} disabled={saving}>
                Batal
              </Button>
              {editable && (
                <>
                  <Button sx={BTN_XS} variant="outlined" color="secondary" onClick={() => save(false)} disabled={saving}>
                    {saving ? 'Menyimpan…' : 'Simpan Draft'}
                  </Button>
                  <Button sx={BTN_XS} variant="contained" onClick={() => save(true)} disabled={saving}>
                    {saving ? 'Memproses…' : 'Ajukan Verifikasi'}
                  </Button>
                </>
              )}
            </Stack>
          </form>
        </MainCard>
      )}
    </Box>
  );
}
