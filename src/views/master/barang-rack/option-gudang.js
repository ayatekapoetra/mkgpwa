'use client';

import { Autocomplete, Box, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { House2 } from 'iconsax-react';

import { useBarangRackGudang } from 'api/barang-rack';

/**
 * Pilihan gudang aktif sesuai scope bisnis user (endpoint master barang-rack).
 * Nilai yang di-emit adalah id gudang dalam bentuk string ('' bila kosong).
 */
export default function OptionGudangRack({ value = '', onChange, label = 'Gudang', error, helperText, size = 'medium', disabled = false }) {
  const { gudang, gudangLoading } = useBarangRackGudang();
  const selected = gudang.find((g) => String(g.id) === String(value || '')) || null;

  return (
    <Autocomplete
      fullWidth
      size={size}
      disabled={disabled}
      loading={gudangLoading}
      options={gudang}
      value={selected}
      onChange={(_e, option) => onChange(option?.id != null ? String(option.id) : '')}
      isOptionEqualToValue={(option, v) => String(option.id) === String(v?.id)}
      getOptionLabel={(option) => [option?.kode, option?.nama].filter(Boolean).join(' - ')}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 1 }}>
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700}>
                {option.kode || '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {option.nama}
              </Typography>
            </Stack>
            {option.bisnis_initial ? (
              <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                {option.bisnis_initial}
              </Typography>
            ) : null}
          </Box>
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          error={Boolean(error)}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <>
                <InputAdornment position="start">
                  <House2 size={20} />
                </InputAdornment>
                {params.InputProps.startAdornment}
              </>
            )
          }}
        />
      )}
    />
  );
}
