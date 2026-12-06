'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { downloadSoundingRecapXlsx, errorMessage, useSoundingRecap } from 'api/fuel-management';
import { saveBlob } from '../purchase-orders/download';
import { RECAP_CARDS, addDays, formatDate, formatNumber, normalizeRecap, operationalDay, parseRecapQuery, recapCell, recapFilename, signedLiter, statusMeta, validateRecapFilter } from './utils';
import SoundingDetailDialog from './detail-dialog';

const CELL_BG = { OK: 'success.lighter', SELISIH: 'error.lighter', BELUM: 'warning.lighter', TIDAK_WAJIB: 'action.hover', TIDAK_BERLAKU: 'action.hover' };
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

// Sub-tab Rekap (PRD §5): filter, 4 kartu, matriks hari x tangki, rincian per sel, Unduh Excel.
export default function RecapView() {
  const yesterday = addDays(operationalDay(), -1);
  const searchParams = useSearchParams();
  const [form, setForm] = useState(() => parseRecapQuery((k) => searchParams.get(k), { dari: addDays(yesterday, -6), sampai: yesterday, tank_id: '', status: '' }));
  const [applied, setApplied] = useState(form);
  const [filterError, setFilterError] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const { raw, loading, error } = useSoundingRecap(applied);
  const recap = useMemo(() => normalizeRecap(raw), [raw]);
  // Daftar pilihan tangki diambil dari respons tanpa filter tangki (BE hanya mengirim tangki terpilih bila tank_id diisi).
  const [tankOptions, setTankOptions] = useState([]);
  useEffect(() => {
    if (raw && !applied.tank_id && recap.tanks.length) setTankOptions(recap.tanks);
  }, [raw, recap, applied.tank_id]);

  const apply = () => {
    const found = validateRecapFilter(form);
    setFilterError(found);
    if (!found) setApplied(form);
  };

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const { blob, filename } = await downloadSoundingRecapXlsx(applied, recapFilename(applied.dari, applied.sampai));
      saveBlob(blob, filename);
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengunduh Excel'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box data-testid="sounding-recap">
      <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="flex-start">
        <Grid item xs={6} md={2}>
          <TextField type="date" size="small" fullWidth label="Dari" value={form.dari} onChange={(e) => setForm({ ...form, dari: e.target.value })} InputLabelProps={{ shrink: true }} />
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField type="date" size="small" fullWidth label="Sampai" value={form.sampai} onChange={(e) => setForm({ ...form, sampai: e.target.value })} InputLabelProps={{ shrink: true }} />
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField select size="small" fullWidth label="Tangki" value={form.tank_id} onChange={(e) => setForm({ ...form, tank_id: e.target.value })}>
            <MenuItem value="">Semua</MenuItem>
            {(tankOptions.length ? tankOptions : recap.tanks).map((t) => (
              <MenuItem key={t.tankId} value={String(t.tankId)}>
                {t.kode}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField select size="small" fullWidth label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <MenuItem value="">Semua</MenuItem>
            <MenuItem value="OK">OK</MenuItem>
            <MenuItem value="SELISIH">SELISIH</MenuItem>
            <MenuItem value="BELUM">BELUM SONDING</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} md={4}>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={apply}>
              Terapkan
            </Button>
            <Button variant="outlined" onClick={download} disabled={downloading || !recap.cells.length}>
              {downloading ? 'Mengunduh\u2026' : 'Unduh Excel'}
            </Button>
          </Stack>
        </Grid>
      </Grid>
      {filterError && <Alert severity="warning" sx={{ mb: 2 }}>{filterError}</Alert>}
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && !loading && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(error, 'Gagal memuat rekap')}</Alert>}

      <Grid container spacing={1.5} sx={{ mb: 2 }} data-testid="sounding-recap-cards">
        {RECAP_CARDS(recap.summary).map((c) => (
          <Grid item xs={6} md={3} key={c.key}>
            <Box sx={{ p: 1.5, borderRadius: 1.5, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                {c.label}
              </Typography>
              <Typography variant="h4" sx={{ color: c.color, fontWeight: 700 }}>
                {formatNumber(c.value, 0)}
                {c.hint && (
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                    {c.hint}
                  </Typography>
                )}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>

      {!loading && !error && !recap.cells.length && <Alert severity="info">Tidak ada data pada rentang ini.</Alert>}
      {recap.cells.length > 0 && (
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table size="small" stickyHeader data-testid="sounding-matrix">
            <TableHead>
              <TableRow>
                <TableCell>Hari operasional</TableCell>
                {recap.tanks.map((t) => (
                  <TableCell key={t.tankId} align="center">
                    {t.kode}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontStyle: 'italic' }}>Toleransi</TableCell>
                {recap.tanks.map((t) => (
                  <TableCell key={t.tankId} align="center" sx={{ fontStyle: 'italic' }}>
                    {t.toleransi !== null ? `\u00b1${formatNumber(t.toleransi, 0)} L` : '-'}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {recap.dates.map((d) => (
                <TableRow key={d}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(d)}</TableCell>
                  {recap.tanks.map((t) => {
                    const c = recapCell(recap, d, t.tankId);
                    const st = c ? c.status : 'TIDAK_BERLAKU';
                    return (
                      <TableCell
                        key={t.tankId}
                        align="center"
                        title={c ? statusMeta(c.status).label : ''}
                        onClick={c?.soundingId ? () => setDetailId(c.soundingId) : undefined}
                        sx={{ bgcolor: CELL_BG[st], cursor: c?.soundingId ? 'pointer' : 'default', fontWeight: 600 }}
                      >
                        {c ? (c.selisih !== null ? signedLiter(c.selisih, 0) : c.status === 'BELUM' ? 'BELUM' : '-') : '-'}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <SoundingDetailDialog id={detailId} onClose={() => setDetailId(null)} />
    </Box>
  );
}
