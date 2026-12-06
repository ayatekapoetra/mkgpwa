'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { errorMessage, fetchSoundingDay, saveSounding, uploadSoundingAttachment, useSoundingAccess, useSoundingDay } from 'api/fuel-management';
import { addDays, formatDate, formatNumber, formatOpsDateTime, literFromInput, normalizeSoundingDay, periodText, signedLiter, soundingSaveError, validateSoundingInput } from './utils';
import { candidateDates, hasValue, isFormInputTank, liveEstimate, pickDefaultDate, saveAllSoundings, soundingListLink } from './form-utils';
import { PhotoButton, StatusChip, usePreview } from './day-views';

const unitOf = (t) => (t.inputMode === 'liter' ? 'L' : 'cm');
const nowrap = { whiteSpace: 'nowrap' };

// Liter + selisih + status langsung satu tangki. Liter dari BE (preview) / angka input (tanpa tera).
function useLive(tank, input) {
  const preview = usePreview(tank, input);
  const has = hasValue(input);
  const p = has ? literFromInput(tank, input, preview) : null;
  const est = p?.ok ? liveEstimate(tank, p.liter) : null;
  return { liter: p?.ok ? p.liter : null, note: p && !p.ok ? p.message : '', est, has };
}

const resultText = (r) => (r ? (r.ok && !r.photoPending ? `\u2713 ${r.message}` : r.ok ? `\u26a0 ${r.message}` : `\u2717 ${r.message}`) : '');
const resultColor = (r) => (r ? (r.ok && !r.photoPending ? 'success.main' : r.ok ? 'warning.main' : 'error.main') : 'text.secondary');

function ReadOnlyInfo({ tank, day }) {
  if (!tank.berlaku) return <Typography variant="body2" color="text.secondary">Belum berlaku untuk tanggal ini</Typography>;
  if (tank.soundingId !== null) {
    return (
      <Typography variant="body2">
        {tank.tinggiCm !== null ? `${formatNumber(tank.tinggiCm, 2)} cm \u2192 ` : ''}
        {tank.liter !== null ? `${formatNumber(tank.liter, 2, 2)} L` : '-'} &middot; sudah disonding
      </Typography>
    );
  }
  return <Typography variant="body2" color="text.secondary">{day.canFill ? 'Tidak ada akses mengisi' : 'Belum bisa diisi'}</Typography>;
}

function WideRow({ tank, day, canInsert, focus, input, note, photo, result, busy, onInput, onNote, onPhoto }) {
  const key = String(tank.tankId);
  const editable = isFormInputTank(tank, day, canInsert) && !result?.ok;
  const live = useLive(tank, editable ? input : undefined);
  const shown = result?.ok ? null : live;
  const invalid = editable && hasValue(input) ? validateSoundingInput(tank, input) : '';
  const est = shown?.est;
  const statusTank = est?.status ? { ...tank, status: est.status } : tank;
  return (
    <TableRow hover selected={focus} data-testid={`sounding-form-row-${key}`}>
      <TableCell sx={nowrap}>
        <Typography variant="subtitle2">{tank.kode}</Typography>
        <Typography variant="caption" color="text.secondary">{tank.nama}</Typography>
      </TableCell>
      <TableCell align="right">{tank.kapasitas ? `${formatNumber(tank.kapasitas, 0)} L` : '-'}</TableCell>
      <TableCell align="right" sx={{ minWidth: 150 }}>
        {editable ? (
          <TextField
            size="small"
            value={input ?? ''}
            onChange={(e) => onInput(key, e.target.value)}
            autoFocus={focus}
            inputProps={{ inputMode: 'decimal', 'aria-label': `Sonding ${tank.kode} (${unitOf(tank)})`, style: { textAlign: 'right' } }}
            InputProps={{ endAdornment: <Typography variant="caption">{unitOf(tank)}</Typography> }}
            error={!!invalid || (result && !result.ok)}
            helperText={invalid || ' '}
            disabled={busy}
            sx={{ width: 150 }}
          />
        ) : (
          <ReadOnlyInfo tank={tank} day={day} />
        )}
      </TableCell>
      <TableCell align="right">{editable ? (shown.liter !== null ? `${formatNumber(shown.liter, 2, 2)} L` : shown.note || '-') : tank.liter !== null ? `${formatNumber(tank.liter, 2, 2)} L` : '-'}</TableCell>
      <TableCell align="right">{tank.stokSistem !== null ? `${formatNumber(tank.stokSistem, 2, 2)} L` : '-'}</TableCell>
      <TableCell align="right" sx={{ fontWeight: 600, color: (est?.status || tank.status) === 'SELISIH' ? 'error.main' : 'inherit' }}>
        {editable ? (est ? signedLiter(est.selisih) : '-') : signedLiter(tank.selisih)}
      </TableCell>
      <TableCell>{editable && !est && tank.status === 'BELUM' ? <StatusChip tank={tank} /> : <StatusChip tank={statusTank} />}</TableCell>
      <TableCell sx={{ minWidth: 180 }}>
        {editable && (
          <TextField size="small" fullWidth placeholder="Catatan (opsional)" value={note ?? ''} onChange={(e) => onNote(key, e.target.value)} disabled={busy} inputProps={{ 'aria-label': `Catatan ${tank.kode}`, maxLength: 500 }} />
        )}
        {result && (
          <Typography variant="caption" sx={{ color: resultColor(result), display: 'block' }} data-testid={`sounding-form-result-${key}`}>
            {resultText(result)}
          </Typography>
        )}
      </TableCell>
      <TableCell align="right">{editable && !result?.ok && <PhotoButton tank={tank} photo={photo} onPhoto={onPhoto} />}</TableCell>
    </TableRow>
  );
}

function CardRow({ tank, day, canInsert, focus, input, note, photo, result, busy, onInput, onNote, onPhoto }) {
  const key = String(tank.tankId);
  const editable = isFormInputTank(tank, day, canInsert) && !result?.ok;
  const live = useLive(tank, editable ? input : undefined);
  const invalid = editable && hasValue(input) ? validateSoundingInput(tank, input) : '';
  const est = editable ? live.est : null;
  const statusTank = est?.status ? { ...tank, status: est.status } : tank;
  return (
    <Box data-testid={`sounding-form-card-${key}`} sx={{ p: 1.5, borderRadius: 1.5, border: focus ? 2 : 1, borderColor: focus ? 'primary.main' : 'divider' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{tank.kode}</Typography>
          <Typography variant="caption" color="text.secondary">
            {tank.nama}
            {tank.kapasitas ? ` \u00b7 ${formatNumber(tank.kapasitas, 0)} L` : ''}
          </Typography>
        </Box>
        <StatusChip tank={statusTank} />
      </Stack>
      {editable ? (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          <TextField
            fullWidth
            label={tank.inputMode === 'liter' ? 'Liter sonding' : 'Tinggi sonding (cm)'}
            value={input ?? ''}
            onChange={(e) => onInput(key, e.target.value)}
            autoFocus={focus}
            inputProps={{ inputMode: 'decimal', style: { fontSize: 24, padding: '14px' } }}
            error={!!invalid || (result && !result.ok)}
            helperText={invalid || ' '}
            disabled={busy}
          />
          <Typography variant="body2" color="text.secondary">
            Liter: {live.liter !== null ? `${formatNumber(live.liter, 2, 2)} L` : live.note || '-'} &middot; Sistem {tank.stokSistem !== null ? `${formatNumber(tank.stokSistem, 2, 2)} L` : '-'} &middot; Selisih {est ? signedLiter(est.selisih) : '-'}
          </Typography>
          <TextField fullWidth size="small" label="Catatan (opsional)" value={note ?? ''} onChange={(e) => onNote(key, e.target.value)} disabled={busy} inputProps={{ maxLength: 500 }} />
          <PhotoButton tank={tank} photo={photo} onPhoto={onPhoto} large />
        </Stack>
      ) : (
        <Box sx={{ mt: 1 }}>
          <ReadOnlyInfo tank={tank} day={day} />
          {tank.soundingId !== null && (
            <Typography variant="body2" color="text.secondary">
              Sistem {tank.stokSistem !== null ? `${formatNumber(tank.stokSistem, 2, 2)} L` : '-'} &middot; Selisih {signedLiter(tank.selisih)}
            </Typography>
          )}
        </Box>
      )}
      {result && (
        <Typography variant="body2" sx={{ mt: 1, color: resultColor(result) }} data-testid={`sounding-form-result-${key}`}>
          {resultText(result)}
        </Typography>
      )}
    </Box>
  );
}

function FormBody({ access }) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const router = useRouter();
  const sp = useSearchParams();
  const queryDate = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('date_ops') || '') ? sp.get('date_ops') : '';
  const focusTank = sp.get('tank_id') || '';
  const [dateOps, setDateOps] = useState(queryDate);
  const [resolving, setResolving] = useState(!queryDate);
  const [inputs, setInputs] = useState({});
  const [notes, setNotes] = useState({});
  const [photos, setPhotos] = useState({});
  const [results, setResults] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const busy = useRef(false);

  // Tanggal default: hari operasional terakhir yang sudah berakhir & masih ada tangki belum disonding; selain itu kemarin.
  useEffect(() => {
    if (queryDate) return undefined;
    let cancelled = false;
    (async () => {
      const days = [];
      for (const d of candidateDates()) {
        const raw = await fetchSoundingDay(d);
        const day = raw ? normalizeSoundingDay(raw) : null;
        days.push({ dateOps: d, day });
        if (day?.canFill && day.tanks.some((t) => t.berlaku && t.soundingId === null)) break;
      }
      if (!cancelled) {
        setDateOps(pickDefaultDate(days));
        setResolving(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [queryDate]);

  const { raw, loading, error, mutate } = useSoundingDay(dateOps);
  const day = useMemo(() => normalizeSoundingDay(raw), [raw]);
  const canInsert = !!access?.insert;

  const changeDate = (value) => {
    if (!value) return;
    setDateOps(value);
    setInputs({});
    setNotes({});
    setPhotos({});
    setResults({});
    setFormError('');
  };

  const fillable = day.tanks.filter((t) => isFormInputTank(t, day, canInsert));
  const filled = fillable.filter((t) => hasValue(inputs[String(t.tankId)]) && !results[String(t.tankId)]?.ok);
  const retryPhotos = Object.values(results).some((r) => r?.ok && r.photoPending);
  const invalidAny = filled.some((t) => validateSoundingInput(t, inputs[String(t.tankId)]));

  const submit = async () => {
    if (busy.current) return; // cegah klik ganda
    busy.current = true;
    setSaving(true);
    setFormError('');
    try {
      const out = await saveAllSoundings({
        tanks: fillable,
        inputs,
        notes,
        photos,
        dateOps,
        results,
        deps: { save: (payload) => saveSounding(null, payload), upload: (id, file) => uploadSoundingAttachment(id, file), fail: (err) => ({ ...soundingSaveError(err), message: soundingSaveError(err).message || errorMessage(err) }) }
      });
      setResults(out.results);
      if (out.allDone) {
        openNotification({ open: true, title: 'success', message: `${out.savedCount} sonding tersimpan.`, alert: { color: 'success' } });
        router.push(soundingListLink(dateOps));
        return;
      }
      if (Object.values(out.results).some((r) => r?.refresh)) mutate();
      setFormError('Sebagian belum tersimpan. Perbaiki lalu tekan Simpan lagi \u2014 tangki yang sudah berhasil tidak dikirim ulang.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const rowProps = (t) => ({
    tank: t,
    day,
    canInsert,
    focus: focusTank === String(t.tankId),
    input: inputs[String(t.tankId)],
    note: notes[String(t.tankId)],
    photo: photos[String(t.tankId)],
    result: results[String(t.tankId)],
    busy: saving,
    onInput: (k, v) => setInputs((s) => ({ ...s, [k]: v })),
    onNote: (k, v) => setNotes((s) => ({ ...s, [k]: v })),
    onPhoto: (k, f) => setPhotos((s) => ({ ...s, [k]: f }))
  });

  const dateField = (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <Button size="small" onClick={() => changeDate(addDays(dateOps, -1))} aria-label="Hari sebelumnya" disabled={saving || !dateOps}>&lsaquo;</Button>
      <TextField type="date" size="small" label="Hari operasional ditutup" value={dateOps} onChange={(e) => changeDate(e.target.value)} InputLabelProps={{ shrink: true }} disabled={saving} sx={{ minWidth: 200 }} />
      <Button size="small" onClick={() => changeDate(addDays(dateOps, 1))} aria-label="Hari berikutnya" disabled={saving || !dateOps}>&rsaquo;</Button>
    </Stack>
  );

  const submitLabel = saving ? 'Menyimpan\u2026' : retryPhotos && !filled.length ? 'Unggah foto lagi' : `Simpan${filled.length ? ` (${filled.length} tangki)` : ''}`;
  const canSubmit = !saving && !invalidAny && (filled.length > 0 || retryPhotos) && day.canFill;

  return (
    <Box data-testid="sounding-form" sx={{ maxWidth: 1200 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 0.5 }}>Input Sonding</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>Fuel Management › Sonding Tutup › Input</Typography>
      <MainCard content={false}>
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {!access.insert && <Alert severity="warning" sx={{ mb: 2 }}>Anda tidak memiliki izin menambah sonding.</Alert>}
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} sx={{ mb: 2 }}>
            {dateField}
            <Typography variant="body2" color="text.secondary" data-testid="sounding-form-period">Periode {periodText(dateOps)}</Typography>
          </Stack>
          {(resolving || loading) && <LinearProgress sx={{ mb: 1 }} />}
          {error && !loading && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(error, 'Gagal memuat daftar tangki')}</Alert>}
          {!day.canFill && !loading && !resolving && !error && day.dateOps && (
            <Alert severity="info" sx={{ mb: 2 }} data-testid="sounding-form-not-open">
              Sonding tutup {formatDate(dateOps)} belum bisa diisi{day.fillFrom ? ` \u2014 baru bisa mulai ${formatOpsDateTime(day.fillFrom)} WITA (D+1 06.00)` : ''}.
            </Alert>
          )}
          {formError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError('')}>{formError}</Alert>}
          {!loading && !resolving && !error && day.dateOps && !day.tanks.length && <Alert severity="info">Belum ada tangki aktif.</Alert>}
          {!loading && !resolving && !error && day.tanks.length > 0 && day.canFill && fillable.length === 0 && Object.keys(results).length === 0 && (
            <Alert severity="success" sx={{ mb: 2 }}>Semua tangki hari ini sudah disonding.</Alert>
          )}

          {wide ? (
            <TableContainer data-testid="sounding-form-table">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Tangki</TableCell>
                    <TableCell align="right">Kapasitas</TableCell>
                    <TableCell align="right">Sonding</TableCell>
                    <TableCell align="right">Liter</TableCell>
                    <TableCell align="right">Stok sistem</TableCell>
                    <TableCell align="right">Selisih</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Catatan / hasil</TableCell>
                    <TableCell align="right">Foto</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>{day.tanks.map((t) => <WideRow key={t.tankId} {...rowProps(t)} />)}</TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Stack spacing={1.5} data-testid="sounding-form-cards">{day.tanks.map((t) => <CardRow key={t.tankId} {...rowProps(t)} />)}</Stack>
          )}

          <Stack direction={{ xs: 'column-reverse', md: 'row' }} spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button size={wide ? 'medium' : 'large'} onClick={() => router.push(soundingListLink(dateOps))} disabled={saving} sx={{ minHeight: wide ? undefined : 48 }}>Batal</Button>
            <Button variant="contained" size={wide ? 'medium' : 'large'} onClick={submit} disabled={!canSubmit} sx={{ minHeight: wide ? undefined : 52, fontSize: wide ? undefined : 17 }} data-testid="sounding-form-submit">
              {submitLabel}
            </Button>
          </Stack>
        </Box>
      </MainCard>
    </Box>
  );
}

export default function SoundingForm() {
  return (
    <Suspense fallback={null}>
      <FormGate />
    </Suspense>
  );
}

function FormGate() {
  const { access, accessLoading, accessError } = useSoundingAccess();
  if (accessLoading || !access) return <LinearProgress />;
  if (!access.read) return <Alert severity="warning">{accessError ? 'Akses Sonding Tutup ditolak atau tidak dapat diperiksa.' : 'Anda tidak memiliki izin melihat Sonding Tutup.'}</Alert>;
  return <FormBody access={access} />;
}
