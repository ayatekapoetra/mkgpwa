'use client';

import { useMemo } from 'react';
import { Autocomplete, Box, TextField, Typography } from '@mui/material';

export const equipmentLabel = (option) => (option?.kode ? `${option.kode} - ${option.nama || ''}` : option?.nama || '');

const searchText = (option) =>
  [option?.kode, option?.nama, option?.kategori, option?.tipe, option?.manufaktur, option?.model].filter(Boolean).join(' ').toLowerCase();

const kategoriOf = (option) => String(option?.kategori || '').trim().toUpperCase() || 'TANPA KATEGORI';

const naturalCompare = (a, b) => String(a || '').localeCompare(String(b || ''), 'id', { numeric: true, sensitivity: 'base' });

/**
 * Cari di kode, nama, kategori, tipe, manufaktur, dan model.
 * Banyak equipment non-produksi tidak memuat kategori di kodenya (mis. KP "AC 04 - Tool",
 * TG "Tangki Pendam 01"), sehingga pencarian hanya pada label tidak menemukannya.
 * Frasa utuh diutamakan ("AC 0" → AC 02..AC 09); bila tidak ada, semua kata harus cocok ("kp shark").
 */
export function filterEquipmentOptions(options, { inputValue }) {
  const phrase = String(inputValue || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!phrase) return options;
  const phraseMatches = options.filter((option) => searchText(option).includes(phrase));
  if (phraseMatches.length || !phrase.includes(' ')) return phraseMatches;
  const terms = phrase.split(' ');
  return options.filter((option) => {
    const haystack = searchText(option);
    return terms.every((term) => haystack.includes(term));
  });
}

/** Urutkan per kategori lalu kode (natural) agar groupBy MUI menghasilkan satu grup per kategori. */
export function sortEquipments(list = []) {
  return [...list].sort((a, b) => naturalCompare(kategoriOf(a), kategoriOf(b)) || naturalCompare(a?.kode, b?.kode));
}

export default function EquipmentAutocomplete({ options = [], value, onChange, label = 'Equipment', textFieldProps = {}, ...rest }) {
  const sorted = useMemo(() => sortEquipments(options), [options]);

  return (
    <Autocomplete
      {...rest}
      options={sorted}
      value={value}
      onChange={onChange}
      groupBy={kategoriOf}
      filterOptions={filterEquipmentOptions}
      getOptionLabel={equipmentLabel}
      isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
      noOptionsText="Equipment tidak ditemukan (cari kode, nama, kategori, atau model)"
      renderOption={(props, option) => (
        <Box component="li" {...props} key={option.id}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap>
              {equipmentLabel(option)}
            </Typography>
            {option?.model || option?.manufaktur ? (
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {[option.manufaktur, option.model].filter(Boolean).join(' · ')}
              </Typography>
            ) : null}
          </Box>
        </Box>
      )}
      renderInput={(params) => <TextField {...params} label={label} size="small" {...textFieldProps} />}
    />
  );
}
