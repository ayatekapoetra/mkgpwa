'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { saveMyBranch, useBranchSummary, useMyBranches } from 'api/fuel-management';
import {
  NO_BRANCH_MESSAGE,
  branchErrorMessage,
  branchLabel,
  fmtInt,
  fmtL,
  fmtLiter,
  fmtPct,
  fmtRp,
  mtdText,
  normalizeBranchSummary,
  normalizeMyBranches
} from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

function Kpi({ label, value, sub, testId }) {
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, p: 1.5, height: 1, bgcolor: 'background.paper' }} data-testid={testId}>
      <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {sub}
        </Typography>
      )}
    </Box>
  );
}

function SummaryBody({ summary, branchName }) {
  const mtd = mtdText(summary.periode);
  return (
    <Box data-testid="branch-summary">
      <Typography variant="h5" sx={{ mb: 1.5 }}>
        {`Ringkasan ${branchName}`}
        {mtd ? ` \u00b7 ${mtd}` : ''}
        {' \u00b7 hari operasional 07.00\u201306.59'}
      </Typography>
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Kpi label="Tangki" value={summary.tangki === null ? '\u2014' : `${fmtInt(summary.tangki)} tangki`} sub="aktif di cabang ini" testId="kpi-tangki" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Kpi label="PO MTD" value={`${fmtInt(summary.po.jumlah)} PO`} sub={`${fmtLiter(summary.po.volume, 0)} \u00b7 ${fmtRp(summary.po.nilai)}`} testId="kpi-po" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Kpi
            label="Menunggu persetujuan"
            value={summary.poMenunggu && summary.poMenunggu.jumlah !== null ? `${fmtInt(summary.poMenunggu.jumlah)} PO` : '\u2014'}
            sub={summary.poMenunggu ? `${fmtLiter(summary.poMenunggu.volume, 0)} \u00b7 ${fmtRp(summary.poMenunggu.nilai)}` : ''}
            testId="kpi-po-menunggu"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Kpi
            label="Menunggu verifikasi"
            value={fmtLiter(summary.menunggu.liter)}
            sub={summary.menunggu.jumlah === null ? '' : `${fmtInt(summary.menunggu.jumlah)} penerimaan`}
            testId="kpi-menunggu"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Kpi label="Stok solar hari ini" value={fmtLiter(summary.stokTotal)} sub="saldo semua tangki cabang" testId="kpi-stok" />
        </Grid>
      </Grid>

      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        Solar keluar MTD per pekerjaan (L)
      </Typography>
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {summary.solarKeluar.map((j) => (
          <Grid item xs={6} md={3} key={j.key}>
            <Kpi label={j.label} value={fmtL(j.value)} testId={`job-${j.key}`} />
          </Grid>
        ))}
      </Grid>

      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        Stok solar hari ini per tangki
      </Typography>
      <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 560 }} data-testid="branch-tanks">
          <TableHead>
            <TableRow>
              <TableCell>Tangki</TableCell>
              <TableCell align="right">Kapasitas</TableCell>
              <TableCell align="right">Stok hari ini (L)</TableCell>
              <TableCell align="right">% isi</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>Sonding tutup kemarin</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!summary.tanks.length && (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Belum ada tangki di cabang ini</Typography>
                </TableCell>
              </TableRow>
            )}
            {summary.tanks.map((t) => (
              <TableRow key={t.id} hover>
                <TableCell sx={{ fontWeight: 600 }}>{t.nama ? `${t.kode} \u2014 ${t.nama}` : t.kode}</TableCell>
                <TableCell align="right">{t.kapasitas === null ? '\u2014' : `${fmtL(t.kapasitas, 0)} L`}</TableCell>
                <TableCell align="right" sx={{ color: t.minus ? 'error.main' : undefined, fontWeight: t.minus ? 700 : undefined }}>
                  {fmtL(t.stok)}
                </TableCell>
                <TableCell align="right">{t.persen === null || t.minus ? '\u2014' : fmtPct(t.persen)}</TableCell>
                <TableCell>
                  <Chip size="small" color={t.sonding.color} label={t.sonding.label} variant="light" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

// FUEL-008: tab "Cabang" di Transaksi. Pilih cabang aktif (diingat BE per user) + ringkasan cabang.
export default function BranchScreen() {
  const { raw, loading, error, mutate } = useMyBranches();
  const my = useMemo(() => normalizeMyBranches(raw), [raw]);
  const [pick, setPick] = useState('');
  const [saving, setSaving] = useState(false);
  const activeId = pick || my.selectedId || '';
  const active = my.branches.find((b) => b.id === activeId) || null;
  const sum = useBranchSummary(active ? active.id : null);
  const summary = useMemo(() => (sum.raw ? normalizeBranchSummary(sum.raw) : null), [sum.raw]);

  useEffect(() => {
    // Tanpa pilihan tersimpan: pakai cabang pertama yang diizinkan (R5) dan simpan agar tab lain tersaring.
    if (!raw || my.none || my.selectedId || pick) return;
    setPick(my.branches[0].id);
    saveMyBranch(my.branches[0].id).then(() => mutate()).catch((err) => notify('error', branchErrorMessage(err, 'Gagal menyimpan cabang aktif')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);

  const change = async (e) => {
    const id = e.target.value;
    if (saving || id === activeId) return;
    const before = pick;
    setPick(id);
    setSaving(true);
    try {
      await saveMyBranch(id);
      await mutate();
      notify('success', 'Cabang aktif diubah.');
    } catch (err) {
      setPick(before);
      notify('error', branchErrorMessage(err, 'Gagal menyimpan cabang aktif'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box data-testid="fuel-branch">
      <MainCard>
        <Typography variant="h4" component="h1" sx={{ mb: 0.5 }}>
          Cabang
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
          Fuel Management › Transaksi › Cabang
        </Typography>
        {loading && <LinearProgress sx={{ mb: 1 }} />}
        {error && !loading && (
          <Alert severity="error" sx={{ mb: 2 }} data-testid="branch-error">
            {branchErrorMessage(error, 'Gagal memuat daftar cabang')}
          </Alert>
        )}
        {!loading && !error && raw && my.none && (
          <Alert severity="warning" data-testid="branch-none">
            {NO_BRANCH_MESSAGE}
          </Alert>
        )}
        {!my.none && raw && (
          <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
            <Grid item xs={12} md={5}>
              <TextField
                select
                fullWidth
                size="small"
                label="Cabang transaksi aktif"
                value={activeId}
                onChange={change}
                disabled={saving}
                inputProps={{ 'data-testid': 'branch-select' }}
              >
                {my.branches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    {branchLabel(b)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={7}>
              <Typography variant="body2" color="text.secondary">
                Dipilih sekali di sini, diingat untuk akun Anda; tab Purchase Order s/d Sonding Tutup otomatis hanya menampilkan transaksi cabang ini.
                Hanya cabang yang diizinkan admin yang muncul.
              </Typography>
            </Grid>
          </Grid>
        )}
        {active && sum.loading && !summary && <LinearProgress />}
        {active && sum.error && !sum.loading && (
          <Alert severity="error" data-testid="branch-summary-error">
            {branchErrorMessage(sum.error, 'Gagal memuat ringkasan cabang')}
          </Alert>
        )}
        {active && summary && !summary.ok && !sum.loading && summary.message && <Alert severity="error">{summary.message}</Alert>}
        {active && summary?.ok && !sum.error && <SummaryBody summary={summary} branchName={active.nama} />}
      </MainCard>
    </Box>
  );
}
