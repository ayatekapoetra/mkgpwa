'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
  fetchEquipmentByQr,
  fetchStockBalances,
  fetchTankOptions,
  fieldErrors,
  lookupEquipment,
  saveDispensing,
  useDispensingAccess,
  useDispensingDetail
} from 'api/fuel-management';
import QrScannerDialog from './qr-scanner';
import {
  DISPENSING_LIST_PATH,
  EMPTY_DISPENSING_FORM,
  PEKERJAAN,
  dispensingToForm,
  equipmentLabel,
  hmHelper,
  hmWarning,
  lastFillText,
  normalizeDispensingDetail,
  normalizeEquipmentList,
  normalizeEquipmentOne,
  stockWarning,
  tankBalance,
  toDispensingPayload,
  validateDispensingForm,
  formatNumber
} from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const bigInput = { sx: { '& .MuiInputBase-input': { fontSize: 18, py: 1.4 } } };
const decimalProps = { inputMode: 'decimal', autoComplete: 'off', enterKeyHint: 'next' };

// Form Solar Keluar — HP-first (≥360 px, satu kolom). Dipakai untuk Baru (/new) dan Ubah admin (/[id]/edit, alasan wajib).
export default function DispensingForm({ id }) {
  const router = useRouter();
  const { access } = useDispensingAccess();
  const { raw, loading: detailLoading, error: detailError } = useDispensingDetail(id);
  const [values, setValues] = useState(EMPTY_DISPENSING_FORM());
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [tanks, setTanks] = useState([]);
  const [balances, setBalances] = useState(null);
  const [optError, setOptError] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [unitBusy, setUnitBusy] = useState(false);
  const [unitError, setUnitError] = useState('');
  const [search, setSearch] = useState('');
  const [unitOptions, setUnitOptions] = useState([]);
  const [unitLoading, setUnitLoading] = useState(false);
  const debounced = useDebouncedValue(search, 300);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  useEffect(() => {
    let cancelled = false;
    fetchTankOptions()
      .then((rows) => !cancelled && setTanks(rows))
      .catch((err) => !cancelled && setOptError(errorMessage(err, 'Gagal memuat daftar tangki')));
    // Saldo hanya info tambahan; gagal = tanpa info saldo.
    fetchStockBalances()
      .then((res) => !cancelled && setBalances(Array.isArray(res?.rows) ? res.rows : Array.isArray(res?.rows?.tanks) ? res.rows.tanks : null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Mode ubah: isi dari detail.
  const detail = useMemo(() => normalizeDispensingDetail(raw), [raw]);
  useEffect(() => {
    if (!id || !detail) return;
    setValues(dispensingToForm(detail.row, { tanks }));
  }, [id, detail, tanks]);

  // Cari manual dari master equipment.
  useEffect(() => {
    const q = debounced.trim();
    if (q.length < 2) {
      setUnitOptions([]);
      return undefined;
    }
    let cancelled = false;
    setUnitLoading(true);
    lookupEquipment(q)
      .then((res) => !cancelled && setUnitOptions(normalizeEquipmentList(res)))
      .catch(() => !cancelled && setUnitOptions([]))
      .finally(() => !cancelled && setUnitLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const onScanResult = useCallback(async (code) => {
    setScanOpen(false);
    setUnitBusy(true);
    setUnitError('');
    try {
      const unit = normalizeEquipmentOne(await fetchEquipmentByQr(code));
      if (!unit) throw new Error('Unit tidak ditemukan');
      setValues((v) => ({ ...v, equipment: unit }));
      setErrors((e) => ({ ...e, equipment: undefined }));
    } catch (err) {
      setUnitError(errorMessage(err, 'QR tidak dikenal atau unit nonaktif. Gunakan pencarian manual.'));
    } finally {
      setUnitBusy(false);
    }
  }, []);

  // Pilih manual: ambil ulang via by-qr agar HM/isi terakhir lengkap.
  const pickUnit = async (opt) => {
    if (!opt) {
      set('equipment', null);
      return;
    }
    set('equipment', opt);
    setUnitError('');
    setUnitBusy(true);
    try {
      const full = normalizeEquipmentOne(await fetchEquipmentByQr(`MKG-EQ:${opt.id}:${opt.kode}`));
      if (full) setValues((v) => (String(v.equipment?.id) === String(full.id) ? { ...v, equipment: full } : v));
    } catch {
      /* info HM terakhir tidak tersedia — tetap bisa lanjut */
    } finally {
      setUnitBusy(false);
    }
  };

  const eq = values.equipment;
  const uom = eq?.uom || 'HM';
  const saldo = tankBalance(values.tank, balances);
  const hmWarn = hmWarning(values.hm, eq);
  const stockWarn = stockWarning(values.jumlah, saldo);
  const editing = !!id;
  const canSave = editing ? !!access?.update : access ? !!access.insert : true;

  const submit = async () => {
    const found = validateDispensingForm(values, { reasonRequired: editing, alasan });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await saveDispensing(id, toDispensingPayload(values, editing ? { alasan } : {}));
      notify('success', editing ? 'Solar Keluar diperbarui.' : 'Solar Keluar tersimpan.');
      router.push(DISPENSING_LIST_PATH);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      setFormError(errorMessage(err, 'Gagal menyimpan Solar Keluar'));
    } finally {
      setSaving(false);
    }
  };

  const unitText = (label, extra = {}) => ({ fullWidth: true, size: 'medium', InputLabelProps: { shrink: true }, label, ...extra });

  return (
    <Box sx={{ maxWidth: 560, mx: 'auto', width: '100%' }}>
      <Stack spacing={0.5} sx={{ mb: 1.5 }}>
        <Typography variant="h4" component="h1">
          {editing ? 'Ubah Solar Keluar' : 'Solar Keluar'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Fuel Management › Solar Keluar › {editing ? 'Ubah' : 'Baru'}
        </Typography>
      </Stack>

      {editing && detailLoading && <LinearProgress />}
      {editing && detailError && <Alert severity="error">{errorMessage(detailError, 'Gagal memuat data')}</Alert>}

      {(!editing || detail) && (
        <MainCard content={false}>
          <Stack component="form" noValidate spacing={2} sx={{ p: { xs: 2, sm: 2.5 } }} onSubmit={(e) => e.preventDefault()}>
            {optError && <Alert severity="error">{optError}</Alert>}
            {formError && <Alert severity="error">{formError}</Alert>}
            {!canSave && <Alert severity="warning">Anda tidak memiliki izin {editing ? 'mengubah' : 'menambah'} Solar Keluar.</Alert>}

            <Box>
              <Button fullWidth size="large" variant="contained" onClick={() => setScanOpen(true)} disabled={unitBusy || saving} sx={{ py: 1.6, fontSize: 17 }}>
                Scan QR Unit
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 0.5 }}>
                atau cari manual dari master equipment
              </Typography>
            </Box>

            <Autocomplete
              options={unitOptions}
              value={eq}
              loading={unitLoading}
              filterOptions={(o) => o}
              onChange={(_, v) => pickUnit(v)}
              onInputChange={(_, v, reason) => reason === 'input' && setSearch(v)}
              getOptionLabel={equipmentLabel}
              isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
              noOptionsText={search.trim().length < 2 ? 'Ketik minimal 2 huruf kode unit' : 'Unit tidak ditemukan di master equipment'}
              loadingText="Mencari…"
              renderInput={(p) => <TextField {...p} {...unitText('Unit *', { error: !!errors.equipment || !!unitError, helperText: errors.equipment || unitError || ' ', placeholder: 'Cari kode unit…' })} InputProps={{ ...p.InputProps }} />}
            />
            {unitBusy && <LinearProgress />}

            {eq && (
              <Box sx={{ p: 1.5, border: 1, borderColor: 'success.main', borderRadius: 1.5, bgcolor: 'success.lighter' }} data-testid="dispensing-unit-card">
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {eq.kode}
                  {eq.nama ? ` · ${eq.nama}` : ''}
                  {eq.kategori ? ` (${eq.kategori})` : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {lastFillText(eq)}
                </Typography>
                {eq.cabang_nama && (
                  <Typography variant="caption" color="primary">
                    Cabang {eq.cabang_nama}
                  </Typography>
                )}
              </Box>
            )}

            <Stack direction="row" spacing={1.5}>
              <TextField {...unitText('Tanggal *', { type: 'date', value: values.tanggal, onChange: (e) => set('tanggal', e.target.value), error: !!errors.tanggal, helperText: errors.tanggal || ' ' })} {...bigInput} />
              <TextField {...unitText('Jam *', { type: 'time', value: values.jam, onChange: (e) => set('jam', e.target.value), error: !!errors.jam, helperText: errors.jam || ' ' })} {...bigInput} />
            </Stack>

            <Box>
              <Typography variant="body2" sx={{ mb: 0.75 }}>
                Tangki sumber *
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label="Tangki sumber">
                {tanks.map((t) => {
                  const on = String(values.tank?.id) === String(t.id);
                  return (
                    <Button key={t.id} variant={on ? 'contained' : 'outlined'} aria-pressed={on} onClick={() => set('tank', t)} sx={{ minWidth: 72, minHeight: 44 }}>
                      {t.kode}
                    </Button>
                  );
                })}
              </Stack>
              {errors.tank && (
                <Typography variant="caption" color="error" role="alert">
                  {errors.tank}
                </Typography>
              )}
              {values.tank && saldo !== null && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  Saldo {values.tank.kode} saat ini {formatNumber(saldo, 2, 2)} L
                </Typography>
              )}
            </Box>

            <TextField
              {...unitText('HM/KM unit *', {
                value: values.hm,
                onChange: (e) => set('hm', e.target.value),
                error: !!errors.hm,
                helperText: errors.hm || hmHelper(values.hm, eq) || ' ',
                inputProps: decimalProps,
                InputProps: { endAdornment: <InputAdornment position="end">{uom}</InputAdornment> }
              })}
              {...bigInput}
            />
            {hmWarn && <Alert severity="warning">{hmWarn}</Alert>}

            <TextField
              {...unitText('Jumlah *', {
                value: values.jumlah,
                onChange: (e) => set('jumlah', e.target.value),
                error: !!errors.jumlah,
                helperText: errors.jumlah || ' ',
                inputProps: decimalProps,
                InputProps: { endAdornment: <InputAdornment position="end">L</InputAdornment> }
              })}
              {...bigInput}
            />
            {stockWarn && <Alert severity="warning">{stockWarn}</Alert>}

            <Box>
              <Typography variant="body2" sx={{ mb: 0.75 }}>
                Pekerjaan *
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label="Pekerjaan">
                {PEKERJAAN.map((p) => {
                  const on = values.pekerjaan === p;
                  return (
                    <Button key={p} variant={on ? 'contained' : 'outlined'} aria-pressed={on} onClick={() => set('pekerjaan', p)} sx={{ minHeight: 44 }}>
                      {p}
                    </Button>
                  );
                })}
              </Stack>
              {errors.pekerjaan && (
                <Typography variant="caption" color="error" role="alert">
                  {errors.pekerjaan}
                </Typography>
              )}
            </Box>

            <TextField {...unitText('Catatan', { value: values.catatan, onChange: (e) => set('catatan', e.target.value), placeholder: '—', multiline: true, minRows: 2, inputProps: { maxLength: 255 } })} />

            {editing && (
              <TextField
                {...unitText('Alasan perubahan *', {
                  value: alasan,
                  onChange: (e) => {
                    setAlasan(e.target.value);
                    setErrors((er) => ({ ...er, alasan: undefined }));
                  },
                  error: !!errors.alasan,
                  helperText: errors.alasan || 'Nilai lama → baru tercatat di Riwayat; kartu stok dikoreksi otomatis.',
                  multiline: true,
                  minRows: 2,
                  inputProps: { maxLength: 500 }
                })}
              />
            )}

            <Box>
              <Button fullWidth size="large" variant="contained" onClick={submit} disabled={saving || !canSave} sx={{ py: 1.6, fontSize: 17 }}>
                {saving ? 'Menyimpan…' : 'Simpan'}
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 0.75 }}>
                {values.tank && parseFloatSafe(values.jumlah)
                  ? `Langsung masuk kartu stok ${values.tank.kode} (\u2212${formatNumber(parseFloatSafe(values.jumlah), 0, 0)} L).`
                  : 'Langsung masuk kartu stok tangki sumber.'}
              </Typography>
              <Button fullWidth onClick={() => router.push(DISPENSING_LIST_PATH)} disabled={saving} sx={{ mt: 0.5 }}>
                Batal
              </Button>
            </Box>
          </Stack>
        </MainCard>
      )}

      <QrScannerDialog open={scanOpen} onClose={() => setScanOpen(false)} onResult={onScanResult} />
    </Box>
  );
}

function parseFloatSafe(v) {
  const n = Number(String(v ?? '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
