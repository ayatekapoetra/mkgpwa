'use client';

import { useEffect, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { previewSounding } from 'api/fuel-management';
import { formatNumber, literFromInput, normalizePreview, signedLiter, statusMeta, toPreviewPayload } from './utils';

const nowrap = { whiteSpace: 'nowrap' };
const unitOf = (tank) => (tank.inputMode === 'liter' ? 'L' : 'cm');

// Liter dari input: tangki bertera dihitung BE (POST /soundings/preview, debounce); tanpa tera = angka input.
// Hasil preview hanya dipakai bila masih untuk input yang sama (cegah balapan respons lama).
export function usePreview(tank, input) {
  const [state, setState] = useState({ key: '', liter: null, error: '' });
  const cm = tank && tank.inputMode === 'cm' && input !== undefined && input !== '' ? String(input) : '';
  const key = cm ? `${tank.tankId}|${cm}` : '';
  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await previewSounding(toPreviewPayload(tank, cm));
        if (!cancelled) setState({ key, liter: normalizePreview(res).liter, error: '' });
      } catch (err) {
        if (!cancelled) setState({ key, liter: null, error: (err?.response?.data || err)?.diagnostic?.errors?.tinggi_cm || (err?.response?.data || err)?.diagnostic?.message || 'Gagal menghitung liter' });
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && state.key === key ? state : null;
}

export function LiterText({ tank, input }) {
  const preview = usePreview(tank, input);
  if (input !== undefined && input !== '') {
    const p = literFromInput(tank, input, preview);
    if (p.ok) return `${formatNumber(p.liter, 2, 2)} L`;
    return p.message || '-';
  }
  return tank.liter !== null ? `${formatNumber(tank.liter, 2, 2)} L` : '-';
}

const canWrite = (tank, { canInsert, canUpdate, closable }) => tank.berlaku && closable && (tank.soundingId ? canUpdate && tank.editable : canInsert);

export function StatusChip({ tank }) {
  const m = statusMeta(tank.status);
  return <Chip size="small" color={m.color} label={m.label} />;
}

export function PhotoButton({ tank, photo, onPhoto, large = false }) {
  const ref = useRef(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        data-testid={`sounding-photo-${tank.tankId}`}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onPhoto(String(tank.tankId), f);
        }}
      />
      <Button variant="outlined" size={large ? 'large' : 'small'} fullWidth={large} onClick={() => ref.current?.click()} sx={large ? { minHeight: 48 } : nowrap}>
        {photo ? 'Foto dipilih' : 'Foto'}
      </Button>
    </>
  );
}

export function SoundingTable(props) {
  const { tanks, inputs, errors, saving, photos, focusTank, onInput, onSave, onEdit, onDetail, onPhoto } = props;
  return (
    <TableContainer data-testid="sounding-table">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Tangki</TableCell>
            <TableCell align="right">Kapasitas</TableCell>
            <TableCell align="right" sx={{ minWidth: 150 }}>
              Input sonding
            </TableCell>
            <TableCell align="right">Liter</TableCell>
            <TableCell align="right">Stok sistem</TableCell>
            <TableCell align="right">Selisih</TableCell>
            <TableCell align="right">Toleransi</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tanks.map((t) => {
            const key = String(t.tankId);
            const writable = canWrite(t, props);
            const showInput = writable && !t.soundingId;
            return (
              <TableRow key={key} hover selected={focusTank === key}>
                <TableCell sx={nowrap}>
                  <Typography variant="subtitle2">{t.kode}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.nama}
                  </Typography>
                </TableCell>
                <TableCell align="right">{t.kapasitas ? `${formatNumber(t.kapasitas, 0)} L` : '-'}</TableCell>
                <TableCell align="right">
                  {showInput ? (
                    <TextField
                      size="small"
                      value={inputs[key] ?? ''}
                      onChange={(e) => onInput(key, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && onSave(t)}
                      inputProps={{ inputMode: 'decimal', 'aria-label': `Sonding ${t.kode} (${unitOf(t)})`, style: { textAlign: 'right' } }}
                      InputProps={{ endAdornment: <Typography variant="caption">{unitOf(t)}</Typography> }}
                      error={!!errors[key]}
                      helperText={errors[key] || ' '}
                      disabled={!!saving[key]}
                      sx={{ width: 150 }}
                    />
                  ) : t.tinggiCm !== null ? (
                    `${formatNumber(t.tinggiCm, 2)} cm`
                  ) : t.liter !== null ? (
                    'Liter'
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell align="right"><LiterText tank={t} input={showInput ? inputs[key] : undefined} /></TableCell>
                <TableCell align="right">{t.stokSistem !== null ? `${formatNumber(t.stokSistem, 2, 2)} L` : '-'}</TableCell>
                <TableCell align="right" sx={{ color: t.status === 'SELISIH' ? 'error.main' : 'inherit', fontWeight: 600 }}>
                  {signedLiter(t.selisih)}
                </TableCell>
                <TableCell align="right">{t.toleransi !== null ? `\u00b1${formatNumber(t.toleransi, 0)} L` : '-'}</TableCell>
                <TableCell>
                  <StatusChip tank={t} />
                </TableCell>
                <TableCell align="right" sx={nowrap}>
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    {showInput && <PhotoButton tank={t} photo={photos[key]} onPhoto={onPhoto} />}
                    {showInput && (
                      <Button size="small" variant="contained" onClick={() => onSave(t)} disabled={!!saving[key]}>
                        {saving[key] ? 'Menyimpan\u2026' : 'Simpan'}
                      </Button>
                    )}
                    {t.soundingId && (
                      <Button size="small" onClick={() => onDetail(t.soundingId)}>
                        Rincian
                      </Button>
                    )}
                    {t.soundingId && writable && (
                      <Button size="small" variant="outlined" onClick={() => onEdit(t)}>
                        Ubah
                      </Button>
                    )}
                    {t.soundingId && !t.editable && (
                      <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                        {t.lockedReason || 'Terkunci'}
                      </Typography>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function SoundingCards(props) {
  const { tanks, inputs, errors, saving, photos, focusTank, onInput, onSave, onEdit, onDetail, onPhoto } = props;
  return (
    <Stack spacing={1.5} data-testid="sounding-cards">
      {tanks.map((t) => {
        const key = String(t.tankId);
        const writable = canWrite(t, props);
        const showInput = writable && !t.soundingId;
        return (
          <Box key={key} sx={{ p: 1.5, borderRadius: 1.5, border: 1, borderColor: focusTank === key ? 'primary.main' : 'divider' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {t.kode}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t.nama}
                  {t.kapasitas ? ` \u00b7 ${formatNumber(t.kapasitas, 0)} L` : ''}
                </Typography>
              </Box>
              <StatusChip tank={t} />
            </Stack>
            {showInput && (
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                <TextField
                  fullWidth
                  label={t.inputMode === 'liter' ? 'Liter sonding' : 'Tinggi sonding (cm)'}
                  value={inputs[key] ?? ''}
                  onChange={(e) => onInput(key, e.target.value)}
                  inputProps={{ inputMode: 'decimal', style: { fontSize: 24, padding: '14px' } }}
                  error={!!errors[key]}
                  helperText={errors[key] || ' '}
                  disabled={!!saving[key]}
                />
                <Typography variant="body2" color="text.secondary">
                  Liter: <LiterText tank={t} input={inputs[key]} />
                </Typography>
                <PhotoButton tank={t} photo={photos[key]} onPhoto={onPhoto} large />
                <Button fullWidth size="large" variant="contained" onClick={() => onSave(t)} disabled={!!saving[key]} sx={{ py: 1.4, fontSize: 17 }}>
                  {saving[key] ? 'Menyimpan\u2026' : `Simpan ${t.kode}`}
                </Button>
              </Stack>
            )}
            {!showInput && t.soundingId && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2">
                  {t.tinggiCm !== null ? `${formatNumber(t.tinggiCm, 2)} cm \u2192 ` : ''}
                  <LiterText tank={t} />
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sistem {t.stokSistem !== null ? `${formatNumber(t.stokSistem, 2, 2)} L` : '-'} \u00b7 Selisih {signedLiter(t.selisih)}
                  {t.toleransi !== null ? ` (\u00b1${formatNumber(t.toleransi, 0)} L)` : ''}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Button size="large" onClick={() => onDetail(t.soundingId)} sx={{ minHeight: 44 }}>
                    Rincian
                  </Button>
                  {writable && (
                    <Button size="large" variant="outlined" onClick={() => onEdit(t)} sx={{ minHeight: 44 }}>
                      Ubah
                    </Button>
                  )}
                </Stack>
                {!t.editable && (
                  <Typography variant="caption" color="text.secondary">
                    {t.lockedReason || 'Terkunci: tangki sudah punya transaksi hari berikutnya.'}
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
