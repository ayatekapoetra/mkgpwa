'use client';

import { useEffect, useState } from 'react';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import useDebouncedValue from 'hooks/useDebouncedValue';
import { errorMessage, searchPemasokOptions, simulatePrice } from 'api/fuel-management';
import FormDialog from './form-dialog';
import useItemForm from './use-item-form';
import {
  PRICE_ELEMENTS,
  defaultPriceConfig,
  formatNumber,
  formatRupiah,
  hasErrors,
  pemasokDisabledReason,
  pemasokMarkStatus,
  pemasokOptionLabel,
  parseDecimal,
  priceConfigFromRow,
  priceConfigToPayload,
  resetPriceDefaults,
  validatePriceConfig
} from './utils';

const EMPTY = { mode: 'baru', pemasok: null, confirmMark: false, kode: '', nama: '', alamat: '', phone: '', email: '', namacp: '', phonecp: '', tempo_hari: '', ...defaultPriceConfig() };
const fromRow = (r) => ({
  ...EMPTY,
  pemasok_id: r?.pemasok_id,
  kode: r?.kode || '',
  nama: r?.nama || '',
  alamat: r?.alamat || '',
  phone: r?.phone || '',
  email: r?.email || '',
  namacp: r?.nama_cp ?? r?.namacp ?? '',
  phonecp: r?.phone_cp ?? r?.phonecp ?? '',
  tempo_hari: r?.tempo_hari === null || r?.tempo_hari === undefined ? '' : String(r.tempo_hari),
  ...priceConfigFromRow(r)
});

const validateSupplier = (v, isEdit) => {
  const errors = {};
  if (!isEdit && v.mode === 'existing') {
    const st = v.pemasok ? pemasokMarkStatus(v.pemasok) : null;
    if (!v.pemasok) errors.pemasok = 'Pilih pemasok';
    else if (st === 'other') errors.pemasok = pemasokDisabledReason(v.pemasok);
    else if (st === 'unmarked' && !v.confirmMark) errors.confirmMark = 'Centang konfirmasi untuk menandai pemasok sebagai supplier BBM';
  }
  if ((isEdit || v.mode === 'baru') && !String(v.nama || '').trim()) errors.nama = 'Nama wajib diisi';
  if (v.tempo_hari !== '') {
    const t = parseDecimal(v.tempo_hari);
    if (Number.isNaN(t) || t < 0 || !Number.isInteger(t)) errors.tempo_hari = 'Tempo harus bilangan bulat ≥ 0';
  }
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) errors.email = 'Format email tidak valid';
  return { ...errors, ...validatePriceConfig(v) };
};

function PriceSimulation({ values }) {
  const [hargaDasar, setHargaDasar] = useState('13291');
  const [oat, setOat] = useState('0');
  const [qty, setQty] = useState('8000');
  const [state, setState] = useState({ loading: false, error: '', data: null });
  const signature = JSON.stringify([hargaDasar, oat, qty, PRICE_ELEMENTS.map((e) => [values[`use_${e.key}`], values[`${e.key}_pct`]]), values.use_rounding]);
  const debounced = useDebouncedValue(signature, 500);

  useEffect(() => {
    const dasar = parseDecimal(hargaDasar);
    const oatN = parseDecimal(oat);
    const qtyN = parseDecimal(qty);
    if (!(dasar > 0)) {
      setState({ loading: false, error: 'Isi harga dasar contoh', data: null });
      return undefined;
    }
    if (hasErrors(validatePriceConfig(values))) {
      setState({ loading: false, error: 'Perbaiki persentase elemen harga dulu', data: null });
      return undefined;
    }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    simulatePrice({ ...priceConfigToPayload(values), harga_dasar: dasar, oat: Number.isNaN(oatN) ? 0 : oatN, qty: Number.isNaN(qtyN) ? 0 : qtyN })
      .then((res) => !cancelled && setState({ loading: false, error: '', data: res?.rows || null }))
      .catch((err) => !cancelled && setState({ loading: false, error: errorMessage(err, 'Simulasi gagal'), data: null }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const d = state.data;
  const komponen = (Array.isArray(d?.komponen) ? d.komponen : Array.isArray(d?.rincian) ? d.rincian : []).filter((k) => (k.key || '') !== 'harga_dasar');
  const row = (label, value, strong) => (
    <Stack direction="row" justifyContent="space-between" spacing={2} key={label}>
      <Typography variant="body2" sx={{ fontWeight: strong ? 700 : 400 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: strong ? 700 : 400, textAlign: 'right' }}>
        {value}
      </Typography>
    </Stack>
  );

  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Simulasi harga
      </Typography>
      <Grid container spacing={1}>
        <Grid item xs={12} sm={4}>
          <TextField fullWidth size="small" label="Harga dasar (Rp/L)" value={hargaDasar} onChange={(e) => setHargaDasar(e.target.value)} inputProps={{ inputMode: 'decimal' }} />
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField fullWidth size="small" label="OAT (Rp/L)" value={oat} onChange={(e) => setOat(e.target.value)} inputProps={{ inputMode: 'decimal' }} />
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField fullWidth size="small" label="Qty (liter)" value={qty} onChange={(e) => setQty(e.target.value)} inputProps={{ inputMode: 'decimal' }} />
        </Grid>
      </Grid>
      <Box sx={{ mt: 1.5 }}>
        {state.error && <Alert severity="warning">{state.error}</Alert>}
        {!state.error && d && (
          <Stack spacing={0.5}>
            {row('Harga dasar', formatRupiah(d.harga_dasar ?? parseDecimal(hargaDasar)))}
            {komponen.map((k) => row(k.label || k.nama || k.key, `${Number(k.nilai ?? k.value) < 0 ? '− ' : ''}${formatRupiah(Math.abs(Number(k.nilai ?? k.value)))}`))}
            <Divider sx={{ my: 0.5 }} />
            {row('Harga satuan (sebelum OAT)', formatRupiah(d.harga_satuan), true)}
            {d.rounding !== undefined && d.rounding !== null && Number(d.rounding) !== 0 && row('Rounding (selisih pembulatan)', formatRupiah(d.rounding))}
            {row('Total per liter (+ OAT)', formatRupiah(d.total_per_liter ?? d.total_per_l), true)}
            {row(`Total (${formatNumber(parseDecimal(qty) || 0, 2)} L)`, formatRupiah(d.total), true)}
          </Stack>
        )}
        {!state.error && !d && <Typography variant="body2" color="text.secondary">{state.loading ? 'Menghitung…' : 'Isi harga dasar untuk melihat simulasi.'}</Typography>}
      </Box>
    </Box>
  );
}

export default function SupplierDialog({ open, id, onClose, onSaved }) {
  const isEdit = !!id;
  const f = useItemForm({
    tab: 'supplier',
    id,
    initial: EMPTY,
    fromRow,
    onSaved,
    successLabel: (v, edit) => `Supplier ${v.mode === 'existing' && v.pemasok ? v.pemasok.nama : v.nama} ${edit ? 'diperbarui' : 'ditambahkan'}.`
  });
  const { values, errors } = f;

  const [input, setInput] = useState('');
  const debounced = useDebouncedValue(input, 300);
  const [options, setOptions] = useState([]);
  const [optLoading, setOptLoading] = useState(false);
  const [optError, setOptError] = useState('');
  const showNew = isEdit || values.mode === 'baru';
  const markStatus = !isEdit && values.mode === 'existing' && values.pemasok ? pemasokMarkStatus(values.pemasok) : null;
  const pemasokId = (o) => o?.pemasok_id ?? o?.id;
  const kodeValue = isEdit ? values.kode : values.mode === 'existing' ? values.pemasok?.kode || 'Pilih pemasok' : 'SP… (otomatis)';

  useEffect(() => {
    if (isEdit || values.mode !== 'existing') return undefined;
    let cancelled = false;
    setOptLoading(true);
    setOptError('');
    searchPemasokOptions(debounced)
      .then((rows) => !cancelled && setOptions(Array.isArray(rows) ? rows : []))
      .catch(() => !cancelled && setOptError('Gagal memuat daftar pemasok'))
      .finally(() => !cancelled && setOptLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, isEdit, values.mode]);

  const text = (name, label, extra = {}) => (
    <TextField fullWidth size="small" label={label} value={values[name]} onChange={(e) => f.set(name, e.target.value)} error={!!errors[name]} helperText={errors[name] || ' '} {...extra} />
  );

  const submit = () =>
    f.submit(
      (v) => validateSupplier(v, isEdit),
      (v) => {
        const base = { tempo_hari: v.tempo_hari === '' ? null : parseDecimal(v.tempo_hari), ...priceConfigToPayload(v) };
        if (!isEdit && v.mode === 'existing') {
          const payload = { ...base, pemasok_id: pemasokId(v.pemasok) };
          if (pemasokMarkStatus(v.pemasok) === 'unmarked') payload.confirm_mark_bbm = true;
          return payload;
        }
        return { ...base, nama: v.nama.trim(), alamat: v.alamat, phone: v.phone, email: v.email, namacp: v.namacp, phonecp: v.phonecp };
      }
    );

  return (
    <FormDialog
      open={open}
      maxWidth="lg"
      title={isEdit ? 'Edit Supplier' : 'Tambah Supplier'}
      loading={f.loading}
      loadError={f.loadError}
      onRetry={f.load}
      saving={f.saving}
      formError={f.formError}
      onClose={onClose}
      onSubmit={submit}
    >
      {f.similar && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Nama mirip dengan pemasok yang sudah ada: {f.similar.map((s) => [s.kode, s.nama || s.name].filter(Boolean).join(' — ') || String(s)).join(', ')}. Gunakan “Pilih pemasok yang sudah ada” untuk menghindari data ganda.
        </Alert>
      )}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Stack spacing={0.5}>
            {!isEdit && (
              <FormControl>
                <FormLabel id="fuel-supplier-mode">Pemasok</FormLabel>
                <RadioGroup row aria-labelledby="fuel-supplier-mode" value={values.mode} onChange={(e) => f.set('mode', e.target.value)}>
                  <FormControlLabel value="existing" control={<Radio size="small" />} label="Pilih pemasok yang sudah ada" />
                  <FormControlLabel value="baru" control={<Radio size="small" />} label="Pemasok baru" />
                </RadioGroup>
              </FormControl>
            )}
            {!isEdit && values.mode === 'existing' && (
              <Autocomplete
                options={options}
                loading={optLoading}
                value={values.pemasok}
                onChange={(_, opt) => {
                  f.setValues((v) => ({ ...v, pemasok: opt, confirmMark: false }));
                  f.setErrors((e) => ({ ...e, pemasok: undefined, confirmMark: undefined }));
                }}
                inputValue={input}
                onInputChange={(_, v, reason) => reason !== 'reset' && setInput(v)}
                getOptionLabel={pemasokOptionLabel}
                getOptionDisabled={(o) => pemasokMarkStatus(o) === 'other'}
                isOptionEqualToValue={(a, b) => pemasokId(a) === pemasokId(b)}
                filterOptions={(x) => x}
                renderOption={(props, o) => (
                  <li {...props} key={pemasokId(o)}>
                    <Stack>
                      <Typography variant="body2">{pemasokOptionLabel(o)}</Typography>
                      {pemasokMarkStatus(o) === 'other' && (
                        <Typography variant="caption" color="error">
                          {pemasokDisabledReason(o)}
                        </Typography>
                      )}
                      {pemasokMarkStatus(o) === 'unmarked' && (
                        <Typography variant="caption" color="text.secondary">
                          Belum bertanda BBM
                        </Typography>
                      )}
                    </Stack>
                  </li>
                )}
                noOptionsText={optError || 'Tidak ada pemasok aktif yang belum punya profil BBM'}
                loadingText="Memuat…"
                renderInput={(p) => <TextField {...p} size="small" label="Cari pemasok *" error={!!errors.pemasok} helperText={errors.pemasok || 'Pemasok aktif yang belum punya profil BBM'} />}
                sx={{ mt: 1 }}
              />
            )}
            {markStatus === 'unmarked' && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                Pemasok ini akan ditandai sebagai supplier BBM
                <Box>
                  <FormControlLabel
                    control={<Checkbox size="small" checked={!!values.confirmMark} onChange={(e) => f.set('confirmMark', e.target.checked)} />}
                    label="Saya konfirmasi menandai pemasok ini sebagai supplier BBM"
                  />
                  {errors.confirmMark && (
                    <Typography variant="caption" color="error" display="block">
                      {errors.confirmMark}
                    </Typography>
                  )}
                </Box>
              </Alert>
            )}
            {!isEdit && values.mode === 'existing' && values.pemasok && (
              <Typography variant="caption" color="text.secondary">
                {[values.pemasok.alamat, values.pemasok.phone].filter(Boolean).join(' · ') || 'Identitas pemasok memakai data master pemasok yang ada.'}
              </Typography>
            )}
            <Grid container spacing={1} sx={{ pt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Kode"
                    value={kodeValue}
                    disabled
                    helperText={isEdit || values.mode === 'existing' ? 'Kode dari master Pemasok' : 'Kode dibuat otomatis'}
                    inputProps={{ readOnly: true }}
                  />
                </Grid>
                {showNew && (
                  <>
                    <Grid item xs={12}>
                      {text('nama', 'Nama pemasok *', { autoFocus: true })}
                    </Grid>
                    <Grid item xs={12}>
                      {text('alamat', 'Alamat', { multiline: true, minRows: 2 })}
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      {text('phone', 'Telepon')}
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      {text('email', 'Email')}
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      {text('namacp', 'Nama CP')}
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      {text('phonecp', 'No. CP')}
                    </Grid>
                  </>
                )}
            </Grid>
            <Box sx={{ maxWidth: 220, pt: 1 }}>{text('tempo_hari', 'Tempo pembayaran', { inputProps: { inputMode: 'numeric' }, InputProps: { endAdornment: <InputAdornment position="end">hari</InputAdornment> } })}</Box>
          </Stack>
        </Grid>

        <Grid item xs={12} md={6}>
          <Stack spacing={1.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="subtitle2">Elemen harga satuan</Typography>
              <Button size="small" onClick={() => f.setValues((v) => resetPriceDefaults(v))}>
                Kembalikan ke standar
              </Button>
            </Stack>
            <Stack spacing={0.25}>
              <FormControlLabel control={<Checkbox size="small" checked disabled />} label="Harga dasar (wajib)" />
              {PRICE_ELEMENTS.map((el) => {
                const on = !!values[`use_${el.key}`];
                const hasPct = el.defaultPct !== null;
                return (
                  <Stack key={el.key} direction="row" spacing={1} alignItems="flex-start">
                    <FormControlLabel
                      sx={{ minWidth: 190, mt: 0.25 }}
                      control={<Checkbox size="small" checked={on} onChange={(e) => f.set(`use_${el.key}`, e.target.checked)} />}
                      label={
                        <Box>
                          <Typography variant="body2">{el.label}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {el.basis}
                          </Typography>
                        </Box>
                      }
                    />
                    {hasPct && (
                      <TextField
                        size="small"
                        value={values[`${el.key}_pct`]}
                        disabled={!on}
                        onChange={(e) => f.set(`${el.key}_pct`, e.target.value)}
                        error={!!errors[`${el.key}_pct`]}
                        helperText={errors[`${el.key}_pct`] || ' '}
                        inputProps={{ inputMode: 'decimal', 'aria-label': `Persen ${el.label}` }}
                        InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
                        sx={{ width: 130 }}
                      />
                    )}
                  </Stack>
                );
              })}
            </Stack>
            <FormControl>
              <FormLabel id="fuel-rounding">Pembulatan harga satuan ke rupiah</FormLabel>
              <RadioGroup row aria-labelledby="fuel-rounding" value={values.use_rounding ? 'Y' : 'N'} onChange={(e) => f.set('use_rounding', e.target.value === 'Y')}>
                <FormControlLabel value="Y" control={<Radio size="small" />} label="Ya" />
                <FormControlLabel value="N" control={<Radio size="small" />} label="Tidak" />
              </RadioGroup>
            </FormControl>
            <PriceSimulation values={values} />
          </Stack>
        </Grid>
      </Grid>
    </FormDialog>
  );
}
