'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { errorMessage, fetchPartnerOptions, fetchStockBalances, fetchTransferTankOptions, fieldErrors, saveTransfer, useTransferAccess, useTransferDetail } from 'api/fuel-management';
import { tankBalance } from '../dispensing/utils';
import SoundingLockBox from '../soundings/lock-box';
import CrossBranchNote from '../branches/cross-branch-note'; // FUEL-008
import { normalizeTransferTankOptions } from '../branches/utils'; // FUEL-008
import { lockAppliesTo, lockStamp, parseSondingLock } from '../soundings/utils';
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

function TankButtons({ label, tanks, value, onPick, error, balances, extra }) {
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
      {extra}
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
  const theme = useTheme();
  // REV-1: laptop (md ke atas) pakai tata letak lebar; di bawah md tampilan HP tidak berubah.
  const wide = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const { access } = useTransferAccess();
  const { raw, loading: detailLoading, error: detailError } = useTransferDetail(id);
  const [values, setValues] = useState(EMPTY_TRANSFER_FORM());
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [lock, setLock] = useState(null); // FUEL-007 kunci sonding
  const [tanks, setTanks] = useState([]); // asal (cabang aktif) — FUEL-008 /transfers/tank-options
  const [toTanks, setToTanks] = useState([]); // tujuan (semua cabang, bawa branch_nama)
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
    Promise.all([fetchTransferTankOptions(), fetchPartnerOptions()])
      .then(([opts, p]) => {
        if (cancelled) return;
        const o = normalizeTransferTankOptions(opts);
        setTanks(o.asal);
        setToTanks(o.tujuan);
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
    setValues(transferToForm(detail.row, { tanks: [...tanks, ...toTanks], partners }));
  }, [id, detail, tanks, toTanks, partners]);

  const warn = sourceStockWarning(values, tankBalance(values.from, balances));
  const canSave = editing ? !!access?.update : access ? !!access.insert : true;

  const locked = lockAppliesTo(lock, [values.from?.id, values.to?.id], values);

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
      const sondingLock = parseSondingLock(err); // FUEL-007: 422 SONDING_BELUM
      if (sondingLock) {
        const t = [values.from, values.to].find((k) => String(k?.id) === String(sondingLock.tankId)) || values.from;
        setLock({ ...sondingLock, tankId: sondingLock.tankId ?? t?.id ?? null, kode: sondingLock.kode || t?.kode || '', stamp: lockStamp(values) });
        return;
      }
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(errorMessage(err, 'Gagal menyimpan transfer'));
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, extra = {}) => ({ fullWidth: true, InputLabelProps: { shrink: true }, label, value: values[name], onChange: (e) => set(name, e.target.value), error: !!errors[name], helperText: errors[name] || ' ', ...extra });

  if (wide) {
    const sf = (name, label, extra = {}) => field(name, label, { size: 'small', ...extra });
    const pickRow = (label, items, selected, onPick, ariaLabel, errorText, info) => (
      <Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap role="group" aria-label={ariaLabel}>
          <Typography variant="body2" sx={{ mr: 0.5 }}>
            {label} *
          </Typography>
          {items.map((k) => {
            const on = String(selected?.id) === String(k.id);
            return (
              <Button key={k.id} size="small" variant={on ? 'contained' : 'outlined'} aria-pressed={on} onClick={() => onPick(k)} sx={{ minWidth: 56 }}>
                {k.kode}
              </Button>
            );
          })}
        </Stack>
        {errorText && (
          <Typography variant="caption" color="error" role="alert">
            {errorText}
          </Typography>
        )}
        {info}
      </Box>
    );
    const saldoInfo = (tank) => {
      const s = tankBalance(tank, balances);
      return tank && s !== null ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Saldo {tank.kode} saat ini {formatNumber(s, 2, 2)} L
        </Typography>
      ) : null;
    };
    return (
      <Box data-testid="transfer-form-wide">
        <Typography variant="h4" component="h1" sx={{ mb: 0.5 }}>
          {editing ? 'Ubah Transfer' : 'Transfer Solar'}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
          Fuel Management › Transfer › {editing ? 'Ubah' : 'Baru'}
        </Typography>
        {editing && detailLoading && <LinearProgress />}
        {editing && detailError && <Alert severity="error">{errorMessage(detailError, 'Gagal memuat data')}</Alert>}
        {(!editing || detail) && (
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
              {locked && <SoundingLockBox lock={lock} tank={[values.from, values.to].find((k) => String(k?.id) === String(lock?.tankId))} />}
              {!canSave && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Anda tidak memiliki izin {editing ? 'mengubah' : 'menambah'} Transfer.
                </Alert>
              )}

              <Typography variant="h5" sx={{ mb: 1.5 }}>
                Jenis transfer
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label="Jenis transfer">
                {TRANSFER_TYPES.map((o) => {
                  const on = values.jenis === o.value;
                  return (
                    <Button key={o.value} size="small" variant={on ? 'contained' : 'outlined'} aria-pressed={on} disabled={editing} onClick={() => setValues((v) => changeTransferType(v, o.value))}>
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

              <Typography variant="h5" sx={{ mt: 2, mb: 1.5 }}>
                Detail
              </Typography>
              <Grid container spacing={2}>
                <Grid item md={4}>
                  <TextField {...sf('tanggal', 'Tanggal *', { type: 'date' })} />
                </Grid>
                <Grid item md={4}>
                  <TextField {...sf('jam', 'Jam', { type: 'time' })} />
                </Grid>
                <Grid item md={4}>
                  <TextField {...sf('jumlah', 'Jumlah *', { inputProps: decimalProps, InputProps: { endAdornment: <InputAdornment position="end">L</InputAdornment> } })} />
                </Grid>
                {t?.needFrom && (
                  <Grid item md={6}>
                    {pickRow('Tangki asal', tanks, values.from, (k) => set('from', k), 'Tangki asal', errors.from, saldoInfo(values.from))}
                  </Grid>
                )}
                {t?.needTo && (
                  <Grid item md={6}>
                    {pickRow('Tangki tujuan', toTanks.filter((k) => !(t.value === 'ANTAR_TANGKI' && String(k.id) === String(values.from?.id))), values.to, (k) => set('to', k), 'Tangki tujuan', errors.to, <>{saldoInfo(values.to)}<CrossBranchNote selected={values.to} /></>)}
                  </Grid>
                )}
                {t?.needPartner && (
                  <Grid item md={6}>
                    {pickRow('Mitra', partners, values.partner, (p) => set('partner', p), 'Mitra', errors.partner, !partners.length && !optError ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Belum ada mitra aktif — tambahkan di Master Fuel › Mitra Transfer.
                      </Typography>
                    ) : null)}
                  </Grid>
                )}
                {warn && (
                  <Grid item md={12}>
                    <Alert severity="warning">{warn}</Alert>
                  </Grid>
                )}
                <Grid item md={editing ? 6 : 12}>
                  <TextField {...sf('catatan', 'Catatan', { placeholder: '—', multiline: true, minRows: 2, inputProps: { maxLength: 255 } })} />
                </Grid>
                {editing && (
                  <Grid item md={6}>
                    <TextField {...sf('alasan', 'Alasan perubahan *', { value: alasan, onChange: (e) => setAlasan(e.target.value), multiline: true, minRows: 2, helperText: errors.alasan || 'Nilai lama → baru tercatat di Riwayat; kartu stok dikoreksi otomatis.', inputProps: { maxLength: 500 } })} />
                  </Grid>
                )}
                <Grid item md={12}>
                  <Alert severity="info" icon={false} data-testid="transfer-effect">
                    {transferEffectText(values)}
                  </Alert>
                </Grid>
              </Grid>

              <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 2 }}>
                <Button onClick={() => router.push(TRANSFER_LIST_PATH)} disabled={saving}>
                  Batal
                </Button>
                <Button variant="contained" onClick={submit} disabled={saving || !canSave || locked}>
                  {saving ? 'Menyimpan…' : 'Simpan'}
                </Button>
              </Stack>
            </form>
          </MainCard>
        )}
      </Box>
    );
  }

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
            {locked && <SoundingLockBox lock={lock} tank={[values.from, values.to].find((k) => String(k?.id) === String(lock?.tankId))} large />}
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
            {t?.needTo && <TankButtons label="Tangki tujuan" tanks={toTanks.filter((k) => !(t.value === 'ANTAR_TANGKI' && String(k.id) === String(values.from?.id)))} value={values.to} onPick={(k) => set('to', k)} error={errors.to} balances={balances} extra={<CrossBranchNote selected={values.to} />} />}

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
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={saving || !canSave || locked} sx={{ py: 1.6, fontSize: 17 }}>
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
