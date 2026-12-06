'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { openNotification } from 'api/notification';
import {
  downloadEquipmentLabelsPdf,
  downloadStockCardXlsx,
  errorMessage,
  fetchTankOptions,
  fieldErrors,
  lookupEquipment,
  saveStockOpening,
  useStockAccess,
  useStockBalances,
  useStockCard,
  useStockOpenings,
  useTankDetail
} from 'api/fuel-management';
import { saveBlob } from '../purchase-orders/download';
import { equipmentLabel, normalizeEquipmentList } from '../dispensing/utils';
import {
  EMPTY_OPENING_FORM,
  LABEL_MAX,
  MINUS,
  OPENING_DATE,
  addLabelUnit,
  cardFilename,
  fillPercent,
  firstRunningMismatch,
  formatDate,
  formatNumber,
  labelFilename,
  labelIdsParam,
  normalizeBalances,
  normalizeCard,
  normalizeOpenings,
  openingPreview,
  openingStatusText,
  parseCardQuery,
  signedLiter,
  toOpeningPayload,
  todayWita,
  validateCardFilter,
  validateOpeningForm
} from './utils';

const FAB_SAFE_PX = 80;
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const monthStart = () => `${todayWita().slice(0, 7)}-01`;
const nowrap = { whiteSpace: 'nowrap' };

function BalanceCards({ balances, loading, error, selectedId, onSelect }) {
  return (
    <Box data-testid="stock-balances">
      {loading && !balances.length && <LinearProgress />}
      {error && !loading && <Alert severity="error">{errorMessage(error, 'Gagal memuat saldo tangki')}</Alert>}
      <Grid container spacing={1.5}>
        {balances.map((b) => (
          <Grid key={b.tankId} item xs={6} sm={4} md={3} lg={1.7}>
            <Box
              component="button"
              type="button"
              onClick={() => onSelect(String(b.tankId))}
              aria-label={`Lihat kartu stok ${b.kode}`}
              sx={{
                width: 1,
                textAlign: 'left',
                cursor: 'pointer',
                p: 1.5,
                borderRadius: 1.5,
                border: 1,
                borderColor: String(b.tankId) === String(selectedId) ? 'primary.main' : 'divider',
                bgcolor: 'background.paper',
                color: 'text.primary',
                font: 'inherit'
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {b.kode}
              </Typography>
              <Typography variant="h5" sx={{ color: b.minus ? 'error.main' : 'text.primary', fontWeight: 700 }}>
                {formatNumber(b.saldo, 2, 2)} L
              </Typography>
              <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover', my: 0.75, overflow: 'hidden' }}>
                <Box sx={{ height: 1, width: `${fillPercent(b)}%`, bgcolor: b.minus ? 'error.main' : 'primary.main' }} />
              </Box>
              <Typography variant="caption" color="text.secondary">
                {b.kapasitas ? `Kapasitas ${formatNumber(b.kapasitas, 0)} L${b.persen !== null ? ` · ${formatNumber(b.persen, 1)}%` : ''}` : 'Kapasitas -'}
              </Typography>
              {!b.adaSaldoAwal && (
                <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>
                  Belum ada saldo awal
                </Typography>
              )}
              {b.minus && (
                <Typography variant="caption" color="error" sx={{ display: 'block' }}>
                  Saldo minus — data belum lengkap
                </Typography>
              )}
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

function CardTab({ tanks, tankId, setTankId, initialRange }) {
  const [dari, setDari] = useState(initialRange?.dari || monthStart());
  const [sampai, setSampai] = useState(initialRange?.sampai || todayWita());
  const [busy, setBusy] = useState(false);
  const filterErr = validateCardFilter({ tankId, dari, sampai });
  const params = useMemo(() => (filterErr.tankId || filterErr.dari ? {} : { tank_id: tankId, dari, sampai }), [tankId, dari, sampai, filterErr.tankId, filterErr.dari]);
  const { raw, loading, error, mutate } = useStockCard(params);
  const card = useMemo(() => normalizeCard(raw), [raw]);
  const mismatch = useMemo(() => firstRunningMismatch(card), [card]);

  const onExcel = async () => {
    setBusy(true);
    try {
      const { blob, filename } = await downloadStockCardXlsx({ tank_id: tankId, dari, sampai }, cardFilename(card, tanks.find((t) => String(t.id) === String(tankId))?.kode));
      saveBlob(blob, filename);
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengunduh Excel'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'flex-start' }}>
        <TextField select size="small" label="Tangki" value={tankId} onChange={(e) => setTankId(e.target.value)} error={!!filterErr.tankId} helperText={filterErr.tankId || ' '} sx={{ minWidth: 180 }}>
          {tanks.map((t) => (
            <MenuItem key={t.id} value={String(t.id)}>
              {t.kode}
              {t.nama ? ` · ${t.nama}` : ''}
            </MenuItem>
          ))}
        </TextField>
        <TextField size="small" type="date" label="Dari" value={dari} onChange={(e) => setDari(e.target.value)} InputLabelProps={{ shrink: true }} error={!!filterErr.dari} helperText={filterErr.dari || ' '} sx={{ minWidth: 160 }} />
        <TextField size="small" type="date" label="Sampai" value={sampai} onChange={(e) => setSampai(e.target.value)} InputLabelProps={{ shrink: true }} helperText=" " sx={{ minWidth: 160 }} />
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" onClick={onExcel} disabled={busy || !params.tank_id} sx={{ ...nowrap, width: { xs: 1, md: 'auto' } }}>
          {busy ? 'Mengunduh…' : 'Unduh Excel'}
        </Button>
      </Stack>

      {!params.tank_id && <Typography color="text.secondary">Pilih tangki (atau klik salah satu kartu saldo) untuk melihat kartu stok.</Typography>}
      {loading && <LinearProgress />}
      {error && !loading && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
          {errorMessage(error, 'Gagal memuat kartu stok')}
        </Alert>
      )}
      {mismatch >= 0 && (
        <Alert severity="warning">Saldo berjalan baris ke-{mismatch + 1} tidak sama dengan hitungan saldo awal + masuk − keluar. Angka ditampilkan apa adanya dari server.</Alert>
      )}

      {card && (
        <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 860 }} data-testid="stock-card-table">
            <TableHead>
              <TableRow>
                <TableCell sx={nowrap}>Tanggal</TableCell>
                <TableCell sx={nowrap}>Jam</TableCell>
                <TableCell sx={nowrap}>Sumber</TableCell>
                <TableCell sx={nowrap}>Referensi</TableCell>
                <TableCell align="right" sx={nowrap}>Masuk (L)</TableCell>
                <TableCell align="right" sx={nowrap}>Keluar (L)</TableCell>
                <TableCell align="right" sx={nowrap}>Saldo (L)</TableCell>
                <TableCell>Keterangan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell colSpan={6} sx={{ fontWeight: 600 }}>
                  Saldo awal periode
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {formatNumber(card.saldoAwalPeriode, 2, 2)}
                </TableCell>
                <TableCell />
              </TableRow>
              {!card.rows.length && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Belum ada mutasi pada periode ini.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {card.rows.map((r) => (
                <TableRow key={r.id} hover>
                  <TableCell sx={nowrap}>{formatDate(r.tanggal)}</TableCell>
                  <TableCell sx={nowrap}>{r.jam ? r.jam.replace(':', '.') : '-'}</TableCell>
                  <TableCell sx={nowrap}>
                    <Chip size="small" variant="light" label={r.sumberLabel} color={r.sumber === 'KOREKSI' ? 'warning' : r.masuk > 0 ? 'success' : 'default'} />
                  </TableCell>
                  <TableCell sx={nowrap}>
                    {r.link ? (
                      <Typography component={NextLink} href={r.link} color="primary" variant="body2">
                        {r.refNomor || 'Lihat'}
                      </Typography>
                    ) : (
                      r.refNomor || '-'
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ color: r.masuk > 0 ? 'success.main' : 'text.disabled' }}>
                    {r.masuk > 0 ? signedLiter(r.masuk, 0) : '-'}
                  </TableCell>
                  <TableCell align="right" sx={{ color: r.keluar > 0 ? 'error.main' : 'text.disabled' }}>
                    {r.keluar > 0 ? signedLiter(0, r.keluar) : '-'}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, color: r.saldo < 0 ? 'error.main' : 'text.primary' }}>
                    {formatNumber(r.saldo, 2, 2)}
                  </TableCell>
                  <TableCell>{r.keterangan || '-'}</TableCell>
                </TableRow>
              ))}
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell colSpan={4} sx={{ fontWeight: 700 }}>
                  Total periode
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {formatNumber(card.totalMasuk, 2, 2)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {formatNumber(card.totalKeluar, 2, 2)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {formatNumber(card.saldoAkhir, 2, 2)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}

function OpeningTab({ canInsert, canUpdate, onSaved }) {
  const { raw, loading, error, mutate } = useStockOpenings();
  const openings = useMemo(() => normalizeOpenings(raw), [raw]);
  const [tankId, setTankId] = useState('');
  const o = openings.find((x) => String(x.tankId) === String(tankId)) || null;
  const [values, setValues] = useState(EMPTY_OPENING_FORM());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const { tank } = useTankDetail(o && o.inputVia === 'SONDING' ? o.tankId : null);

  useEffect(() => {
    setValues(EMPTY_OPENING_FORM(o));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tankId, raw]);

  const preview = o && o.inputVia === 'SONDING' && values.sonding ? openingPreview(tank, values.sonding) : null;
  const allowed = o ? (o.sudahAda ? canUpdate : canInsert) : false;
  const locked = !!o?.terkunci;

  const submit = async () => {
    const e = validateOpeningForm(o, values);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await saveStockOpening(o.sudahAda, toOpeningPayload(o, values));
      notify('success', `Saldo awal ${o.kode} tersimpan.`);
      await mutate();
      onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors({ tanggal: fe.tanggal, sonding: fe.sonding_cm, liter: fe.liter, keterangan: fe.keterangan });
      notify('error', errorMessage(err, 'Gagal menyimpan saldo awal'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="body2" color="text.secondary">
        Saldo awal per tangki pada {formatDate(OPENING_DATE)}. Tangki bertera/tabel diisi lewat sonding (cm), fuel truck tanpa tera diisi liter langsung. Saldo awal dapat diubah selama belum ada transaksi lain pada tangki itu.
      </Typography>
      {loading && <LinearProgress />}
      {error && !loading && <Alert severity="error">{errorMessage(error, 'Gagal memuat saldo awal')}</Alert>}
      <TextField select size="small" label="Tangki" value={tankId} onChange={(e) => setTankId(e.target.value)} error={!!errors.tankId}>
        {openings.map((x) => (
          <MenuItem key={x.tankId} value={String(x.tankId)}>
            {x.kode}
            {x.nama ? ` · ${x.nama}` : ''} — {x.sudahAda ? 'sudah ada' : 'belum ada'}
          </MenuItem>
        ))}
      </TextField>
      {o && (
        <>
          <Alert severity={o.sudahAda ? 'info' : 'warning'}>{openingStatusText(o)}</Alert>
          {locked && <Alert severity="warning" data-testid="opening-locked">Terkunci: sudah ada transaksi lain pada tangki {o.kode}. Saldo awal tidak dapat diubah.</Alert>}
          <TextField size="small" type="date" label="Tanggal" value={values.tanggal} onChange={(e) => setValues((v) => ({ ...v, tanggal: e.target.value }))} InputLabelProps={{ shrink: true }} inputProps={{ min: OPENING_DATE }} error={!!errors.tanggal} helperText={errors.tanggal || ' '} disabled={locked} />
          {o.inputVia === 'SONDING' ? (
            <Box>
              <TextField fullWidth size="small" label="Sonding (cm)" value={values.sonding} onChange={(e) => setValues((v) => ({ ...v, sonding: e.target.value }))} inputProps={{ inputMode: 'decimal' }} error={!!errors.sonding} helperText={errors.sonding || ' '} disabled={locked} />
              {preview && (
                <Typography variant="body2" color={preview.ok ? 'primary' : 'error'} sx={{ fontWeight: 600 }} data-testid="opening-preview">
                  {preview.ok ? `→ ${formatNumber(preview.liter, 2, 2)} liter (pratinjau; angka resmi dihitung server)` : preview.message}
                </Typography>
              )}
            </Box>
          ) : (
            <TextField fullWidth size="small" label="Liter (langsung)" value={values.liter} onChange={(e) => setValues((v) => ({ ...v, liter: e.target.value }))} inputProps={{ inputMode: 'decimal' }} error={!!errors.liter} helperText={errors.liter || 'Tangki tanpa tera/tabel'} disabled={locked} />
          )}
          <TextField fullWidth size="small" label="Keterangan" value={values.keterangan} onChange={(e) => setValues((v) => ({ ...v, keterangan: e.target.value }))} error={!!errors.keterangan} helperText={errors.keterangan || ' '} disabled={locked} />
          {!allowed && !locked && <Alert severity="info">Anda tidak memiliki izin {o.sudahAda ? 'mengubah' : 'menambah'} saldo awal.</Alert>}
          <Button variant="contained" onClick={submit} disabled={saving || locked || !allowed} sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}>
            {saving ? 'Menyimpan…' : o.sudahAda ? 'Ubah saldo awal' : 'Simpan saldo awal'}
          </Button>
        </>
      )}
    </Stack>
  );
}

function LabelTab() {
  const [q, setQ] = useState('');
  const debounced = useDebouncedValue(q, 350);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [units, setUnits] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!debounced || debounced.trim().length < 2) {
      setOptions([]);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    lookupEquipment(debounced.trim())
      .then((res) => !cancelled && setOptions(normalizeEquipmentList(res)))
      .catch(() => !cancelled && setOptions([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const onDownload = async () => {
    setBusy(true);
    try {
      const { blob, filename } = await downloadEquipmentLabelsPdf(labelIdsParam(units), labelFilename(units));
      saveBlob(blob, filename);
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengunduh label QR'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="body2" color="text.secondary">
        Pilih unit dari master equipment, lalu unduh PDF label QR (8 label per halaman A4). Tempel label di unit agar bisa dipindai di form Solar Keluar.
      </Typography>
      <Autocomplete
        size="small"
        options={options}
        loading={loading}
        value={null}
        inputValue={q}
        onInputChange={(_, v, reason) => reason !== 'reset' && setQ(v)}
        onChange={(_, v) => {
          if (v) setUnits((list) => addLabelUnit(list, v));
          setQ('');
        }}
        getOptionLabel={equipmentLabel}
        isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
        filterOptions={(x) => x}
        noOptionsText={q.trim().length < 2 ? 'Ketik minimal 2 huruf kode/nama unit' : 'Unit tidak ditemukan'}
        renderInput={(p) => <TextField {...p} label="Cari unit (kode / nama)" />}
      />
      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap data-testid="label-units">
        {units.map((u) => (
          <Chip key={u.id} label={equipmentLabel(u)} onDelete={() => setUnits((list) => list.filter((x) => x.id !== u.id))} />
        ))}
        {!units.length && <Typography color="text.secondary">Belum ada unit dipilih.</Typography>}
      </Stack>
      {units.length >= LABEL_MAX && <Alert severity="info">Maksimal {LABEL_MAX} unit per PDF.</Alert>}
      <Button variant="contained" disabled={!units.length || busy} onClick={onDownload} sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}>
        {busy ? 'Menyiapkan PDF…' : `Unduh PDF label${units.length ? ` (${units.length})` : ''}`}
      </Button>
    </Stack>
  );
}

function StockContent() {
  const searchParams = useSearchParams();
  // Query awal dari tautan Laporan Mutasi Stok: ?tank_id=&dari=&sampai= (hanya nilai awal).
  const [initial] = useState(() => parseCardQuery((k) => searchParams.get(k)));
  const { access, accessLoading } = useStockAccess();
  const { raw, loading, error, mutate } = useStockBalances();
  const balances = useMemo(() => normalizeBalances(raw), [raw]);
  const [tanks, setTanks] = useState([]);
  const [tankId, setTankId] = useState(initial.tankId);
  const [tab, setTab] = useState('card');

  useEffect(() => {
    let cancelled = false;
    fetchTankOptions()
      .then((rows) => !cancelled && setTanks(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!accessLoading && access && !access.read) {
    return (
      <MainCard>
        <Alert severity="warning">Anda tidak memiliki izin melihat Stok Solar.</Alert>
      </MainCard>
    );
  }

  const selectTank = (id) => {
    setTankId(id);
    setTab('card');
  };

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">
          Stok Solar
        </Typography>
        <BalanceCards balances={balances} loading={loading} error={error} selectedId={tankId} onSelect={selectTank} />
        <MainCard content={false}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ px: { xs: 0.5, md: 2 }, maxWidth: '100%', borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { minWidth: 0, px: { xs: 1.5, md: 2 } } }}>
            <Tab value="card" label="Kartu Stok" />
            <Tab value="opening" label="Saldo Awal" />
            <Tab value="labels" label="Label QR Unit" />
          </Tabs>
          <Box sx={{ p: { xs: 2, md: 2.5 } }}>
            {tab === 'card' && <CardTab tanks={tanks} tankId={tankId} setTankId={setTankId} initialRange={initial} />}
            {tab === 'opening' && <OpeningTab canInsert={!!access?.insert} canUpdate={!!access?.update} onSaved={() => mutate()} />}
            {tab === 'labels' && <LabelTab />}
          </Box>
        </MainCard>
        <Typography variant="caption" color="text.secondary">
          Saldo minus ({MINUS}) berarti data belum lengkap. Kartu stok ditulis otomatis dari Penerimaan terverifikasi, Solar Keluar, dan Transfer.
        </Typography>
      </Stack>
    </Box>
  );
}

export default function StockScreen() {
  return (
    <Suspense fallback={null}>
      <StockContent />
    </Suspense>
  );
}
