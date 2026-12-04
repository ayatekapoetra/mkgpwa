'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import moment from 'moment';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

import MainCard from 'components/MainCard';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import AlertNotification from 'components/@extended/AlertNotification';
import BtnBack from 'components/BtnBack';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import { useGetGudang } from 'api/gudang';
import { createRackMove, errorMessage, fetchRackContents, fetchRackMoveItems, fetchRackMoveRacks, useGetRackMoveAccess } from 'api/rack-move';
import { buildPayload, createEmptyLine, formatQty, linesFromRackContents, toOrderQty, uomOptions, validateLines } from './utils';

const breadcrumbLinks = [
  { title: 'Home', to: APP_DEFAULT_PATH },
  { title: 'Barang Pindah Rack', to: '/warehouse/pindah-rack' },
  { title: 'Buat', to: '/warehouse/pindah-rack/create' }
];

/** Label rack di dropdown + alasan tidak bisa dipilih. */
const rackLabel = (rack, { showStock = false, satuan = '' } = {}) => {
  const stock = showStock ? ` · stok ${formatQty(rack.stok)} ${satuan}` : '';
  return `${rack.kode}${rack.nama ? ` - ${rack.nama}` : ''}${stock}`;
};

const rackBlockReason = (rack, asSource) => {
  if (rack.opname_kode) return `sedang stok opname ${rack.opname_kode}`;
  if (asSource && rack.locked) return 'terkunci cycle time';
  return null;
};

function RackSelect({ label, value, racks, onChange, asSource, showStock = asSource, satuan, disabled, excludeId }) {
  return (
    <TextField select fullWidth size="small" label={label} value={value || ''} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
      {racks.length === 0 && <MenuItem value="" disabled>{asSource ? 'Tidak ada rack berstok' : 'Tidak ada rack'}</MenuItem>}
      {racks
        .filter((rack) => String(rack.id) !== String(excludeId || ''))
        .map((rack) => {
          const blocked = rackBlockReason(rack, asSource);
          return (
            <MenuItem key={rack.id} value={rack.id} disabled={Boolean(blocked)}>
              {rackLabel(rack, { showStock, satuan })}
              {blocked ? ` (${blocked})` : ''}
            </MenuItem>
          );
        })}
    </TextField>
  );
}

function BarangPicker({ gudangId, value, onChange, disabled }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const timer = useRef(null);

  useEffect(() => {
    if (!gudangId) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        setOptions(await fetchRackMoveItems({ gudang_id: gudangId, q: input }));
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [gudangId, input]);

  return (
    <Autocomplete
      size="small"
      options={options}
      value={value}
      loading={loading}
      disabled={disabled || !gudangId}
      filterOptions={(x) => x}
      getOptionLabel={(option) => `${option.kode} - ${option.nama}`}
      isOptionEqualToValue={(option, selected) => String(option.id) === String(selected?.id)}
      onInputChange={(_, text) => setInput(text)}
      onChange={(_, option) => onChange(option)}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          <Stack>
            <Typography variant="body2" fontWeight={600}>{option.kode} · stok {formatQty(option.stok)} {option.satuan}</Typography>
            <Typography variant="caption" color="text.secondary">{option.nama}{option.num_part ? ` · ${option.num_part}` : ''}</Typography>
          </Stack>
        </li>
      )}
      renderInput={(params) => <TextField {...params} label="Barang" placeholder="Cari kode / nama / part number" />}
    />
  );
}

export default function RackMoveFormScreen() {
  const router = useRouter();
  const { permissions, loading: accessLoading } = useGetRackMoveAccess();
  const { data: gudangRows, dataLoading: gudangLoading } = useGetGudang();

  const [header, setHeader] = useState({ trx_date: moment().format('YYYY-MM-DD'), gudang_id: '', mode: 'ITEM', alasan: '' });
  const [lines, setLines] = useState([createEmptyLine()]);
  const [racks, setRacks] = useState([]);
  const [rackPair, setRackPair] = useState({ from: '', to: '' });
  const [loadingContents, setLoadingContents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);

  const selectedGudang = useMemo(() => (gudangRows || []).find((row) => String(row.id) === String(header.gudang_id)) || null, [gudangRows, header.gudang_id]);

  // Semua rack aktif gudang (untuk rack tujuan & mode isi rack).
  useEffect(() => {
    if (!header.gudang_id) return setRacks([]);
    let active = true;
    fetchRackMoveRacks({ gudang_id: header.gudang_id })
      .then((rows) => active && setRacks(rows))
      .catch(() => active && setRacks([]));
    return () => { active = false; };
  }, [header.gudang_id]);

  const resetLines = () => {
    setLines(header.mode === 'RACK' ? [] : [createEmptyLine()]);
    setErrors([]);
  };

  const changeGudang = (gudang) => {
    setHeader((prev) => ({ ...prev, gudang_id: gudang?.id || '' }));
    setLines(header.mode === 'RACK' ? [] : [createEmptyLine()]);
    setRackPair({ from: '', to: '' });
    setErrors([]);
  };

  const changeMode = (_, mode) => {
    if (!mode) return;
    setHeader((prev) => ({ ...prev, mode }));
    setLines(mode === 'RACK' ? [] : [createEmptyLine()]);
    setRackPair({ from: '', to: '' });
    setErrors([]);
  };

  const updateLine = useCallback((key, patch) => setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line))), []);

  const selectBarang = async (line, barang) => {
    updateLine(line.key, { barang, uom: barang?.satuan || '', rack_from: '', sourceRacks: [], qty: '' });
    if (!barang) return;
    try {
      const rows = await fetchRackMoveRacks({ gudang_id: header.gudang_id, barang_id: barang.id });
      updateLine(line.key, { sourceRacks: rows.filter((rack) => Number(rack.stok) > 0) });
    } catch (error) {
      openNotification({ open: true, title: 'error', message: errorMessage(error, 'Gagal memuat rack barang'), alert: { color: 'error' } });
    }
  };

  const loadRackContents = async () => {
    if (!rackPair.from || !rackPair.to) return;
    setLoadingContents(true);
    try {
      const contents = await fetchRackContents({ gudang_id: header.gudang_id, rack_id: rackPair.from });
      const source = racks.find((rack) => String(rack.id) === String(rackPair.from)) || null;
      const next = linesFromRackContents(contents, rackPair.from, rackPair.to, source);
      setLines(next);
      if (!next.length) openNotification({ open: true, title: 'warning', message: 'Rack asal tidak berisi barang', alert: { color: 'warning' } });
    } catch (error) {
      openNotification({ open: true, title: 'error', message: errorMessage(error, 'Gagal memuat isi rack'), alert: { color: 'error' } });
    } finally {
      setLoadingContents(false);
    }
  };

  const handleSubmit = async () => {
    const problems = [];
    if (!header.gudang_id) problems.push('Gudang wajib dipilih');
    if (String(header.alasan || '').trim().length < 3) problems.push('Alasan pemindahan wajib diisi');
    problems.push(...validateLines(lines));
    setErrors(problems);
    if (problems.length) return;

    setSubmitting(true);
    try {
      const result = await createRackMove(buildPayload({ ...header, lines }));
      openNotification({ open: true, title: 'success', message: result.message, alert: { color: 'success' } });
      router.push(`/warehouse/pindah-rack/${result.data.id}`);
    } catch (error) {
      setErrors([errorMessage(error, 'Pindah rack gagal disimpan')]);
    } finally {
      setSubmitting(false);
    }
  };

  if (accessLoading || gudangLoading) {
    return <Stack sx={{ py: 8 }} alignItems="center"><CircularProgress size={28} /></Stack>;
  }
  if (permissions && !permissions.can_insert) {
    return <Alert severity="warning">Anda tidak memiliki akses untuk membuat pindah rack.</Alert>;
  }

  const isRackMode = header.mode === 'RACK';

  return (
    <Fragment>
      <Breadcrumbs custom heading="Pindah Rack" links={breadcrumbLinks} />
      <MainCard title={<BtnBack href="/warehouse/pindah-rack" />} content>
        <AlertNotification />
        <Grid container spacing={2}>
          <Grid item xs={12} md={2.5}>
            <TextField fullWidth size="small" type="date" label="Tanggal" InputLabelProps={{ shrink: true }} inputProps={{ max: moment().format('YYYY-MM-DD') }}
              value={header.trx_date} onChange={(event) => setHeader((prev) => ({ ...prev, trx_date: event.target.value }))} />
          </Grid>
          <Grid item xs={12} md={4}>
            <Autocomplete
              size="small"
              options={gudangRows || []}
              value={selectedGudang}
              getOptionLabel={(option) => `${option.kode || '-'} - ${option.nama || '-'}`}
              isOptionEqualToValue={(option, value) => String(option.id) === String(value?.id)}
              onChange={(_, option) => changeGudang(option)}
              renderInput={(params) => <TextField {...params} label="Gudang" />}
            />
          </Grid>
          <Grid item xs={12} md={5.5}>
            <ToggleButtonGroup exclusive size="small" color="primary" value={header.mode} onChange={changeMode}>
              <ToggleButton value="ITEM">Per barang</ToggleButton>
              <ToggleButton value="RACK">Pindah seluruh isi rack</ToggleButton>
            </ToggleButtonGroup>
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth size="small" label="Alasan pemindahan" placeholder="Mis. penataan ulang rack oli, rack rusak, konsolidasi lokasi"
              value={header.alasan} inputProps={{ maxLength: 255 }} onChange={(event) => setHeader((prev) => ({ ...prev, alasan: event.target.value }))} />
          </Grid>

          {isRackMode && (
            <Grid item xs={12}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
                <Box sx={{ flex: 1 }}>
                  <RackSelect label="Rack asal" value={rackPair.from} racks={racks} asSource showStock={false} disabled={!header.gudang_id}
                    onChange={(value) => { setRackPair((prev) => ({ ...prev, from: value })); setLines([]); }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <RackSelect label="Rack tujuan" value={rackPair.to} racks={racks} excludeId={rackPair.from} disabled={!header.gudang_id}
                    onChange={(value) => { setRackPair((prev) => ({ ...prev, to: value })); setLines((prev) => prev.map((line) => ({ ...line, rack_to: value }))); }} />
                </Box>
                <Button variant="outlined" onClick={loadRackContents} disabled={!rackPair.from || !rackPair.to || loadingContents}>
                  {loadingContents ? <CircularProgress size={18} /> : 'Muat isi rack'}
                </Button>
              </Stack>
            </Grid>
          )}

          <Grid item xs={12}>
            <Box sx={{ width: '100%', overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 1100, '& .MuiTableCell-root': { verticalAlign: 'top', px: 1 } }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 40 }}>#</TableCell>
                    <TableCell sx={{ minWidth: 300 }}>Barang</TableCell>
                    <TableCell sx={{ minWidth: 220 }}>Rack asal</TableCell>
                    <TableCell sx={{ minWidth: 200 }}>Rack tujuan</TableCell>
                    <TableCell sx={{ minWidth: 200 }}>Satuan</TableCell>
                    <TableCell sx={{ minWidth: 140 }}>Qty</TableCell>
                    <TableCell sx={{ minWidth: 180 }}>Keterangan</TableCell>
                    <TableCell sx={{ width: 48 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lines.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        {isRackMode ? 'Pilih rack asal & tujuan, lalu klik "Muat isi rack"' : 'Belum ada baris'}
                      </TableCell>
                    </TableRow>
                  )}
                  {lines.map((line, index) => {
                    const satuan = line.barang?.satuan || '';
                    const qtyOrder = toOrderQty(line.barang, line.qty, line.uom || satuan);
                    const converted = line.barang && line.uom && line.uom !== satuan && Number(line.qty) > 0;
                    return (
                      <TableRow key={line.key}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>
                          {isRackMode ? (
                            <Stack>
                              <Typography variant="body2" fontWeight={600}>{line.barang?.kode}</Typography>
                              <Typography variant="caption" color="text.secondary">{line.barang?.nama}</Typography>
                            </Stack>
                          ) : (
                            <BarangPicker gudangId={header.gudang_id} value={line.barang} onChange={(barang) => selectBarang(line, barang)} />
                          )}
                        </TableCell>
                        <TableCell>
                          {isRackMode ? (
                            <Typography variant="body2">{line.sourceRacks[0]?.kode || '-'} · stok {formatQty(line.sourceRacks[0]?.stok)} {satuan}</Typography>
                          ) : (
                            <RackSelect label="Rack asal" value={line.rack_from} racks={line.sourceRacks} asSource satuan={satuan} disabled={!line.barang}
                              onChange={(value) => updateLine(line.key, { rack_from: value, rack_to: String(line.rack_to) === String(value) ? '' : line.rack_to })} />
                          )}
                        </TableCell>
                        <TableCell>
                          {isRackMode ? (
                            <Typography variant="body2">{(racks.find((rack) => String(rack.id) === String(line.rack_to)) || {}).kode || '-'}</Typography>
                          ) : (
                            <RackSelect label="Rack tujuan" value={line.rack_to} racks={racks} excludeId={line.rack_from} disabled={!line.barang}
                              onChange={(value) => updateLine(line.key, { rack_to: value })} />
                          )}
                        </TableCell>
                        <TableCell>
                          <TextField select fullWidth size="small" value={line.uom || satuan} disabled={!line.barang} onChange={(event) => updateLine(line.key, { uom: event.target.value })}>
                            {uomOptions(line.barang).map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
                          </TextField>
                        </TableCell>
                        <TableCell>
                          <TextField fullWidth size="small" type="number" inputProps={{ min: 0, step: 'any' }} value={line.qty} disabled={!line.barang}
                            onChange={(event) => updateLine(line.key, { qty: event.target.value })}
                            helperText={converted ? `= ${formatQty(qtyOrder)} ${satuan}` : ' '} />
                        </TableCell>
                        <TableCell>
                          <TextField fullWidth size="small" value={line.narasi} inputProps={{ maxLength: 255 }} onChange={(event) => updateLine(line.key, { narasi: event.target.value })} />
                        </TableCell>
                        <TableCell>
                          <IconButton color="error" size="small" aria-label="hapus baris" onClick={() => setLines((prev) => prev.filter((row) => row.key !== line.key))}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
            {!isRackMode && (
              <Button sx={{ mt: 1 }} size="small" disabled={!header.gudang_id} onClick={() => setLines((prev) => [...prev, createEmptyLine()])}>+ Tambah barang</Button>
            )}
          </Grid>

          {errors.length > 0 && (
            <Grid item xs={12}>
              <Alert severity="error">
                {errors.map((message) => <div key={message}>{message}</div>)}
              </Alert>
            </Grid>
          )}
          <Grid item xs={12}>
            <Alert severity="info" sx={{ mb: 2 }}>
              Disimpan langsung terposting: stok rack asal berkurang dan rack tujuan bertambah, tercatat di riwayat movement. Koreksi dilakukan dengan Void.
            </Alert>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button color="secondary" onClick={resetLines} disabled={submitting}>Kosongkan</Button>
              <Button variant="contained" onClick={handleSubmit} disabled={submitting || !lines.length}>
                {submitting ? <CircularProgress size={18} color="inherit" /> : 'Simpan & Posting'}
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </MainCard>
    </Fragment>
  );
}
