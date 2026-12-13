'use client';

import { Autocomplete, Box, Chip, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { Book1, MagicStar } from 'iconsax-react';

import InputSkeleton from 'components/InputSkeleton';
import { useKeuCoaChoices, useKeuCoaSuggestions } from 'api/master-coa';

const TYPE_LABEL = { ASSET: 'Aset', LIABILITY: 'Liabilitas', EQUITY: 'Ekuitas', REVENUE: 'Pendapatan', EXPENSE: 'Beban' };

/**
 * Pilih akun mkgkeu untuk COA mkgapp. Pilihan hanya akun aktif & postable pada unit bisnis yang sama
 * dan bertipe sesuai (Biaya → Beban, dst.). Saran dari kemiripan nama tampil sebagai chip di atas.
 */
export default function KeuCoaPicker({ bisnisId, coaTipe, coaName, value, onChange, disabled = false, error = '', integrated = true }) {
  const { choices, choicesVerified, choicesLoading } = useKeuCoaChoices(integrated ? bisnisId : '', coaTipe);
  const { suggestions } = useKeuCoaSuggestions(integrated && !disabled ? bisnisId : '', coaTipe, coaName);

  if (!integrated) {
    return (
      <Typography variant="body2" color="text.secondary">
        Unit bisnis ini belum memiliki COA di mkgkeu, jadi COA-nya belum bisa dipetakan.
      </Typography>
    );
  }
  if (!bisnisId || !coaTipe) {
    return (
      <Typography variant="body2" color="text.secondary">
        Pilih unit bisnis dan tipe akun terlebih dahulu.
      </Typography>
    );
  }
  if (choicesLoading) return <InputSkeleton height={40} />;

  if (!choicesVerified) {
    return (
      <TextField
        fullWidth
        label="Kode akun mkgkeu"
        value={value || ''}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.trim())}
        helperText="Daftar COA mkgkeu tidak tersedia di server ini; isi kode akun secara manual."
      />
    );
  }

  const selected = choices.find((c) => String(c.coa_code) === String(value)) || null;
  const unknown = value && !selected;
  const expected = choices[0]?.coa_type || null;
  const topSuggestions = suggestions.filter((s) => String(s.coa_code) !== String(value)).slice(0, 4);

  return (
    <Stack spacing={1.25}>
      {!disabled && topSuggestions.length ? (
        <Box>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.75 }}>
            <MagicStar size={15} variant="Bulk" />
            <Typography variant="caption" color="text.secondary">
              Saran berdasarkan nama akun — klik untuk memakai
            </Typography>
          </Stack>
          <Stack direction="row" gap={0.75} flexWrap="wrap">
            {topSuggestions.map((s) => (
              <Chip
                key={s.coa_code}
                size="small"
                variant="outlined"
                color={s.score >= 0.8 ? 'success' : 'primary'}
                onClick={() => onChange(s.coa_code)}
                label={`${s.coa_code} ${s.name}${s.score >= 0.8 ? ' · cocok' : ''}`}
              />
            ))}
          </Stack>
        </Box>
      ) : null}

      <Autocomplete
        fullWidth
        disabled={disabled}
        options={choices}
        value={selected}
        onChange={(_e, option) => onChange(option?.coa_code || '')}
        isOptionEqualToValue={(option, current) => String(option?.coa_code) === String(current?.coa_code)}
        getOptionLabel={(option) => (option ? `${option.coa_code} - ${option.name}` : '')}
        renderOption={(props, option) => (
          <li {...props} key={option.coa_code}>
            <Stack sx={{ width: '100%' }}>
              <Stack direction="row" justifyContent="space-between" spacing={1}>
                <Typography variant="body2" fontWeight={600}>
                  {option.coa_code} - {option.name}
                </Typography>
                {option.used_by ? (
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                    dipakai {option.used_by} COA
                  </Typography>
                ) : null}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {option.company_code} · {TYPE_LABEL[option.coa_type] || option.coa_type}
              </Typography>
            </Stack>
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Akun mkgkeu"
            error={Boolean(error) || Boolean(unknown)}
            helperText={
              error ||
              (unknown
                ? `Kode tersimpan '${value}' tidak ada di daftar akun mkgkeu yang aktif dan sesuai tipe. Pilih akun pengganti.`
                : expected
                  ? `Menampilkan akun ${TYPE_LABEL[expected] || expected} yang aktif di mkgkeu (${choices.length} akun).`
                  : 'Tidak ada akun mkgkeu yang sesuai tipe ini. Minta tim akunting membuatnya di mkgkeu.')
            }
            InputProps={{
              ...params.InputProps,
              startAdornment: (
                <>
                  <InputAdornment position="start">
                    <Book1 size={18} />
                  </InputAdornment>
                  {params.InputProps.startAdornment}
                </>
              )
            }}
          />
        )}
      />
    </Stack>
  );
}
