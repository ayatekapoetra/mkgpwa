'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import axios from 'utils/axios';

const pretty = (value) => JSON.stringify(value, null, 2);

export default function AccountingPanel({ row, canValidate }) {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState('');
  const [payload, setPayload] = useState('{}');
  const [lastResult, setLastResult] = useState(null);
  const base = `/pengajuan-dana/${encodeURIComponent(row.id)}`;
  const refresh = useCallback(async () => {
    try {
      const integration = await axios.get(`${base}/accounting/integration`);
      setOverview(integration.data.data);
    } catch (err) { setError(err.message || 'Status akunting gagal dimuat'); }
  }, [base]);
  useEffect(() => { refresh(); }, [refresh]);

  async function act(fn) {
    setBusy(true);
    setError('');
    try { await fn(); await refresh(); } catch (err) { setError(err.response?.data?.message || err.message || 'Operasi gagal'); } finally { setBusy(false); }
  }

  const templates = {
    budget: { evidence_id: '', evidence_line_id: '', expense_net: '0.00', recoverable_tax: '0.00', nonrecoverable_tax: '0.00', tax: { rate: '0.000000', recoverability: 'NONE', tax_document_ref: null }, evidence_refs: [], approval_ref: '' },
    backfill: { reason: '', approval_ref: '' },
    routes: { entries: [{ economic_document_type: 'INVOICE', economic_document_ref: '', route_owner: 'PD_V4', decision_ref: '', legacy_posting_ref: null }] },
    export: { manifest_id: '', revision: 1, decision_ref: '' }
  };
  const paths = { budget: 'evidence-budgets', backfill: 'backfill', routes: 'route-ownership', export: 'route-manifest-export' };

  return <Paper variant="outlined" sx={{ p: 2.5 }}>
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} alignItems="center"><Typography variant="h6">Akunting</Typography><Button disabled={busy} onClick={refresh}>Muat ulang</Button></Stack>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {overview && <Stack direction="row" spacing={1}><Chip label={`Workflow: ${overview.workflow_status}`} /><Chip color={overview.integration_enabled ? 'success' : 'default'} label={`Integrasi ${overview.integration_enabled ? 'aktif' : 'nonaktif'}`} /></Stack>}
      {(overview?.recognitions || []).map(entry => <Box key={`${entry.recognition_ref}:${entry.version_no}`}><Typography>{entry.recognition_ref} v{entry.version_no} — {entry.total_amount} {entry.currency}</Typography><Typography variant="body2">{entry.status} / {entry.integration_status} / jurnal {entry.accounting_journal_ref || 'belum terbentuk'}</Typography><Typography variant="caption">Event {entry.event_id}</Typography>{entry.last_error && <Alert severity="warning">{entry.last_error}</Alert>}</Box>)}
      {canValidate && <>
        <Alert severity="info">Pembatalan otomatis dan uang muka belum tersedia. Koreksi pembukuan dilakukan melalui jurnal penyesuaian manual di mkgkeu.</Alert>
        <TextField select label="Tindakan Finance" value={operation} onChange={event => { setOperation(event.target.value); setLastResult(null); setPayload(pretty(templates[event.target.value] || {})); }}><MenuItem value="">Pilih tindakan</MenuItem><MenuItem value="budget">Setujui kapasitas bukti</MenuItem><MenuItem value="backfill">Kirim snapshot backfill</MenuItem><MenuItem value="routes">Daftarkan ownership route (Controller)</MenuItem><MenuItem value="export">Ekspor registry route (Controller)</MenuItem></TextField>
        {operation && <>
          <TextField label="Data transaksi (JSON)" multiline minRows={7} value={payload} onChange={event => setPayload(event.target.value)} />
          <Button variant="contained" disabled={busy} onClick={() => act(async () => {
            const response = await axios.post(`${base}/accounting/${paths[operation]}`, JSON.parse(payload), { skipOfflineQueue: true });
            setLastResult(response.data.data);
          })}>{busy ? 'Memproses...' : 'Proses transaksi'}</Button>
          {lastResult && <TextField label="Hasil operasi / dokumen ekspor" multiline minRows={4} value={pretty(lastResult)} InputProps={{ readOnly: true }} />}
        </>}
      </>}
    </Stack>
  </Paper>;
}
