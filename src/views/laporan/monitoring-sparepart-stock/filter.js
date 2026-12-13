'use client';

import { useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';

import { useMonitoringSparepartStockOptions } from 'api/monitoring-sparepart-stock';
import useDebouncedValue from 'hooks/useDebouncedValue';

// Rack dicari di server: satu gudang bisa punya ratusan rack (G-KDLDT 203), jadi daftar tidak dimuat penuh.
const RACK_MIN_SEARCH = 3;
const RACK_SEARCH_DELAY = 400;
const RACK_SEARCH_LIMIT = 50;

const optionId = (option) => String(option?.id ?? '');
const optionLabel = (option) => option?.label || [option?.code, option?.name].filter(Boolean).join(' - ') || optionId(option);
const selectedOption = (options, selected) => options.find((option) => optionId(option) === String(selected)) || null;

function OptionField({ label, result, value, onChange, disabled = false }) {
  return (
    <Autocomplete
      options={result.options}
      loading={result.loading}
      value={selectedOption(result.options, value)}
      onChange={(_, option) => onChange(option ? optionId(option) : '')}
      isOptionEqualToValue={(option, selected) => optionId(option) === optionId(selected)}
      getOptionLabel={optionLabel}
      disabled={disabled}
      renderInput={(input) => (
        <TextField
          {...input}
          label={label}
          error={Boolean(result.error)}
          helperText={result.error ? `Gagal memuat opsi ${label.toLowerCase()}` : ''}
          InputProps={{
            ...input.InputProps,
            endAdornment: <>{result.loading ? <CircularProgress size={18} /> : null}{input.InputProps.endAdornment}</>
          }}
        />
      )}
    />
  );
}

/**
 * Rack dengan pencarian server: request dikirim setelah user mengetik >= 3 karakter (debounce),
 * hasil tidak difilter ulang di browser. Label rack terpilih disimpan di filter (`rack_label`)
 * agar tetap tampil saat drawer dibuka lagi tanpa memuat daftar rack.
 */
function RackField({ bisnisId, gudangId, value, label, onChange }) {
  const selected = value ? { id: value, label: label || `Rack #${value}` } : null;
  const [inputValue, setInputValue] = useState(selected ? optionLabel(selected) : '');
  const [term, setTerm] = useState('');
  const search = useDebouncedValue(term.trim(), RACK_SEARCH_DELAY);
  const enabled = Boolean(gudangId) && search.length >= RACK_MIN_SEARCH;
  const result = useMonitoringSparepartStockOptions('racks', enabled, {
    bisnis_id: bisnisId,
    gudang_id: gudangId,
    search,
    limit: RACK_SEARCH_LIMIT
  });
  const typing = term.trim().length >= RACK_MIN_SEARCH && term.trim() !== search;
  const loading = typing || (enabled && result.loading);
  const found = enabled ? result.options : [];
  // opsi terpilih ikut disertakan agar Autocomplete tidak menganggap value tidak valid
  const options = selected && !found.some((option) => optionId(option) === optionId(selected)) ? [selected, ...found] : found;

  let noOptionsText = 'Rack tidak ditemukan';
  if (term.trim().length < RACK_MIN_SEARCH) noOptionsText = `Ketik minimal ${RACK_MIN_SEARCH} karakter kode/nama rack`;
  else if (loading) noOptionsText = 'Mencari rack...';

  return (
    <Autocomplete
      options={options}
      value={selected}
      inputValue={inputValue}
      loading={loading}
      disabled={!gudangId}
      filterOptions={(list) => list}
      noOptionsText={noOptionsText}
      loadingText="Mencari rack..."
      onChange={(_, option) => onChange(option ? { rack_id: optionId(option), rack_label: optionLabel(option) } : { rack_id: '', rack_label: '' })}
      onInputChange={(_, text, reason) => {
        setInputValue(text);
        // 'reset' = MUI mengisi teks dari opsi terpilih; bukan ketikan user, jangan dicari
        if (reason === 'input') setTerm(text);
        if (reason === 'clear') setTerm('');
      }}
      isOptionEqualToValue={(option, current) => optionId(option) === optionId(current)}
      getOptionLabel={optionLabel}
      renderInput={(input) => (
        <TextField
          {...input}
          label="Rack"
          placeholder={gudangId ? `Ketik min. ${RACK_MIN_SEARCH} karakter` : 'Pilih warehouse dulu'}
          error={Boolean(enabled && result.error)}
          helperText={
            enabled && result.error
              ? 'Gagal memuat opsi rack'
              : found.length >= RACK_SEARCH_LIMIT
                ? `Menampilkan ${RACK_SEARCH_LIMIT} hasil pertama, perjelas pencarian`
                : ''
          }
          InputProps={{
            ...input.InputProps,
            endAdornment: <>{loading ? <CircularProgress size={18} /> : null}{input.InputProps.endAdornment}</>
          }}
        />
      )}
    />
  );
}

export default function MonitoringSparepartStockFilter({ open, count, draftParams, setDraftParams, onApply, onReset, onClose }) {
  const businesses = useMonitoringSparepartStockOptions('businesses', open, { limit: 100 });
  const warehouses = useMonitoringSparepartStockOptions('warehouses', open, { bisnis_id: draftParams.bisnis_id, limit: 100 });
  const update = (values) => setDraftParams((previous) => ({ ...previous, ...values }));

  return (
    <SwipeableDrawer anchor="right" open={open} onOpen={() => {}} onClose={onClose} PaperProps={{ sx: { maxWidth: '100%' } }}>
      <Stack sx={{ width: { xs: '100vw', sm: 500 }, minHeight: '100%' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
          <Stack><Typography variant="h5">Filter Stock Monitoring</Typography><Typography variant="caption" color="text.secondary">{count.toLocaleString('id-ID')} data pada filter aktif</Typography></Stack>
          <IconButton aria-label="Tutup filter" onClick={onClose}><CloseIcon /></IconButton>
        </Stack>
        <Divider />
        <Grid container spacing={2} sx={{ p: 2, flex: 1, alignContent: 'flex-start' }}>
          <Grid item xs={12}><OptionField label="Bisnis" result={businesses} value={draftParams.bisnis_id} onChange={(value) => update({ bisnis_id: value, gudang_id: '', rack_id: '', rack_label: '' })} /></Grid>
          <Grid item xs={12}><OptionField label="Warehouse" result={warehouses} value={draftParams.gudang_id} onChange={(value) => update({ gudang_id: value, rack_id: '', rack_label: '' })} /></Grid>
          <Grid item xs={12}>
            {/* key: ganti gudang / reset filter mengosongkan teks pencarian rack */}
            <RackField
              key={`${draftParams.gudang_id}:${draftParams.rack_id ? 'set' : 'empty'}`}
              bisnisId={draftParams.bisnis_id}
              gudangId={draftParams.gudang_id}
              value={draftParams.rack_id}
              label={draftParams.rack_label}
              onChange={update}
            />
          </Grid>
          <Grid item xs={12}><Divider><Typography variant="caption" color="text.secondary">PENCARIAN BARANG</Typography></Divider></Grid>
          <Grid item xs={12}><TextField fullWidth label="Kode Barang" value={draftParams.kode} onChange={(event) => update({ kode: event.target.value.slice(0, 200) })} inputProps={{ maxLength: 200 }} /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Part Number" value={draftParams.numpart} onChange={(event) => update({ numpart: event.target.value.slice(0, 200) })} inputProps={{ maxLength: 200 }} /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Nama Barang" value={draftParams.nama} onChange={(event) => update({ nama: event.target.value.slice(0, 200) })} inputProps={{ maxLength: 200 }} /></Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Switch checked={draftParams.stock_used_zero} onChange={(event) => update({ stock_used_zero: event.target.checked })} />}
              label="Hanya item dengan Stock Used = 0"
            />
            <Typography variant="caption" color="text.secondary" display="block">Filter ini berlaku pada tabel, summary, PDF, dan Excel.</Typography>
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel control={<Switch checked={draftParams.is_min_stok} onChange={(event) => update({ is_min_stok: event.target.checked })} />} label="Hanya barang dengan minimum stock saat export" />
            <Typography variant="caption" color="text.secondary" display="block">Opsi ini hanya memengaruhi PDF dan Excel, sesuai aturan laporan.</Typography>
          </Grid>
        </Grid>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2 }}>
          <Button fullWidth variant="outlined" color="secondary" onClick={onReset}>Reset</Button>
          <Button fullWidth variant="contained" onClick={onApply}>Apply Filter</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
