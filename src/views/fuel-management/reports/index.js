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
import { downloadReport, errorMessage, fetchPartnerOptions, fetchSupplierOptions, fetchTankOptions, useReport } from 'api/fuel-management';
import { saveBlob } from '../purchase-orders/download';
import {
  REPORT_TABS,
  buildReportParams,
  cellTone,
  defaultFilters,
  filterDetailRows,
  formatCell,
  formatTotalCell,
  getReportTab,
  isNumericCol,
  normalizeReport,
  normalizeTable,
  reportFilename,
  reportYear,
  resolveReportTab,
  responseOptions,
  validateReportFilter
} from './utils';

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const cardSx = { p: 1.5, borderRadius: 1.5, border: 1, borderColor: 'divider', bgcolor: 'background.paper', height: 1 };
const headSx = { fontWeight: 700, whiteSpace: 'nowrap', bgcolor: 'action.hover' };

// ---------- komponen generik ----------
export function SummaryCards({ cards }) {
  return (
    <Grid container spacing={1.5} sx={{ mb: 2 }} data-testid="report-cards">
      {cards.map((c) => (
        <Grid item xs={12} sm={6} md={3} key={c.key}>
          <Box sx={cardSx}>
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.3 }}>
              {c.label}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
              {c.value}
            </Typography>
            {c.sub && (
              <Typography variant="caption" color="text.secondary">
                {c.sub}
              </Typography>
            )}
          </Box>
        </Grid>
      ))}
    </Grid>
  );
}

export function ReportTable({ title, table, ctx, onRowClick, activeKey, rowKeyOf }) {
  const { columns, rows, total } = table;
  return (
    <Box sx={{ ...cardSx, p: 0, overflow: 'hidden' }} data-testid={`report-table-${title}`}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, px: 1.5, pt: 1.25, pb: 0.75 }}>
        {title}
      </Typography>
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
              {rows.map((row, i) => {
                const rk = rowKeyOf ? rowKeyOf(row) : i;
                return (
                  <TableRow key={`${rk}-${i}`} hover selected={!!activeKey && activeKey === rk} onClick={onRowClick ? () => onRowClick(row) : undefined} sx={{ cursor: onRowClick ? 'pointer' : 'default' }}>
                    {columns.map((c) => {
                      const text = formatCell(c, row);
                      const href = c.link ? c.link(row, ctx) : null;
                      return (
                        <TableCell key={c.key} align={isNumericCol(c) ? 'right' : 'left'} sx={{ color: cellTone(c, row), whiteSpace: 'nowrap' }}>
                          {href && text !== '\u2014' ? (
                            <NextLink href={href} onClick={(e) => e.stopPropagation()} style={{ color: 'inherit', textDecoration: 'underline' }}>
                              {text}
                            </NextLink>
                          ) : (
                            text
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
              {total && (
                <TableRow data-testid="report-total-row" sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                  {columns.map((c, i) => (
                    <TableCell key={c.key} align={isNumericCol(c) ? 'right' : 'left'} sx={{ color: i === 0 ? undefined : cellTone({ ...c, get: undefined }, { [c.key]: total.values[c.key] }) }}>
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

function ReportFilterBar({ tab, form, setForm, onApply, options, downloading, onDownload, disabled }) {
  return (
    <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="center" data-testid="report-filter">
      <Grid item xs={6} md={2}>
        <TextField type="date" size="small" fullWidth label="Dari" value={form.dari} onChange={(e) => setForm({ ...form, dari: e.target.value })} InputLabelProps={{ shrink: true }} />
      </Grid>
      <Grid item xs={6} md={2}>
        <TextField type="date" size="small" fullWidth label="Sampai" value={form.sampai} onChange={(e) => setForm({ ...form, sampai: e.target.value })} InputLabelProps={{ shrink: true }} />
      </Grid>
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
          Hari operasional 07.00 {'\u2013'} 06.59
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

// Opsi pilihan filter: tangki/supplier/mitra diambil dari master, sisanya statis atau dari respons BE.
function useFilterOptions(tab, filtersFromReport) {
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
      else out[f.key] = responseOptions(filtersFromReport, f.key);
    });
    return out;
  }, [tab, master, filtersFromReport]);
}

function ReportBody({ tabKey }) {
  const tab = getReportTab(tabKey);
  const [form, setForm] = useState(() => defaultFilters(tabKey));
  const [applied, setApplied] = useState(form);
  const [filterError, setFilterError] = useState('');
  const [downloading, setDownloading] = useState('');
  const [detailDate, setDetailDate] = useState('');
  const params = useMemo(() => buildReportParams(applied), [applied]);
  const { raw, loading, error } = useReport(tab.endpoint, params);
  const report = useMemo(() => normalizeReport(raw), [raw]);
  const options = useFilterOptions(tab, report.filters);

  const apply = () => {
    const found = validateReportFilter(form);
    setFilterError(found);
    if (!found) {
      setApplied(form);
      setDetailDate('');
    }
  };

  const download = useCallback(
    async (format) => {
      if (downloading) return;
      setDownloading(format);
      try {
        const { blob, filename } = await downloadReport(tab.endpoint, params, format, reportFilename(tab.key, applied, format));
        saveBlob(blob, filename);
      } catch (err) {
        notify('error', errorMessage(err, format === 'pdf' ? 'Gagal membuat PDF' : 'Gagal mengunduh Excel'));
      } finally {
        setDownloading('');
      }
    },
    [downloading, tab, params, applied]
  );

  const ctx = { dari: applied.dari, sampai: applied.sampai };
  const cards = tab.cards(report.summary, reportYear(applied));
  const tables = tab.tables.map((spec) => ({ spec, table: normalizeTable(spec, report.tables[spec.key], applied) }));
  const detailSpec = tab.detail;
  const detail = detailSpec ? normalizeTable({ ...detailSpec, columns: detailSpec.columns }, report.tables[detailSpec.key], applied) : null;
  const detailRows = detail ? filterDetailRows(detail.rows, detailSpec.dateKey, detailDate) : [];

  const body = [];
  for (let i = 0; i < tables.length; i += 1) {
    const { spec, table } = tables[i];
    const next = tables[i + 1];
    if (spec.half && next?.spec.half) {
      body.push(
        <Grid container spacing={1.5} key={spec.key} sx={{ mb: 1.5 }}>
          {[tables[i], next].map(({ spec: s, table: t }) => (
            <Grid item xs={12} md={6} key={s.key} sx={{ minWidth: 0 }}>
              <ReportTable title={s.title} table={t} ctx={ctx} onRowClick={s.selectable ? (row) => setDetailDate(String(row[s.dateKey] || '') === detailDate ? '' : String(row[s.dateKey] || '')) : undefined} activeKey={s.selectable ? detailDate : undefined} rowKeyOf={s.selectable ? (row) => String(row[s.dateKey] || '') : undefined} />
            </Grid>
          ))}
        </Grid>
      );
      i += 1;
    } else {
      body.push(
        <Box key={spec.key} sx={{ mb: 1.5 }}>
          <ReportTable title={spec.title} table={table} ctx={ctx} />
        </Box>
      );
    }
  }

  return (
    <Box data-testid={`report-${tab.key}`}>
      <ReportFilterBar tab={tab} form={form} setForm={setForm} onApply={apply} options={options} downloading={downloading} onDownload={download} disabled={loading || !!error} />
      {filterError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {filterError}
        </Alert>
      )}
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && !loading && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage(error, 'Gagal memuat laporan')}
        </Alert>
      )}
      {!error && (
        <>
          <SummaryCards cards={cards} />
          {body}
          {detail && detailDate && detailRows.length > 0 && (
            <Box sx={{ mb: 1.5 }}>
              <ReportTable title={`${detailSpec.title} \u2014 ${detailDate}`} table={{ ...detail, rows: detailRows, total: null }} ctx={ctx} />
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

// Halaman Laporan: 8 tab (geser di HP), ?tab=<kunci>.
export default function FuelReportsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabKey = resolveReportTab(searchParams.get('tab'));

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
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, maxWidth: '100%' }} data-testid="fuel-reports-tabs">
        <Tabs value={tabKey} onChange={onChange} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Jenis laporan">
          {REPORT_TABS.map((t) => (
            <Tab key={t.key} value={t.key} label={t.label} sx={{ textTransform: 'none' }} />
          ))}
        </Tabs>
      </Box>
      <ReportBody key={tabKey} tabKey={tabKey} />
    </Box>
  );
}
