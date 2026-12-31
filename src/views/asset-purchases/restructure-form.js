'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { DocumentUpload, Trash } from 'iconsax-react';

import { assetEndpoints, assetMutation, getAssetErrorMessage, useAssetContract } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { date, humanize, money } from './presentation';
import { parseInstallmentWorkbook } from './installment-table';

const today = () => new Date().toISOString().slice(0, 10);
const num = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const cents = (value) => Math.round(num(value) * 100);
const addMonths = (dateText, months) => {
  if (!dateText) return '';
  const [y, m, d] = dateText.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + Number(months), 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
};
const REPLACEABLE = ['SCHEDULED', 'DUE', 'OVERDUE'];

/**
 * PRD Pembelian Aset v1.1 #16 — restrukturisasi kontrak dengan tabel angsuran baru dari leasing.
 * Angsuran belum dibayar diganti tabel baru (versi jadwal berikutnya); angsuran lunas & versi lama tetap sebagai riwayat.
 * Selisih pokok dijurnal mkgkeu (pokok naik → beban, pokok turun → pendapatan lain-lain).
 */
export default function RestructureForm({ contractId }) {
  const router = useRouter();
  const result = useAssetContract(contractId);
  const contract = result.row;
  const fileRef = useRef(null);
  const [schedule, setSchedule] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [form, setForm] = useState({ reason: '', effective_date: today(), start_date: '' });
  const [saving, setSaving] = useState(false);
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }));

  const current = useMemo(() => {
    const rows = (contract?.installments || []).filter((row) => row.status !== 'RESTRUCTURED');
    const replaced = rows.filter((row) => REPLACEABLE.includes(row.status) && num(row.paid_amount) === 0);
    const blocking = rows.filter((row) => ['PARTIALLY_PAID', 'PAYMENT_IN_PROCESS'].includes(row.status));
    const kept = rows.filter((row) => !replaced.includes(row));
    const lastPaid = kept.reduce((max, row) => Math.max(max, Number(row.installment_number)), 0);
    const oldPrincipalCents = replaced.reduce((sum, row) => sum + cents(row.principal_amount), 0);
    const firstReplaced = replaced[0];
    return { replaced, blocking, kept, lastPaid, oldPrincipalCents, firstReplaced };
  }, [contract]);

  if (result.loading) return <LoadingScreen fullScreen={false} message="Memuat kontrak" />;
  if (result.error || !contract) return <ErrorScreen error={result.error || { message: 'Kontrak tidak ditemukan' }} variant="data" showDetails={false} />;

  const startDate = form.start_date || (current.firstReplaced ? addMonths(String(current.firstReplaced.due_date).slice(0, 10), -1) : today());
  const newPrincipalCents = schedule ? schedule.installments.reduce((sum, row) => sum + cents(row.principal_amount), 0) : 0;
  const deltaCents = newPrincipalCents - current.oldPrincipalCents;
  const liabilityName = contract.ownership_scheme === 'SGU' ? 'Utang Aset SGU' : 'Utang Angsuran Pinjaman';
  const blockers = [];
  if (!result.permissions.can_manage_contract) blockers.push('Anda tidak memiliki hak mengelola kontrak pembiayaan.');
  if (!['ACTIVE', 'SUSPENDED', 'RESTRUCTURED'].includes(contract.status)) blockers.push(`Kontrak berstatus ${humanize(contract.status)} tidak dapat direstrukturisasi.`);
  if (current.blocking.length) blockers.push(`Angsuran #${current.blocking.map((row) => row.installment_number).join(', #')} sedang/sebagian dibayar — selesaikan dulu.`);
  if (!current.replaced.length) blockers.push('Tidak ada angsuran tersisa yang dapat direstrukturisasi.');
  const valid = !blockers.length && schedule && form.reason.trim().length >= 5 && form.effective_date && startDate;

  const onUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const blocks = parseInstallmentWorkbook(XLSX, await file.arrayBuffer()).filter((block) => !block.errors.length).map((block) => ({ ...block, file_name: file.name }));
      if (!blocks.length) {
        openNotification({ open: true, title: 'error', message: 'Tabel angsuran tidak dikenali. Format: No | Payment Amount | Interest | Principal | Principal Balance.', alert: { color: 'error' } });
        return;
      }
      const ranked = [...blocks].sort((a, b) => Number(String(b.contract_number) === String(contract.contract_number)) - Number(String(a.contract_number) === String(contract.contract_number)));
      if (ranked.length === 1) setSchedule(ranked[0]);
      else setCandidates(ranked);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: `File tidak dapat dibaca: ${error.message}`, alert: { color: 'error' } });
    }
  };

  const submit = async () => {
    setSaving(true);
    try {
      await assetMutation('post', `${assetEndpoints.contract(contractId)}/restructure`, {
        reason: form.reason.trim(),
        effective_date: form.effective_date,
        start_date: startDate,
        interest_rate: schedule.estimated_rate ?? null,
        source_file_name: schedule.file_name || null,
        source_contract_number: schedule.contract_number || null,
        installments: schedule.installments.map((row) => ({ principal_amount: row.principal_amount, interest_amount: row.interest_amount }))
      }, contract.version);
      openNotification({ open: true, title: 'success', message: deltaCents ? 'Restrukturisasi tersimpan — selisih pokok dikirim ke akuntansi.' : 'Restrukturisasi tersimpan — pokok tidak berubah.', alert: { color: 'success' } });
      router.push(`/asset-financing-contracts/${contractId}`);
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Restrukturisasi gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  return <>
    <Breadcrumbs custom heading="Restrukturisasi Kontrak" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Kontrak Pembiayaan', to: '/asset-financing-contracts' }, { title: contract.contract_number, to: `/asset-financing-contracts/${contractId}` }, { title: 'Restrukturisasi' }]} />
    <MainCard title={`Restrukturisasi — kontrak ${contract.contract_number}`}>
      <Stack spacing={2.5}>
        <Alert severity="info">Upload tabel angsuran baru dari leasing. Angsuran yang <b>belum dibayar</b> ({current.replaced.length} baris) diganti tabel baru; angsuran lunas ({current.kept.length}) tetap. Jadwal lama tersimpan sebagai riwayat. Bila pokok berubah, selisihnya dijurnal ke akuntansi.</Alert>
        {blockers.map((text) => <Alert key={text} severity="warning">{text}</Alert>)}

        <Paper variant="outlined" sx={{ p: 2, borderStyle: 'dashed' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between">
            <Box>
              <Typography fontWeight={700}>Tabel angsuran baru (.xlsx)</Typography>
              <Typography variant="body2" color="text.secondary">{schedule ? `${schedule.provider_name || '-'} · ${schedule.contract_number || '-'} · ${schedule.tenor_months} baris · ${schedule.file_name || ''}` : 'Format sama dengan upload kontrak: No | Payment Amount | Interest | Principal | Principal Balance.'}</Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <input ref={fileRef} type="file" hidden accept=".xlsx,.xls" onChange={onUpload} />
              <Button variant="outlined" startIcon={<DocumentUpload size={17} />} disabled={saving || Boolean(blockers.length)} onClick={() => fileRef.current?.click()}>{schedule ? 'Ganti tabel' : 'Upload tabel baru'}</Button>
              {schedule && <Button color="error" startIcon={<Trash size={17} />} onClick={() => setSchedule(null)}>Hapus</Button>}
            </Stack>
          </Stack>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}><TextField fullWidth required multiline minRows={2} label="Alasan restrukturisasi" placeholder="mis. Perpanjangan tenor 12 bulan sesuai surat leasing No. ..." value={form.reason} onChange={set('reason')} /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Tanggal berlaku" InputLabelProps={{ shrink: true }} value={form.effective_date} onChange={set('effective_date')} helperText="Tanggal jurnal selisih pokok" /></Grid>
          <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Mulai jadwal baru" InputLabelProps={{ shrink: true }} value={startDate} onChange={set('start_date')} helperText={`Angsuran #${current.lastPaid + 1} = 1 bulan setelah tanggal ini`} /></Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Sisa pokok jadwal lama</Typography><Typography fontWeight={700}>{money(current.oldPrincipalCents / 100)}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Pokok jadwal baru</Typography><Typography fontWeight={700}>{schedule ? money(newPrincipalCents / 100) : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Selisih pokok</Typography><Typography fontWeight={700} color={!schedule || deltaCents === 0 ? 'text.primary' : deltaCents > 0 ? 'error.main' : 'success.main'}>{schedule ? `${deltaCents > 0 ? '+' : ''}${money(deltaCents / 100)}` : '-'}</Typography></Grid>
            <Grid item xs={6} md={3}><Typography variant="caption" color="text.secondary">Jatuh tempo baru</Typography><Typography fontWeight={700}>{schedule ? date(addMonths(startDate, schedule.installments.length)) : '-'}</Typography></Grid>
          </Grid>
          {schedule && deltaCents !== 0 && <Typography variant="caption" color="text.secondary" display="block" mt={1}>{deltaCents > 0 ? `Pokok naik (mis. bunga/denda tertunggak dijadikan pokok): akuntansi mencatat D Beban Bunga Leasing / K ${liabilityName}.` : `Pokok turun (keringanan dari leasing): akuntansi mencatat D ${liabilityName} / K Pendapatan Lain-lain.`}</Typography>}
        </Paper>

        {schedule && <Box sx={{ maxHeight: 320, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead><TableRow><TableCell>No</TableCell><TableCell>Jatuh tempo</TableCell><TableCell align="right">Angsuran</TableCell><TableCell align="right">Bunga</TableCell><TableCell align="right">Pokok</TableCell></TableRow></TableHead>
            <TableBody>{schedule.installments.map((row, index) => <TableRow key={row.installment_number}><TableCell>{current.lastPaid + index + 1}</TableCell><TableCell>{addMonths(startDate, index + 1)}</TableCell><TableCell align="right">{money(row.total_due)}</TableCell><TableCell align="right">{money(row.interest_amount)}</TableCell><TableCell align="right">{money(row.principal_amount)}</TableCell></TableRow>)}</TableBody>
          </Table>
        </Box>}

        <Divider />
        <Box display="flex" justifyContent="flex-end" gap={1}>
          <Button component={Link} href={`/asset-financing-contracts/${contractId}`} disabled={saving}>Batal</Button>
          <Button variant="contained" disabled={saving || !valid} onClick={submit}>{saving ? 'Menyimpan...' : 'Simpan restrukturisasi'}</Button>
        </Box>
      </Stack>
    </MainCard>

    <Dialog open={candidates.length > 0} onClose={() => setCandidates([])} fullWidth maxWidth="md">
      <DialogTitle>Pilih tabel angsuran</DialogTitle>
      <DialogContent>
        <Table size="small">
          <TableHead><TableRow><TableCell>Leasing</TableCell><TableCell>No. kontrak</TableCell><TableCell align="right">Baris</TableCell><TableCell align="right">Pokok</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>{candidates.map((block, index) => <TableRow key={`${block.contract_number}-${index}`} hover>
            <TableCell>{block.provider_name || '-'}</TableCell>
            <TableCell>{block.contract_number || '-'}{String(block.contract_number) === String(contract.contract_number) ? <Chip size="small" color="success" label="kontrak ini" sx={{ ml: 1 }} /> : null}</TableCell>
            <TableCell align="right">{block.tenor_months}</TableCell>
            <TableCell align="right">{money(block.principal_amount)}</TableCell>
            <TableCell><Button size="small" variant="contained" onClick={() => { setSchedule(block); setCandidates([]); }}>Pakai</Button></TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </DialogContent>
      <DialogActions><Button onClick={() => setCandidates([])}>Batal</Button></DialogActions>
    </Dialog>
  </>;
}
