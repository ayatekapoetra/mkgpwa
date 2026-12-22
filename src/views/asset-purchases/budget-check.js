'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';

import { assetEndpoints, assetMutation, getAssetErrorMessage } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import { money } from './presentation';

/** Hasil cek budget yang membolehkan step BUDGET_REVIEW disetujui (sama dengan server). */
export const BUDGET_PASS = ['AVAILABLE', 'EXCEPTION_APPROVED', 'NOT_APPLICABLE'];

const MODES = [
  { value: 'AUTO', label: 'Hitung dari dana tersedia', help: 'Server menetapkan Tersedia bila dana tersedia ≥ nilai pengajuan, selain itu Tidak cukup.' },
  { value: 'EXCEPTION_APPROVED', label: 'Pengecualian disetujui', help: 'Dana kurang tetapi pengecualian sudah disetujui pejabat berwenang. Wajib isi catatan.' },
  { value: 'NOT_APPLICABLE', label: 'Tidak memakai budget', help: 'Pembelian di luar anggaran CAPEX (mis. hibah, pengganti klaim asuransi). Wajib isi catatan.' }
];

const toNumber = (value) => {
  const n = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const toMoney = (value) => Math.max(0, toNumber(value)).toFixed(2);

const emptyForm = () => ({ mode: 'AUTO', budget_reference: '', budget_period: String(new Date().getFullYear()), budget_amount: '', committed_amount: '', notes: '' });

/**
 * PRD Pembelian Aset §20.4 — pemeriksaan budget pada step BUDGET_REVIEW.
 * POST /asset-purchases/:id/budget-check { budget_reference, budget_period, budget_amount, committed_amount, available_amount, result?, notes }
 */
export default function BudgetCheckDialog({ open, purchase, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setForm(emptyForm()); }, [open]);

  const requested = toNumber(purchase?.estimated_amount);
  const available = useMemo(() => Math.max(0, toNumber(form.budget_amount) - toNumber(form.committed_amount)), [form.budget_amount, form.committed_amount]);
  const mode = MODES.find((row) => row.value === form.mode);
  const needsNotes = form.mode !== 'AUTO';
  const preview = form.mode === 'AUTO' ? (available >= requested ? 'Tersedia' : 'Tidak cukup') : mode.label;
  const valid = form.budget_reference.trim() && form.budget_period.trim() && (!needsNotes || form.notes.trim().length >= 5) && (form.mode !== 'AUTO' || form.budget_amount !== '');
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }));

  const submit = async () => {
    setSaving(true);
    try {
      const payload = {
        budget_reference: form.budget_reference.trim(),
        budget_period: form.budget_period.trim(),
        budget_amount: toMoney(form.budget_amount),
        committed_amount: toMoney(form.committed_amount),
        available_amount: available.toFixed(2),
        result: form.mode === 'AUTO' ? null : form.mode,
        notes: form.notes.trim() || null
      };
      const response = await assetMutation('post', `${assetEndpoints.purchase(purchase.id)}/budget-check`, payload, purchase.version);
      const status = response?.rows?.budget_status || response?.data?.budget_status;
      const passed = status ? BUDGET_PASS.includes(status) : true;
      openNotification({
        open: true,
        title: passed ? 'success' : 'Perhatian',
        message: passed ? 'Cek budget tersimpan — step Pemeriksaan Budget dapat disetujui.' : 'Dana tidak cukup — step budget belum bisa disetujui. Pilih pengecualian, atau tolak/kembalikan pengajuan.',
        alert: { color: passed ? 'success' : 'warning' }
      });
      await onSaved?.();
      onClose();
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Cek budget gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Cek budget</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">Nilai pengajuan: <b>{money(purchase?.estimated_amount)}</b></Typography>
          <TextField select fullWidth label="Hasil" value={form.mode} onChange={set('mode')} helperText={mode.help}>
            {MODES.map((row) => <MenuItem key={row.value} value={row.value}>{row.label}</MenuItem>)}
          </TextField>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={7}><TextField fullWidth required label="Referensi budget" placeholder="mis. CAPEX-2026-MTK-01" value={form.budget_reference} onChange={set('budget_reference')} /></Grid>
            <Grid item xs={12} sm={5}><TextField fullWidth required label="Periode budget" placeholder="2026" value={form.budget_period} onChange={set('budget_period')} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth required={form.mode === 'AUTO'} type="number" inputProps={{ min: 0, step: '0.01' }} label="Pagu budget (Rp)" value={form.budget_amount} onChange={set('budget_amount')} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth type="number" inputProps={{ min: 0, step: '0.01' }} label="Sudah terpakai / komitmen (Rp)" value={form.committed_amount} onChange={set('committed_amount')} /></Grid>
          </Grid>
          <Typography variant="body2">Dana tersedia: <b>{money(available)}</b></Typography>
          <TextField fullWidth multiline minRows={2} required={needsNotes} label={needsNotes ? 'Catatan / dasar keputusan' : 'Catatan'} value={form.notes} onChange={set('notes')} />
          <Alert severity={form.mode === 'AUTO' && available < requested ? 'warning' : 'info'}>Perkiraan hasil: <b>{preview}</b></Alert>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Batal</Button>
        <Button variant="contained" onClick={submit} disabled={saving || !valid}>{saving ? 'Menyimpan...' : 'Simpan cek budget'}</Button>
      </DialogActions>
    </Dialog>
  );
}
