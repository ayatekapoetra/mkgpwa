import { Stack, Typography, FormControl, TextField, Autocomplete, InputAdornment } from '@mui/material';
import { useKeuCoaOptions } from 'api/akun-kas-bank';
import InputSkeleton from './InputSkeleton';

/**
 * Pilihan akun KEU (keu_coa) untuk initial mapping kas/bank.
 * Hanya akun ASSET aktif & postable pada unit bisnis yang sama (difilter di backend).
 * Bila tabel keu_coa tidak tersedia di server, jatuh ke input teks bebas (divalidasi KEU nanti).
 */
const OptionKeuCoa = ({
  type = 'bank',
  bisnisId = '',
  value = '',
  label = 'Akun KEU',
  name = 'keu_coa_code',
  error = null,
  touched = false,
  disabled = false,
  startAdornment = null,
  setFieldValue
}) => {
  const { keuCoas, keuCoaVerified, keuCoaLoading } = useKeuCoaOptions(type, bisnisId);

  if (bisnisId && keuCoaLoading) {
    return <InputSkeleton height={40} />;
  }

  const adornment = startAdornment ? <InputAdornment position="start">{startAdornment}</InputAdornment> : null;

  if (!keuCoaVerified) {
    return (
      <TextField
        fullWidth
        label={label}
        name={name}
        value={value || ''}
        disabled={disabled}
        onChange={(e) => setFieldValue(name, e.target.value)}
        error={touched && Boolean(error)}
        helperText={(touched && error) || 'Daftar akun KEU tidak tersedia di server ini. Isi kode akun KEU secara manual.'}
        InputProps={{ startAdornment: adornment }}
      />
    );
  }

  const selected = keuCoas.find((option) => String(option.coa_code) === String(value)) || null;
  const unknownValue = value && !selected;
  const noOptions = Boolean(bisnisId) && keuCoas.length === 0;

  let helper = 'Opsional. Usulan awal mapping ke akun KEU; posting tetap memakai mapping di KEU.';
  if (!bisnisId) helper = 'Pilih unit bisnis terlebih dahulu.';
  else if (noOptions) helper = 'Unit bisnis ini belum memiliki akun KEU (tidak ikut integrasi akunting).';
  else if (unknownValue) helper = `Kode tersimpan '${value}' tidak ada di daftar akun KEU aktif unit bisnis ini.`;

  return (
    <Stack justifyContent="flex-start" alignItems="flex-start">
      <FormControl fullWidth variant="outlined">
        <Autocomplete
          fullWidth
          disabled={disabled || !bisnisId || noOptions}
          options={keuCoas}
          value={selected}
          onChange={(_e, newValue) => setFieldValue(name, newValue?.coa_code || '')}
          isOptionEqualToValue={(option, current) => String(option?.coa_code) === String(current?.coa_code)}
          getOptionLabel={(option) => (option ? `${option.coa_code} - ${option.name}` : '')}
          sx={{ '& .MuiInputBase-root': { py: 0.9 } }}
          renderOption={(props, option) => (
            <li {...props} key={option.coa_code}>
              <Stack>
                <Typography variant="body" sx={{ fontWeight: 700 }}>
                  {option.coa_code} - {option.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {option.company_code}
                </Typography>
              </Stack>
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label={label}
              error={(touched && Boolean(error)) || Boolean(unknownValue)}
              helperText={(touched && error) || helper}
              InputProps={{
                ...params.InputProps,
                startAdornment: adornment && (
                  <>
                    {adornment}
                    {params.InputProps.startAdornment}
                  </>
                )
              }}
            />
          )}
        />
      </FormControl>
    </Stack>
  );
};

export default OptionKeuCoa;
