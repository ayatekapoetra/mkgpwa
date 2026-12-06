'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { errorMessage, fieldErrors, saveSoundingSettings, useSoundingSettings } from 'api/fuel-management';
import { formatDate, normalizeSettings, settingsSummary, toSettingsPayload, validateSettings } from './utils';

// Kartu "Pengaturan Sonding" di Master Fuel (PRD §5): toleransi % kapasitas, wajib mulai, riwayat.
export default function SoundingSettingsCard({ access }) {
  const { raw, loading, error, mutate } = useSoundingSettings();
  const settings = useMemo(() => normalizeSettings(raw), [raw]);
  const [form, setForm] = useState({ toleransiPersen: '', wajibMulai: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const canEdit = !!access?.update;

  useEffect(() => {
    if (raw) setForm({ toleransiPersen: String(settings.toleransiPersen).replace('.', ','), wajibMulai: settings.wajibMulai });
  }, [raw, settings]);

  const save = async () => {
    if (saving) return;
    const found = validateSettings(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await saveSoundingSettings(toSettingsPayload(form));
      openNotification({ open: true, title: 'success', message: 'Pengaturan sonding tersimpan.', alert: { color: 'success' } });
      await mutate();
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors({ ...(fe.sonding_toleransi_persen ? { toleransiPersen: fe.sonding_toleransi_persen } : {}), ...(fe.sonding_wajib_mulai ? { wajibMulai: fe.sonding_wajib_mulai } : {}), form: errorMessage(err, 'Gagal menyimpan pengaturan') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ mb: 2, p: 2, borderRadius: 1.5, border: 1, borderColor: 'divider' }} data-testid="sounding-settings-card">
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Pengaturan Sonding
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {raw ? settingsSummary(settings) : loading ? 'Memuat\u2026' : 'Pengaturan belum tersedia'}
      </Typography>
      {error && !loading && <Alert severity="error" sx={{ mb: 1.5 }}>{errorMessage(error, 'Gagal memuat pengaturan sonding')}</Alert>}
      {errors.form && <Alert severity="error" sx={{ mb: 1.5 }}>{errors.form}</Alert>}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'flex-start' }}>
        <TextField
          size="small"
          label="Toleransi (% kapasitas)"
          value={form.toleransiPersen}
          onChange={(e) => setForm({ ...form, toleransiPersen: e.target.value })}
          error={!!errors.toleransiPersen}
          helperText={errors.toleransiPersen || 'Contoh T01 20.000 L \u00d7 0,5% = \u00b1100 L'}
          disabled={!canEdit || saving}
          inputProps={{ inputMode: 'decimal' }}
          sx={{ width: { md: 240 } }}
        />
        <TextField
          size="small"
          type="date"
          label="Wajib sonding mulai hari operasional"
          value={form.wajibMulai}
          onChange={(e) => setForm({ ...form, wajibMulai: e.target.value })}
          error={!!errors.wajibMulai}
          helperText={errors.wajibMulai || 'Kosong = kunci belum aktif'}
          disabled={!canEdit || saving}
          InputLabelProps={{ shrink: true }}
          sx={{ width: { md: 300 } }}
        />
        <Button variant="contained" onClick={save} disabled={!canEdit || saving || !raw}>
          {saving ? 'Menyimpan\u2026' : 'Simpan'}
        </Button>
      </Stack>
      {settings.riwayat.length > 0 && (
        <Box sx={{ mt: 2, overflowX: 'auto' }}>
          <Typography variant="subtitle2">Riwayat perubahan</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Waktu</TableCell>
                <TableCell>Oleh</TableCell>
                <TableCell>Pengaturan</TableCell>
                <TableCell>Perubahan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {settings.riwayat.map((e, i) => (
                <TableRow key={i}>
                  <TableCell>{formatDate(e.waktu)}</TableCell>
                  <TableCell>{e.oleh}</TableCell>
                  <TableCell>{e.kunci}</TableCell>
                  <TableCell>{`${e.lama ?? '-'} \u2192 ${e.baru ?? '-'}`}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Box>
  );
}
