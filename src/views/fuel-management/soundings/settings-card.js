'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { errorMessage, saveSoundingSettings, useSoundingSettings } from 'api/fuel-management';
import { formatDateTime, normalizeSettings, settingsErrors, settingsSummary, toSettingsPayload, validateSettings } from './utils';

// Kartu "Pengaturan Sonding" di Master Fuel (PRD §5): toleransi % kapasitas, wajib mulai, riwayat.
export default function SoundingSettingsCard({ access }) {
  const { raw, loading, error, mutate } = useSoundingSettings();
  const settings = useMemo(() => normalizeSettings(raw), [raw]);
  const [form, setForm] = useState({ toleransiPersen: '', wajibMulai: '', penerimaanPersen: '0,3', oatPerlakuan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [alasan, setAlasan] = useState('');
  const canEdit = !!access?.update;

  useEffect(() => {
    if (raw) setForm({ toleransiPersen: settings.toleransiPersen !== null ? String(settings.toleransiPersen).replace('.', ',') : '', wajibMulai: settings.wajibMulai, penerimaanPersen: String(settings.penerimaanToleransiPersen).replace('.', ','), oatPerlakuan: settings.oatPerlakuan || '' });
  }, [raw, settings]);

  const save = async () => {
    if (saving) return;
    const found = validateSettings(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      // Ongkos angkut hanya dikirim bila diubah supaya riwayat tidak terisi nilai yang sama.
      await saveSoundingSettings(toSettingsPayload({ ...form, oatPerlakuan: form.oatPerlakuan !== settings.oatPerlakuan ? form.oatPerlakuan : '' }, alasan));
      openNotification({ open: true, title: 'success', message: 'Pengaturan sonding tersimpan.', alert: { color: 'success' } });
      setAlasan('');
      await mutate();
    } catch (err) {
      const fe = settingsErrors(err);
      setErrors({ ...(fe.toleransiPersen ? { toleransiPersen: fe.toleransiPersen } : {}), ...(fe.wajibMulai ? { wajibMulai: fe.wajibMulai } : {}), ...(fe.penerimaanPersen ? { penerimaanPersen: fe.penerimaanPersen } : {}), form: errorMessage(err, 'Gagal menyimpan pengaturan') });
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
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'flex-start' }} flexWrap="wrap" useFlexGap>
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
        <TextField
          size="small"
          label="Toleransi penerimaan (%)"
          value={form.penerimaanPersen}
          onChange={(e) => setForm({ ...form, penerimaanPersen: e.target.value })}
          error={!!errors.penerimaanPersen}
          helperText={errors.penerimaanPersen || 'Dari qty surat jalan; dikunci per penerimaan saat diverifikasi'}
          disabled={!canEdit || saving}
          inputProps={{ inputMode: 'decimal' }}
          sx={{ width: { md: 300 } }}
        />
        {settings.oatPerlakuan && (
          <TextField
            select
            size="small"
            label="Ongkos angkut solar"
            value={form.oatPerlakuan || settings.oatPerlakuan}
            onChange={(e) => setForm({ ...form, oatPerlakuan: e.target.value })}
            helperText="Berlaku untuk penerimaan yang diverifikasi setelah diubah"
            disabled={!canEdit || saving}
            sx={{ width: { md: 260 } }}
          >
            <MenuItem value="STOK">Masuk harga stok solar</MenuItem>
            <MenuItem value="BEBAN">Langsung jadi beban</MenuItem>
          </TextField>
        )}
        <TextField
          size="small"
          label="Alasan perubahan (opsional)"
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          disabled={!canEdit || saving}
          inputProps={{ maxLength: 500 }}
          sx={{ width: { md: 260 } }}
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
                <TableCell>Perubahan</TableCell>
                <TableCell>Alasan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {settings.riwayat.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{formatDateTime(e.waktu)}</TableCell>
                  <TableCell>{e.oleh}</TableCell>
                  <TableCell>{e.perubahan}</TableCell>
                  <TableCell>{e.alasan || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Box>
  );
}
