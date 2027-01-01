'use client';

import { useEffect, useState } from 'react';
import { Box, Button, Divider, MenuItem, Stack, SwipeableDrawer, TextField, Typography } from '@mui/material';

import { assetEndpoints, useAssetList } from 'api/asset-purchases';
import { FINANCED_TYPES, humanize } from './presentation';

const CONTRACT_STATUSES = ['DRAFT', 'ACTIVE', 'SUSPENDED', 'RESTRUCTURED', 'SETTLEMENT_PENDING', 'OWNERSHIP_TRANSFER_PENDING', 'COMPLETED', 'DEFAULTED'];
export const EMPTY_FILTERS = { search: '', status: '', provider_id: '', financing_type: '' };

/** Drawer filter daftar Kontrak Pembiayaan (pola Pembelian Aset). */
export default function ContractFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS, ...params });
  const providers = useAssetList(assetEndpoints.providers, { page: 1, per_page: 100 }, open);

  useEffect(() => {
    if (open) setDraft({ ...EMPTY_FILTERS, ...params });
  }, [open, params]);

  const handleChange = (name) => (event) => setDraft((current) => ({ ...current, [name]: event.target.value }));
  // Nilai tersimpan baru dipakai setelah pilihannya dimuat, agar Select tidak menerima nilai di luar daftar.
  const providerValue = providers.rows.some((row) => String(row.id) === String(draft.provider_id)) ? String(draft.provider_id) : '';

  return (
    <SwipeableDrawer anchor="right" open={open} onClose={onClose} onOpen={() => undefined} disableSwipeToOpen PaperProps={{ sx: { width: { xs: '100%', sm: 430 } } }}>
      <Stack sx={{ height: '100%' }}>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="h5">Filter Kontrak Pembiayaan</Typography>
          <Typography variant="caption" color="text.secondary">Atur kriteria lalu terapkan filter</Typography>
        </Box>
        <Divider />
        <Stack spacing={2} sx={{ p: 2.5, flex: 1, overflowY: 'auto' }}>
          <TextField label="Cari" placeholder="Nomor kontrak, pengajuan, atau leasing" value={draft.search || ''} onChange={handleChange('search')} />
          <TextField select label="Status" value={draft.status || ''} onChange={handleChange('status')}>
            <MenuItem value="">Semua status</MenuItem>
            {CONTRACT_STATUSES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
          </TextField>
          <TextField select label="Perusahaan leasing" value={providerValue} onChange={handleChange('provider_id')} error={Boolean(providers.error)} helperText={providers.error ? 'Daftar leasing gagal dimuat' : ''}>
            <MenuItem value="">Semua leasing</MenuItem>
            {providers.rows.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.nama_legal}</MenuItem>)}
          </TextField>
          <TextField select label="Pembiayaan" value={draft.financing_type || ''} onChange={handleChange('financing_type')}>
            <MenuItem value="">Semua skema</MenuItem>
            {FINANCED_TYPES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
          </TextField>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button fullWidth variant="outlined" onClick={() => { setDraft(EMPTY_FILTERS); onReset(); }}>Reset</Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)} data-testid="contract-filter-apply">Terapkan</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
