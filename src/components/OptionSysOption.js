import { Box, Stack, Typography, FormControl, TextField, Autocomplete, InputAdornment } from '@mui/material';
import { useSysOptions } from 'api/sysoptions';

const OptionSysOption = ({
  value = '',
  label = 'Options',
  name = 'nilai',
  group = '',
  error = null,
  touched = false,
  startAdornment = null,
  helperText = '',
  disabled = false,
  // 'small' = setinggi TextField size="small" (mis. form Mitra Bisnis); default tetap ukuran lama.
  size = undefined,
  setFieldValue = () => {}
}) => {
  const { data: array = [], dataLoading } = useSysOptions(group);

  const selectedOption = array.find((opt) => String(opt.nilai) === String(value)) || null;

  if (dataLoading) {
    return <div>Loading...</div>;
  }
  return (
    <Stack justifyContent="flex-start" alignItems="flex-start">
      <FormControl fullWidth variant="outlined">
        <Autocomplete
          fullWidth
          size={size}
          disabled={disabled}
          options={array}
          value={selectedOption}
          onChange={(e, newValue) => {
            setFieldValue(name, newValue ? newValue.nilai : '');
          }}
          isOptionEqualToValue={(option, val) => {
            // val bisa object (selectedOption) atau primitive (ketika controlled with primitive)
            const valComparable = val && (val.nilai ?? val);
            return String(option.nilai) === String(valComparable);
          }}
          getOptionLabel={(option) => {
            if (!option) return '';
            return option.teks ?? option.nilai ?? '';
          }}
          noOptionsText="Tidak ada opsi"
          sx={size === 'small' ? undefined : { '& .MuiInputBase-root': { py: 0.9 } }}
          renderOption={(props, option) => (
            <li {...props} key={`${option.id}-${option.label}`}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', pr: 1 }}>
                <Stack>
                  <Typography variant="body" sx={{ fontWeight: 700 }}>
                    {option.teks}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {option.group}
                  </Typography>
                </Stack>
              </Box>
            </li>
          )}
          renderInput={(params) => {
            return (
              <TextField
                {...params}
                label={label}
                error={touched && Boolean(error)}
                helperText={(touched && error) || helperText}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: startAdornment && (
                    <>
                      <InputAdornment position="start">{startAdornment}</InputAdornment>
                      {params.InputProps.startAdornment}
                    </>
                  )
                }}
              />
            );
          }}
        />
      </FormControl>
    </Stack>
  );
};

export default OptionSysOption;
