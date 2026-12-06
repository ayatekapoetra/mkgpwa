'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { openNotification } from 'api/notification';
import { downloadReport, fetchPartnerOptions, fetchSupplierOptions, fetchTankOptions, useReport, useReportAccess } from 'api/fuel-management';
import { saveBlob } from '../purchase-orders/download';
import {
  buildCards,
  buildReportParams,
  cellTone,
  defaultFilters,
  formatCell,
  formatTotalCell,
  getReportTab,
  isNumericCol,
  normalizeReport,
  reportErrorMessage,
  reportFilename,
  reportLink,
  resolveReportAccess,
  resolveReportTab,
  truncationNote,
  validateReportFilter,
  visibleReportTabs
} from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const cardSx = { p: 1.5, borderRadius: 1.5, border: 1, borderColor: 'divider', bgcolor: 'background.paper', height: 1 };
const headSx = { fontWeight: 700, whiteSpace: 'nowrap', bgcolor: 'action.hover' };

// ---------- komponen generik (kartu & kolom dibaca dari metadata BE) ----------
export function SummaryCards({ cards }) {
  return (
    <Grid container spacing={1.5} sx={{ mb: 2 }} data-testid="report-cards">
      {cards.map((c) => (
        <Grid item xs={12} sm={6} md={3} key={c.key}>
          <Box sx={cardSx}>
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.3 }}>
              {c.label}
            </Typography>
            {c.values.map((v) => (
              <Stack key={v.key} direction="row" justifyContent="space-between" alignItems="baseline" spacing={1} data-testid={`card-${c.key}-${v.key}`}>
                <Typography variant="caption" color="text.secondary" title={v.range}>
                  {v.label}
                </Typography>
                <Typography variant={v.key === 'rentang' ? 'h6' : 'body1'} sx={{ fontWeight: v.key === 'rentang' ? 700 : 500, wordBreak: 'break-word', textAlign: 'right' }}>
                  {v.value}
                </Typography>
              </Stack>
            ))}
          </Box>
        </Grid>
      ))}
    </Grid>
  );
}

// Sel tabel: teks biasa, atau tautan ke halaman sumber bila BE mengirim ID baris.
function CellContent({ column, row, href }) {
  const text = formatCell(column, row);
  if (!href) return text;
  return (
    <Typography component={NextLink} href={href} color="primary" variant="body2" sx={{ textDecoration: 'underline' }} data-testid="report-link">
      {text}
    </Typography>
  );
}

export function ReportTable({ table, reportKey, filters }) {
  const { columns, rows, total } = table;
  const note = truncationNote(table);
  return (
    <Box sx={{ ...cardSx, p: 0, overflow: 'hidden' }} data-testid={`report-table-${table.key}`}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, px: 1.5, pt: 1.25, pb: 0.75 }}>
        {table.title}
      </Typography>
      {note && (
        <Alert severity="warning" sx={{ mx: 1.5, mb: 1 }} data-testid="report-truncated">
          {note}
        </Alert>
      )}
      {!rows.length ? (
        <Alert severity="info" sx={{ m: 1.5 }}>
          Tidak ada data pada rentang ini.
        </Alert>
      ) : (
        <TableContainer sx={{ maxHeight: 520, maxWidth: '100%', overflowX: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {columns.map((c) => (
                  <TableCell key={c.key} align={isNumericCol(c) ? 'right' : 'left'} sx={headSx}>
                    {c.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i} hover>
                  {columns.map((c) => (
                    <TableCell key={c.key} align={isNumericCol(c) ? 'right' : 'left'} sx={{ color: cellTone(c, row[c.key]), whiteSpace: 'nowrap' }}>
                      <CellContent column={c} row={row} href={reportLink(reportKey, table.key, c.key, row, filters)} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {total && (
                <TableRow data-testid="report-total-row" sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                  {columns.map((c, i) => (
                    <TableCell key={c.key} align={isNumericCol(c) ? 'right' : 'left'}>
                      {formatTotalCell(c, total, i)}
                    </TableCell>
                  ))}
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}

function ReportFilterBar({ tab, form, setForm, onApply, options, downloading, onDownload, disabled, branches = [] }) {
  return (
    <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="center" data-testid="report-filter">
      <Grid item xs={6} md={2}>
        <TextField type="date" size="small" fullWidth label="Dari" value={form.dari} onChange={(e) => setForm({ ...form, dari: e.target.value })} InputLabelProps={{ shrink: true }} />
      </Grid>
      <Grid item xs={6} md={2}>
        <TextField type="date" size="small" fullWidth label="Sampai" value={form.sampai} onChange={(e) => setForm({ ...form, sampai: e.target.value })} InputLabelProps={{ shrink: true }} />
      </Grid>
      {branches.length > 0 && (
        <Grid item xs={6} md={2}>
          <TextField select size="small" fullWidth label="Cabang" value={form.branch_id ?? ''} onChange={(e) => setForm({ ...form, branch_id: e.target.value })} inputProps={{ 'data-testid': 'report-branch' }}>
            <MenuItem value="">Semua</MenuItem>
            {branches.map((b) => (
              <MenuItem key={b.id} value={b.id}>
                {b.nama}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      )}
      {tab.filters.map((f) => (
        <Grid item xs={6} md={2} key={f.key}>
          <TextField select size="small" fullWidth label={f.label} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
            {!f.noAll && <MenuItem value="">Semua</MenuItem>}
            {(options[f.key] || []).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      ))}
      <Grid item xs={12} md="auto">
        <Typography variant="caption" color="text.secondary">
          Hari operasional 07.00 {'\u2013'} 06.59 WITA
        </Typography>
      </Grid>
      <Grid item xs={12} md>
        <Stack direction="row" spacing={1} justifyContent={{ xs: 'flex-start', md: 'flex-end' }} flexWrap="wrap" useFlexGap>
          <Button variant="contained" onClick={onApply}>
            Terapkan
          </Button>
          <Button variant="outlined" color="success" onClick={() => onDownload('xlsx')} disabled={disabled || !!downloading} data-testid="report-xlsx">
            {downloading === 'xlsx' ? 'Mengunduh\u2026' : 'Unduh Excel'}
          </Button>
          <Button variant="outlined" color="error" onClick={() => onDownload('pdf')} disabled={disabled || !!downloading} data-testid="report-pdf">
            {downloading === 'pdf' ? 'Menyiapkan\u2026' : 'Cetak PDF'}
          </Button>
        </Stack>
      </Grid>
    </Grid>
  );
}

// Opsi pilihan filter: tangki/supplier/mitra dari master, sisanya statis.
function useFilterOptions(tab) {
  const [master, setMaster] = useState({ tanks: [], suppliers: [], partners: [] });
  const needs = useMemo(() => new Set(tab.filters.map((f) => f.source)), [tab]);
  useEffect(() => {
    let alive = true;
    const run = async () => {
      const [tanks, suppliers, partners] = await Promise.all([
        needs.has('tanks') ? fetchTankOptions().catch(() => []) : [],
        needs.has('suppliers') ? fetchSupplierOptions().catch(() => []) : [],
        needs.has('partners') ? fetchPartnerOptions().catch(() => []) : []
      ]);
      if (alive) setMaster({ tanks, suppliers, partners });
    };
    run();
    return () => {
      alive = false;
    };
  }, [needs]);
  return useMemo(() => {
    const out = {};
    tab.filters.forEach((f) => {
      if (f.source === 'static') out[f.key] = f.options;
      else if (f.source === 'tanks') out[f.key] = master.tanks.map((t) => [String(t.id), t.kode || t.nama]);
      else if (f.source === 'suppliers') out[f.key] = master.suppliers.map((s) => [String(s.pemasok_id ?? s.id), s.nama || s.kode]);
      else if (f.source === 'partners') out[f.key] = master.partners.map((p) => [String(p.id), p.nama || p.kode]);
      else out[f.key] = [];
    });
    return out;
  }, [tab, master]);
}

function ReportBody({ tabKey, branches }) {
  const tab = getReportTab(tabKey);
  const [form, setForm] = useState(() => defaultFilters(tabKey));
  const [applied, setApplied] = useState(form);
  const [filterError, setFilterError] = useState('');
  const [downloading, setDownloading] = useState('');
  const params = useMemo(() => buildReportParams(applied), [applied]);
  const { raw, loading, error } = useReport(tab.endpoint, params);
  // `expected` menolak respons laporan lain (tab berganti cepat / data usang).
  const report = useMemo(() => normalizeReport(raw, tab.key), [raw, tab.key]);
  const cards = useMemo(() => (report.ok ? buildCards(report) : []), [report]);
  const options = useFilterOptions(tab);

  const apply = () => {
    const found = validateReportFilter(form);
    setFilterError(found);
    if (!found) setApplied(form);
  };

  const download = useCallback(
    async (format) => {
      if (downloading) return;
      setDownloading(format);
      try {
        const { blob, filename } = await downloadReport(tab.endpoint, params, format, reportFilename(tab.endpoint, applied, format));
        saveBlob(blob, filename);
      } catch (err) {
        notify('error', reportErrorMessage(err, format === 'pdf' ? 'Gagal membuat PDF' : 'Gagal mengunduh Excel'));
      } finally {
        setDownloading('');
      }
    },
    [downloading, tab, params, applied]
  );

  const errText = error ? reportErrorMessage(error, 'Gagal memuat laporan') : !loading && raw && !report.ok ? report.message : '';

  return (
    <Box data-testid={`report-${tab.key}`}>
      <ReportFilterBar branches={branches} tab={tab} form={form} setForm={setForm} onApply={apply} options={options} downloading={downloading} onDownload={download} disabled={loading || !!errText} />
      {filterError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {filterError}
        </Alert>
      )}
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {errText && !loading && (
        <Alert severity="error" sx={{ mb: 2 }} data-testid="report-error">
          {errText}
        </Alert>
      )}
      {report.ok && !loading && !error && (
        <>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {report.judul}
            {report.dibuat ? ` \u00b7 dibuat ${report.dibuat} WITA` : ''}
          </Typography>
          {report.pengaturan?.label && (
            <Alert severity="info" sx={{ mb: 1.5 }} data-testid="report-pengaturan">
              {`Sonding: ${report.pengaturan.label}`}
            </Alert>
          )}
          <SummaryCards cards={cards} />
          {report.tables.map((t) => (
            <Box key={t.key} sx={{ mb: 1.5 }}>
              <ReportTable table={t} reportKey={tab.key} filters={applied} />
            </Box>
          ))}
          {report.catatan.length > 0 && (
            <Box sx={{ mb: 1.5 }} data-testid="report-catatan">
              {report.catatan.map((c) => (
                <Typography key={c} variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  {c}
                </Typography>
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

// Halaman Laporan: tab hanya yang diizinkan BE (reports/access, fail-closed), ?tab=<kunci>.
export default function FuelReportsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const access = resolveReportAccess(useReportAccess());
  const tabs = visibleReportTabs(access.reports);
  const tabKey = resolveReportTab(searchParams.get('tab'), access.reports);

  const onChange = (_e, value) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', value);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <Box data-testid="fuel-reports">
      <Typography variant="h4" sx={{ mb: 0.5 }}>
        Laporan Fuel Management
      </Typography>
      {access.status === 'loading' && <LinearProgress sx={{ my: 2 }} />}
      {access.status === 'denied' && (
        <Alert severity="error" sx={{ my: 2 }} data-testid="report-denied">
          {access.message}
        </Alert>
      )}
      {access.status === 'ok' && tabKey && (
        <>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, maxWidth: '100%' }} data-testid="fuel-reports-tabs">
            <Tabs value={tabKey} onChange={onChange} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Jenis laporan">
              {tabs.map((t) => (
                <Tab key={t.key} value={t.key} label={t.label} sx={{ textTransform: 'none' }} />
              ))}
            </Tabs>
          </Box>
          <ReportBody key={tabKey} tabKey={tabKey} branches={access.branches} />
        </>
      )}
    </Box>
  );
}
