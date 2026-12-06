'use client';

import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { errorMessage, fieldErrors, saveSounding, uploadSoundingAttachment, useSoundingAccess, useSoundingDay } from 'api/fuel-management';
import { addDays, defaultSoundingDate, formatDate, normalizeSoundingDay, periodText, progressSummary, toSoundingPayload, validateReason, validateSoundingInput, canCloseDay } from './utils';
import { SoundingTable, SoundingCards } from './day-views';
import ReasonDialog from './reason-dialog';
import SoundingDetailDialog from './detail-dialog';
import RecapView from './recap';

const FAB_SAFE_PX = 80;
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

function DayView({ access }) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dateOps = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('date_ops') || '') ? searchParams.get('date_ops') : defaultSoundingDate();
  const focusTank = searchParams.get('tank_id') || '';
  const { raw, loading, error, mutate } = useSoundingDay(dateOps);
  const day = useMemo(() => normalizeSoundingDay(raw), [raw]);
  const summary = progressSummary(day, dateOps);
  const [inputs, setInputs] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState({});
  const [photos, setPhotos] = useState({});
  const [editTank, setEditTank] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [formError, setFormError] = useState('');
  const busy = useRef(new Set());

  const canInsert = access ? !!access.insert : true;
  const canUpdate = access ? !!access.update : true;
  const closable = canCloseDay(dateOps);

  const setDate = useCallback(
    (value) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set('date_ops', value);
      else params.delete('date_ops');
      params.delete('tank_id');
      setInputs({});
      setErrors({});
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const onInput = (tankId, value) => {
    setInputs((s) => ({ ...s, [tankId]: value }));
    setErrors((s) => ({ ...s, [tankId]: '' }));
  };

  const save = async (tank, { alasan } = {}) => {
    const key = String(tank.tankId);
    if (busy.current.has(key)) return false; // cegah klik ganda
    const input = inputs[key];
    const found = validateSoundingInput(tank, input);
    if (found) {
      setErrors((s) => ({ ...s, [key]: found }));
      return false;
    }
    setFormError('');
    busy.current.add(key);
    setSaving((s) => ({ ...s, [key]: true }));
    try {
      const payload = toSoundingPayload(tank, input, dateOps, alasan !== undefined ? { alasan } : {});
      const res = await saveSounding(tank.soundingId, payload);
      const newId = res?.rows?.id ?? res?.rows?.sounding_id ?? tank.soundingId;
      if (photos[key] && newId) {
        try {
          await uploadSoundingAttachment(newId, photos[key]);
        } catch (err) {
          notify('warning', `Sonding ${tank.kode} tersimpan, tetapi foto gagal diunggah: ${errorMessage(err, 'unggah gagal')}`);
        }
      }
      notify('success', `Sonding ${tank.kode} ${tank.soundingId ? 'diperbarui' : 'tersimpan'}.`);
      setInputs((s) => ({ ...s, [key]: undefined }));
      setPhotos((s) => ({ ...s, [key]: undefined }));
      await mutate();
      return true;
    } catch (err) {
      const fe = fieldErrors(err);
      const msg = fe.tinggi_cm || fe.liter_sonding || fe.alasan || errorMessage(err, 'Gagal menyimpan sonding');
      setErrors((s) => ({ ...s, [key]: msg }));
      if (err?.response?.status === 409) setFormError(msg);
      return false;
    } finally {
      busy.current.delete(key);
      setSaving((s) => ({ ...s, [key]: false }));
    }
  };

  const startEdit = (tank) => {
    setInputs((s) => ({ ...s, [tank.tankId]: tank.inputMode === 'liter' ? String(tank.liter ?? '') : String(tank.tinggiCm ?? '') }));
    setEditTank(tank);
  };

  const shared = { tanks: day.tanks, inputs, errors, saving, photos, focusTank, closable, canInsert, canUpdate, onInput, onSave: save, onEdit: startEdit, onDetail: setDetailId, onPhoto: (id, file) => setPhotos((s) => ({ ...s, [id]: file })) };

  return (
    <Box data-testid="sounding-day">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} sx={{ mb: 2 }}>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Button size="small" onClick={() => setDate(addDays(dateOps, -1))} aria-label="Hari sebelumnya">
            &lsaquo;
          </Button>
          <TextField
            type="date"
            size="small"
            label="Hari operasional ditutup"
            value={dateOps}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 200 }}
          />
          <Button size="small" onClick={() => setDate(addDays(dateOps, 1))} aria-label="Hari berikutnya">
            &rsaquo;
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          Periode {periodText(dateOps)}
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ ml: { md: 'auto' } }}>
          <Chip size="small" color={summary.missing ? 'warning' : 'success'} label={summary.doneText} data-testid="sounding-progress" />
          {summary.lockText && <Chip size="small" color="error" variant="outlined" label={summary.lockText} data-testid="sounding-lock-chip" />}
        </Stack>
      </Stack>

      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && !loading && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(error, 'Gagal memuat daftar sonding')}</Alert>}
      {formError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError('')}>{formError}</Alert>}
      {!closable && !loading && !error && <Alert severity="info" sx={{ mb: 2 }}>Hari operasional {formatDate(dateOps)} belum berakhir. Sonding tutup bisa diisi mulai {formatDate(addDays(dateOps, 1))} pukul 06.00 WITA.</Alert>}
      {!loading && !error && !day.tanks.length && <Alert severity="info">Belum ada tangki aktif.</Alert>}

      {wide ? <SoundingTable {...shared} /> : <SoundingCards {...shared} />}

      <ReasonDialog
        open={!!editTank}
        tank={editTank}
        onClose={() => setEditTank(null)}
        validate={validateReason}
        onConfirm={async (alasan) => {
          const ok = await save(editTank, { alasan });
          if (ok) setEditTank(null);
          return ok;
        }}
        value={editTank ? inputs[editTank.tankId] ?? '' : ''}
        onValue={(v) => editTank && onInput(editTank.tankId, v)}
        error={editTank ? errors[editTank.tankId] : ''}
        saving={editTank ? !!saving[editTank.tankId] : false}
      />
      <SoundingDetailDialog id={detailId} onClose={() => setDetailId(null)} />
    </Box>
  );
}

function SoundingContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get('view') === 'rekap' ? 'rekap' : 'sonding';
  const { access, accessLoading } = useSoundingAccess();

  const changeView = (_e, value) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'rekap') params.set('view', 'rekap');
    else params.delete('view');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <MainCard content={false}>
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 2.5 }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1.5 }}>
          Sonding Tutup
        </Typography>
        <Tabs value={view} onChange={changeView} aria-label="Sonding Tutup">
          <Tab value="sonding" label="Sonding" />
          <Tab value="rekap" label="Rekap" />
        </Tabs>
      </Box>
      <Box sx={{ p: { xs: 2, md: 3 }, pr: { xs: 2, md: `${FAB_SAFE_PX}px` } }}>
        {!accessLoading && access && !access.read ? (
          <Alert severity="warning">Anda tidak memiliki izin melihat Sonding Tutup.</Alert>
        ) : view === 'rekap' ? (
          <RecapView />
        ) : (
          <DayView access={access} />
        )}
      </Box>
    </MainCard>
  );
}

export default function SoundingScreen() {
  return (
    <Suspense fallback={null}>
      <SoundingContent />
    </Suspense>
  );
}
