'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';

import { openNotification } from 'api/notification';
import { COA_MAPPING_STATUS, errorMessage, saveCoa } from 'api/master-coa';
import KeuCoaPicker from './KeuCoaPicker';

/**
 * Petakan satu COA mkgapp ke akun mkgkeu langsung dari daftar (peran akuntansi).
 * Hanya alias yang disimpan; perubahan langsung dipakai pada posting berikutnya.
 */
export default function MappingDialog({ coa, open, onClose, onSaved }) {
  const [alias, setAlias] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setAlias(coa?.alias || '');
      setError('');
    }
  }, [open, coa]);

  if (!coa) return null;
  const status = COA_MAPPING_STATUS[coa.keu_mapping_status] || COA_MAPPING_STATUS.KOSONG;
  const changed = (alias || '') !== (coa.alias || '');

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const resp = await saveCoa(coa.id, { alias });
      const warning = resp?.diagnostic?.warning;
      openNotification({
        open: true,
        title: warning ? 'Tersimpan dengan catatan' : 'Tersimpan',
        message: alias ? `${coa.kode} ${coa.coa_name} → ${alias}.${warning ? ` ${warning}` : ''}` : `Pemetaan ${coa.kode} dikosongkan.`,
        alert: { color: warning ? 'warning' : 'success' }
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Pemetaan gagal disimpan'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="sm">
      <DialogTitle>Petakan ke akun mkgkeu</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: 'action.hover' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  {coa.bisnis_initial || coa.bisnis_name} · {coa.tipe_name || '-'}
                </Typography>
                <Typography variant="subtitle1">
                  {coa.kode} — {coa.coa_name}
                </Typography>
              </Box>
              <Chip size="small" variant="light" color={status.color} label={status.label} />
            </Stack>
            {coa.alias ? (
              <Typography variant="caption" color="text.secondary">
                Saat ini: {coa.alias}
                {coa.keu_coa_name ? ` ${coa.keu_coa_name}` : ''}
                {coa.keu_mapping_status !== 'VALID' ? ` — ${status.hint}` : ''}
              </Typography>
            ) : null}
          </Box>

          <KeuCoaPicker
            bisnisId={coa.bisnis_id}
            coaTipe={coa.coa_tipe}
            coaName={coa.coa_name}
            integrated={coa.integrated}
            value={alias}
            onChange={setAlias}
            error={error}
          />

          <Alert severity="info" variant="outlined">
            Pemetaan langsung dipakai pada jurnal berikutnya (Pengajuan Dana, biaya pembayaran, dst.). Jurnal yang sudah terposting tidak berubah.
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {coa.alias ? (
          <Button color="error" onClick={() => setAlias('')} disabled={saving || !alias} sx={{ mr: 'auto' }}>
            Kosongkan
          </Button>
        ) : null}
        <Button color="secondary" onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !changed}>
          {saving ? 'Menyimpan…' : 'Simpan pemetaan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
