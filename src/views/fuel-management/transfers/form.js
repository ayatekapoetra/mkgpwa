'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { errorMessage, fetchPartnerOptions, fetchStockBalances, fetchTankOptions, fieldErrors, saveTransfer, useTransferAccess, useTransferDetail } from 'api/fuel-management';
import { tankBalance } from '../dispensing/utils';
import {
  EMPTY_TRANSFER_FORM,
  TRANSFER_LIST_PATH,
  TRANSFER_TYPES,
  changeTransferType,
  formatNumber,
  normalizeTransferDetail,
  sourceStockWarning,
  toTransferPayload,
  transferEffectText,
  transferToForm,
  transferType,
  validateTransferForm
} from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const decimalProps = { inputMode: 'decimal', autoComplete: 'off' };

function TankButtons({ label, tanks, value, onPick, error, balances }) {
  const saldo = tankBalance(value, balances);
  return (
    <Box>
      <Typography variant="body2" sx={{ mb: 0.75 }}>
        {label} *
      </Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label={label}>
        {tanks.map((t) => {
          const on = String(value?.id) === String(t.id);
          return (
            <Button key={t.id} variant={on ? 'contained' : 'outlined'} aria-pressed={on} onClick={() => onPick(t)} sx={{ minWidth: 72, minHeight: 44 }}>
              {t.kode}
            </Button>
          );
        })}
      </Stack>
      {error && (
        <Typography variant="caption" color="error" role="alert">
          {error}
        </Typography>
      )}
      {value && saldo !== null && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Saldo {value.kode} saat ini {formatNumber(saldo, 2, 2)} L
        </Typography>
      )}
    </Box>
  );
}

// Form Transfer: 3 jenis (tombol), field menyesuaikan jenis. Dipakai untuk Baru dan Ubah (admin, alasan wajib).
export default function TransferForm({ id }) {
  const router = useRouter();
  const { access } = useTransferAccess();
  const { raw, loading: detailLoading, error: detailError } = useTransferDetail(id);
  const [values, setValues] = useState(EMPTY_TRANSFER_FORM());
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [tanks, setTanks] = useState([]);
  const [partners, setPartners] = useState([]);
  const [balances, setBalances] = useState(null);
  const [optError, setOptError] = useState('');
  const [saving, setSaving] = useState(false);

  const editing = !!id;
  const t = transferType(values.jenis);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchTankOptions(), fetchPartnerOptions()])
      .then(([k, p]) => {
        if (cancelled) return;
        setTanks(k);
        setPartners(p);
      })
      .catch((err) => !cancelled && setOptError(errorMessage(err, 'Gagal memuat daftar tangki / mitra')));
    fetchStockBalances()
      .then((res) => !cancelled && setBalances(Array.isArray(res?.rows) ? res.rows : Array.isArray(res?.rows?.tanks) ? res.rows.tanks : null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const detail = useMemo(() => normalizeTransferDetail(raw), [raw]);
  useEffect(() => {
    if (!id || !detail) return;
    setValues(transferToForm(detail.row, { tanks, partners }));
  }, [id, detail, tanks, partners]);

  const warn = sourceStockWarning(values, tankBalance(values.from, balances));
  const canSave = editing ? !!access?.update : access ? !!access.insert : true;

  const submit = async () => {
    const found = validateTransferForm(values, { reasonRequired: editing, alasan });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await saveTransfer(id, toTransferPayload(values, editing ? { alasan } : {}));
      notify('success', editing ? 'Transfer diperbarui.' : 'Transfer tersimpan.');
      router.push(TRANSFER_LIST_PATH);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(errorMessage(err, 'Gagal menyimpan transfer'));
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, extra = {}) => ({ fullWidth: true, InputLabelProps: { shrink: true }, label, value: values[name], onChange: (e) => set(name, e.target.value), error: !!errors[name], helperText: errors[name] || ' ', ...extra });

  return (
    <Box sx={{ maxWidth: 560, mx: 'auto', width: '100%' }}>
      <Stack spacing={0.5} sx={{ mb: 1.5 }}>
        <Typography variant="h4" component="h1">
          {editing ? 'Ubah Transfer' : 'Transfer Solar'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Fuel Management › Transfer › {editing ? 'Ubah' : 'Baru'}
        </Typography>
      </Stack>

      {editing && detailLoading && <LinearProgress />}
      {editing && detailError && <Alert severity="error">{errorMessage(detailError, 'Gagal memuat data')}</Alert>}

      {(!editing || detail) && (
        <MainCard content={false}>
          <Stack component="form" noValidate spacing={2} sx={{ p: { xs: 2, sm: 2.5 } }} onSubmit={(e) => e.preventDefault()}>
            {optError && <Alert severity="error">{optError}</Alert>}
            {formError && <Alert severity="error">{formError}</Alert>}
            {!canSave && <Alert severity="warning">Anda tidak memiliki izin {editing ? 'mengubah' : 'menambah'} Transfer.</Alert>}

            <Box>
              <Typography variant="body2" sx={{ mb: 0.75 }}>
                Jenis *
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label="Jenis transfer">
                {TRANSFER_TYPES.map((o) => {
                  const on = values.jenis === o.value;
                  return (
                    <Button key={o.value} variant={on ? 'contained' : 'outlined'} aria-pressed={on} disabled={editing} onClick={() => setValues((v) => changeTransferType(v, o.value))} sx={{ minHeight: 44, flex: '1 1 140px' }}>
                      {o.label}
                    </Button>
                  );
                })}
              </Stack>
              {editing && (
                <Typography variant="caption" color="text.secondary">
                  Jenis tidak dapat diubah; hapus lalu buat baru bila salah jenis.
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={1.5}>
              <TextField {...field('tanggal', 'Tanggal *', { type: 'date' })} />
              <TextField {...field('jam', 'Jam', { type: 'time' })} />
            </Stack>

            {t?.needFrom && <TankButtons label="Tangki asal" tanks={tanks} value={values.from} onPick={(k) => set('from', k)} error={errors.from} balances={balances} />}
            {t?.needTo && <TankButtons label="Tangki tujuan" tanks={tanks.filter((k) => !(t.value === 'ANTAR_TANGKI' && String(k.id) === String(values.from?.id)))} value={values.to} onPick={(k) => set('to', k)} error={errors.to} balances={balances} />}

            {t?.needPartner && (
              <Box>
                <Typography variant="body2" sx={{ mb: 0.75 }}>
                  Mitra *
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label="Mitra">
                  {partners.map((p) => {
                    const on = String(values.partner?.id) === String(p.id);
                    return (
                      <Button key={p.id} variant={on ? 'contained' : 'outlined'} aria-pressed={on} onClick={() => set('partner', p)} sx={{ minHeight: 44 }}>
                        {p.kode}
                      </Button>
                    );
                  })}
                </Stack>
                {!partners.length && !optError && (
                  <Typography variant="caption" color="text.secondary">
                    Belum ada mitra aktif — tambahkan di Master Fuel › Mitra Transfer.
                  </Typography>
                )}
                {errors.partner && (
                  <Typography variant="caption" color="error" role="alert">
                    {errors.partner}
                  </Typography>
                )}
              </Box>
            )}

            <TextField {...field('jumlah', 'Jumlah *', { inputProps: decimalProps, InputProps: { endAdornment: <InputAdornment position="end">L</InputAdornment> }, sx: { '& .MuiInputBase-input': { fontSize: 18, py: 1.4 } } })} />
            {warn && <Alert severity="warning">{warn}</Alert>}

            <TextField {...field('catatan', 'Catatan', { placeholder: '—', multiline: true, minRows: 2, inputProps: { maxLength: 255 } })} />

            {editing && <TextField {...field('alasan', 'Alasan perubahan *', { value: alasan, onChange: (e) => setAlasan(e.target.value), multiline: true, minRows: 2, helperText: errors.alasan || 'Nilai lama → baru tercatat di Riwayat; kartu stok dikoreksi otomatis.', inputProps: { maxLength: 500 } })} />}

            <Alert severity="info" icon={false} data-testid="transfer-effect">
              {transferEffectText(values)}
            </Alert>

            <Box>
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={saving || !canSave} sx={{ py: 1.6, fontSize: 17 }}>
                {saving ? 'Menyimpan…' : 'Simpan'}
              </Button>
              <Button fullWidth onClick={() => router.push(TRANSFER_LIST_PATH)} disabled={saving} sx={{ mt: 0.5 }}>
                Batal
              </Button>
            </Box>
          </Stack>
        </MainCard>
      )}
    </Box>
  );
}
