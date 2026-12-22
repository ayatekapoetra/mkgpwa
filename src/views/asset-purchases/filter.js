'use client';

import { useEffect, useState } from 'react';
import { Box, Button, Divider, MenuItem, Stack, SwipeableDrawer, TextField, Typography } from '@mui/material';

import { ASSET_TYPES, FINANCING_TYPES, humanize } from './presentation';

// PRD Pembelian Aset v1.1 §21.1 — status yang benar-benar dipakai.
export const PURCHASE_STATUSES = ['DRAFT', 'IN_APPROVAL', 'RETURNED', 'APPROVED', 'PROCUREMENT', 'FINANCING_REVIEW', 'CONTRACTED', 'ACCEPTED', 'CAPITALIZATION_PENDING', 'COMPLETED', 'REJECTED', 'CANCELLED'];
export const EMPTY_FILTERS = { search: '', status: '', asset_type: '', financing_type: '' };

/** Drawer filter daftar Pembelian Aset (pola Orders Payments). */
export default function AssetPurchaseFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS, ...params });

  useEffect(() => {
    if (open) setDraft({ ...EMPTY_FILTERS, ...params });
  }, [open, params]);

  const handleChange = (name) => (event) => setDraft((current) => ({ ...current, [name]: event.target.value }));

  return (
    <SwipeableDrawer anchor="right" open={open} onClose={onClose} onOpen={() => undefined} disableSwipeToOpen PaperProps={{ sx: { width: { xs: '100%', sm: 430 } } }}>
      <Stack sx={{ height: '100%' }}>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="h5">Filter Pembelian Aset</Typography>
          <Typography variant="caption" color="text.secondary">Atur kriteria lalu terapkan filter</Typography>
        </Box>
        <Divider />
        <Stack spacing={2} sx={{ p: 2.5, flex: 1, overflowY: 'auto' }}>
          <TextField label="Cari" placeholder="Nomor atau tujuan pengajuan" value={draft.search || ''} onChange={handleChange('search')} />
          <TextField select label="Status" value={draft.status || ''} onChange={handleChange('status')}>
            <MenuItem value="">Semua status</MenuItem>
            {PURCHASE_STATUSES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
          </TextField>
          <TextField select label="Jenis aset" value={draft.asset_type || ''} onChange={handleChange('asset_type')}>
            <MenuItem value="">Semua aset</MenuItem>
            {ASSET_TYPES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
          </TextField>
          <TextField select label="Pembiayaan" value={draft.financing_type || ''} onChange={handleChange('financing_type')}>
            <MenuItem value="">Semua skema</MenuItem>
            {FINANCING_TYPES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
          </TextField>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button fullWidth variant="outlined" onClick={() => { setDraft(EMPTY_FILTERS); onReset(); }}>Reset</Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)} data-testid="asset-filter-apply">Terapkan</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
