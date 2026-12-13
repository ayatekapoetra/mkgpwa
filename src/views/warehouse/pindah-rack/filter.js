'use client';

import { useEffect, useMemo, useState } from 'react';

import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { CloseSquare } from 'iconsax-react';
import { useGetGudang } from 'api/gudang';

const statusOptions = [
  { value: '', label: 'Semua Status' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'VOID', label: 'Void' }
];

export default function FilterRackMoves({ count, data, setData, onReset, open, onClose }) {
  const [qInput, setQInput] = useState(data.q || '');
  const { data: gudangRows, dataLoading: gudangLoading } = useGetGudang();

  useEffect(() => setQInput(data.q || ''), [data.q]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setData((prev) => (prev.q === qInput ? prev : { ...prev, page: 1, q: qInput }));
    }, 300);
    return () => clearTimeout(timer);
  }, [qInput, setData]);

  const filterCount = useMemo(
    () => ['q', 'status', 'gudang_id', 'start_date', 'end_date'].filter((key) => Boolean(data[key])).length,
    [data]
  );

  const selectedGudang = useMemo(
    () => (gudangRows || []).find((item) => String(item.id) === String(data.gudang_id || '')) || null,
    [data.gudang_id, gudangRows]
  );

  const selectedStatus = useMemo(
    () => statusOptions.find((item) => item.value === (data.status || '')) || statusOptions[0],
    [data.status]
  );

  const dateError = data.start_date && data.end_date && data.start_date > data.end_date ? 'Tanggal awal melebihi tanggal akhir' : '';

  const handleReset = () => {
    setQInput('');
    if (onReset) {
      onReset();
    } else {
      setData((prev) => ({ ...prev, page: 1, q: '', status: '', gudang_id: '', start_date: '', end_date: '' }));
    }
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 360, p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5">Filter ({filterCount}) · {count || 0} data</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseSquare />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 2 }} />
        <Stack spacing={2.5}>
          <TextField
            label="Cari kode / alasan / barang"
            size="small"
            fullWidth
            value={qInput}
            onChange={(event) => setQInput(event.target.value)}
          />
          <Autocomplete
            options={statusOptions}
            value={selectedStatus}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.value === value?.value}
            onChange={(_, option) => setData((prev) => ({ ...prev, page: 1, status: option?.value || '' }))}
            renderInput={(params) => <TextField {...params} label="Status" size="small" />}
          />
          <Autocomplete
            options={gudangRows || []}
            value={selectedGudang}
            loading={gudangLoading}
            getOptionLabel={(option) => `${option.kode || '-'} - ${option.nama || '-'}`}
            isOptionEqualToValue={(option, value) => String(option.id) === String(value?.id)}
            onChange={(_, option) => setData((prev) => ({ ...prev, page: 1, gudang_id: option?.id || '' }))}
            renderInput={(params) => <TextField {...params} label="Gudang" size="small" />}
          />
          <TextField
            label="Tanggal dari"
            type="date"
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={data.start_date || ''}
            onChange={(event) => setData((prev) => ({ ...prev, page: 1, start_date: event.target.value }))}
          />
          <TextField
            label="Tanggal sampai"
            type="date"
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={data.end_date || ''}
            error={Boolean(dateError)}
            helperText={dateError || ' '}
            onChange={(event) => setData((prev) => ({ ...prev, page: 1, end_date: event.target.value }))}
          />
          <Button variant="outlined" color="secondary" onClick={handleReset} fullWidth>
            Reset Filter
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
}
