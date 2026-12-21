'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { alpha, keyframes } from '@mui/material/styles';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Collapse,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Activity,
  ArrowRight2,
  CloseCircle,
  CloudConnection,
  Danger,
  Eye,
  Flash,
  Link2,
  Refresh,
  RepeatCircle,
  SearchNormal1,
  Send2,
  TickCircle,
  Timer1
} from 'iconsax-react';

import useFilterStorage from 'hooks/useFilterStorage';
import { openNotification } from 'api/notification';
import { processIntegrationQueue, useIntegrationIssues } from 'api/integration-issues';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import { useStockReconciliation } from 'api/stock-reconciliation';
import OutboxActionDialog from './OutboxActionDialog';
import StockReconciliationPanel from './StockReconciliationPanel';
import ReversalPanel from './ReversalPanel';
import RejectionPanel from './RejectionPanel';
import { useIntegrationReversals } from 'api/integration-reversals';
import { useIntegrationRejections } from 'api/integration-rejections';
import {
  COMPANY_OPTIONS,
  EMPTY_SUMMARY,
  formatDateTime,
  formatMoney,
  formatRelative,
  getErrorMessage,
  healthOf,
  STATUS_FLOW,
  STATUS_PRESENTATION,
  STATUS_TABS
} from './presentation';

const STATUS_ICONS = {
  PENDING: Timer1,
  PROCESSING: Activity,
  FAILED: Refresh,
  BLOCKED_MAPPING: Link2,
  DEAD_LETTER: Danger,
  DELIVERED: TickCircle
};

const INITIAL_FILTERS = { status: 'OPEN', event_type: '', company_code: '', search: '', date_from: '', date_to: '', page: 1, per_page: 25 };

const breadcrumbLinks = [{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Akunting' }, { title: 'Outbox Integrasi' }];

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 currentColor; }
  70% { box-shadow: 0 0 0 10px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
`;

function StatusChip({ status, size = 'small' }) {
  const item = STATUS_PRESENTATION[status] || { label: status, color: 'default' };
  return (
    <Chip
      size={size}
      label={item.label}
      sx={(theme) => {
        const palette = theme.palette[item.color] || theme.palette.grey;
        return {
          fontWeight: 700,
          color: palette.dark || palette.main,
          bgcolor: alpha(palette.main || '#999', 0.12),
          border: '1px solid',
          borderColor: alpha(palette.main || '#999', 0.28),
          '&:before': { content: '""', width: 7, height: 7, borderRadius: '50%', bgcolor: palette.main, ml: 1, mr: -0.25 }
        };
      }}
    />
  );
}

function HealthPanel({ summary, health, live, onLive, refreshing, onRefresh, canProcess, processing, onProcess }) {
  const state = healthOf(summary, health);
  return (
    <Box sx={{ p: 2.25, borderRadius: 3, bgcolor: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', minWidth: { md: 360 } }}>
      <Stack direction="row" alignItems="center" spacing={1.25}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: `${state.tone}.main`, color: (theme) => alpha(theme.palette[state.tone].main, 0.6), animation: `${pulse} 2s infinite` }} />
        <Typography fontWeight={800} color="inherit">{state.label}</Typography>
      </Stack>
      <Typography variant="caption" sx={{ display: 'block', mt: 0.5, opacity: 0.8 }}>{state.text}</Typography>
      <Grid container spacing={1.5} sx={{ mt: 0.75 }}>
        {[
          { label: 'Jatuh tempo', value: health.due_now ?? 0, note: health.oldest_due_at ? `tertua ${formatRelative(health.oldest_due_at)}` : 'tidak ada' },
          { label: 'Terkirim 24 jam', value: health.delivered_24h ?? 0, note: 'event' },
          { label: 'Terakhir terkirim', value: health.last_delivered_at ? formatRelative(health.last_delivered_at) : '-', note: health.last_delivered_at ? formatDateTime(health.last_delivered_at) : '' }
        ].map((metric) => (
          <Grid item xs={4} key={metric.label}>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>{metric.label}</Typography>
            <Typography variant="h5" color="inherit" sx={{ lineHeight: 1.3 }}>{metric.value}</Typography>
            <Typography variant="caption" sx={{ opacity: 0.6, display: 'block', lineHeight: 1.2 }}>{metric.note}</Typography>
          </Grid>
        ))}
      </Grid>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.75 }} flexWrap="wrap" useFlexGap>
        <FormControlLabel
          sx={{ mr: 'auto', '& .MuiFormControlLabel-label': { fontSize: 13 } }}
          control={<Switch size="small" color="success" checked={live} onChange={(event) => onLive(event.target.checked)} />}
          label={live ? 'Live · 15 dtk' : 'Live off'}
        />
        <Tooltip title="Muat ulang">
          <span>
            <IconButton size="small" onClick={onRefresh} disabled={refreshing} sx={{ color: 'inherit', border: '1px solid rgba(255,255,255,.25)' }}>
              <Refresh size={18} />
            </IconButton>
          </span>
        </Tooltip>
        {canProcess && (
          <Button
            size="small"
            variant="contained"
            onClick={onProcess}
            disabled={processing}
            startIcon={<Flash size={16} variant="Bold" />}
            sx={{ bgcolor: 'common.white', color: '#1e3a8a', '&:hover': { bgcolor: 'grey.100' } }}
          >
            {processing ? 'Memproses…' : 'Proses antrean'}
          </Button>
        )}
      </Stack>
    </Box>
  );
}

function StatusPipeline({ summary, active, onSelect }) {
  const total = STATUS_FLOW.reduce((sum, status) => sum + (summary[status.toLowerCase()] || 0), 0);
  return (
    <Box sx={{ mb: 3 }}>
      <Grid container spacing={1.5}>
        {STATUS_FLOW.map((status) => {
          const item = STATUS_PRESENTATION[status];
          const Icon = STATUS_ICONS[status];
          const count = summary[status.toLowerCase()] || 0;
          const selected = active === status;
          return (
            <Grid item xs={6} sm={4} lg={2} key={status}>
              <Card
                variant="outlined"
                onClick={() => onSelect(selected ? 'OPEN' : status)}
                sx={{
                  height: '100%',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  borderColor: selected ? `${item.color}.main` : 'divider',
                  bgcolor: selected ? `${item.color}.lighter` : 'background.paper',
                  transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: (theme) => theme.customShadows?.z1 || 3, borderColor: `${item.color}.main` },
                  '&:after': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, bgcolor: `${item.color}.main`, opacity: count ? 1 : 0.25 }
                }}
              >
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Typography variant="body2" color="text.secondary" fontWeight={600}>{item.label}</Typography>
                    <Box sx={{ width: 32, height: 32, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${item.color}.lighter`, color: `${item.color}.main` }}>
                      <Icon size={18} variant="Bulk" />
                    </Box>
                  </Stack>
                  <Typography variant="h3" sx={{ mt: 0.5, color: count && status !== 'DELIVERED' ? `${item.color}.dark` : 'text.primary' }}>{count.toLocaleString('id-ID')}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{item.hint}</Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
      {total > 0 && (
        <Stack direction="row" sx={{ mt: 1.5, height: 8, borderRadius: 4, overflow: 'hidden', bgcolor: 'action.hover' }}>
          {STATUS_FLOW.map((status) => {
            const count = summary[status.toLowerCase()] || 0;
            if (!count) return null;
            const item = STATUS_PRESENTATION[status];
            return (
              <Tooltip key={status} title={`${item.label}: ${count} (${Math.round((count / total) * 100)}%)`}>
                <Box sx={{ width: `${(count / total) * 100}%`, minWidth: 6, bgcolor: `${item.color}.main`, transition: 'width 300ms ease' }} />
              </Tooltip>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}

function AttemptMeter({ attempts }) {
  const max = attempts?.max || 0;
  const count = attempts?.count || 0;
  const ratio = max ? Math.min(100, (count / max) * 100) : 0;
  return (
    <Box sx={{ minWidth: 72 }}>
      <Typography variant="body2" fontWeight={600}>{count}<Typography component="span" variant="caption" color="text.secondary"> / {max}</Typography></Typography>
      <LinearProgress variant="determinate" value={ratio} color={ratio >= 75 ? 'error' : ratio >= 40 ? 'warning' : 'primary'} sx={{ mt: 0.5, height: 4, borderRadius: 2 }} />
    </Box>
  );
}

function StatusNote({ row }) {
  if (row.status === 'DELIVERED') return <>Diterima {formatRelative(row.delivered_at || row.updated_at)}</>;
  if (row.retry?.next_attempt_at && ['PENDING', 'FAILED'].includes(row.status)) return <>Kirim {formatRelative(row.retry.next_attempt_at)}</>;
  if (row.last_http_status) return <>HTTP {row.last_http_status}</>;
  return null;
}

function RowActions({ row, canAct, onAction, size = 'small' }) {
  return (
    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
      {canAct && row.retry?.dispatch_allowed && (
        <Tooltip title="Kirim sekarang">
          <IconButton size={size} color="primary" onClick={(event) => { event.stopPropagation(); onAction('dispatch', [row]); }}><Send2 size={18} variant="Bulk" /></IconButton>
        </Tooltip>
      )}
      {canAct && row.retry?.requeue_allowed && (
        <Tooltip title="Kirim ulang">
          <IconButton size={size} color="warning" onClick={(event) => { event.stopPropagation(); onAction('requeue', [row]); }}><RepeatCircle size={18} variant="Bulk" /></IconButton>
        </Tooltip>
      )}
      <Tooltip title="Lihat detail">
        <IconButton size={size} component={Link} href={`/integration-issues/${row.id}`} onClick={(event) => event.stopPropagation()}><Eye size={18} /></IconButton>
      </Tooltip>
    </Stack>
  );
}

function OutboxMobileCard({ row, selected, selectable, onToggle, canAct, onAction }) {
  return (
    <Card variant="outlined" sx={{ borderColor: selected ? 'primary.main' : 'divider' }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
            <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ minWidth: 0 }}>
              {selectable && <Checkbox size="small" checked={selected} onChange={() => onToggle(row)} sx={{ p: 0.25, mt: -0.25 }} />}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">#{row.id} · {row.event?.label}</Typography>
                <Typography variant="h6" sx={{ mt: 0.25, overflowWrap: 'anywhere' }}>{row.document?.number || row.document?.request_code || row.document?.id || '-'}</Typography>
              </Box>
            </Stack>
            <StatusChip status={row.status} />
          </Stack>
          <Box>
            <Typography variant="body2" fontWeight={700}>{row.title}</Typography>
            <Typography variant="caption" color="text.secondary">{row.error_message || row.summary}</Typography>
          </Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="subtitle2">{formatMoney(row.amount, row.currency)}</Typography>
              <Typography variant="caption" color="text.secondary">{row.organization?.company_code || '-'} · {formatRelative(row.updated_at)}</Typography>
            </Box>
            <RowActions row={row} canAct={canAct} onAction={onAction} />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

function OutboxScreen() {
  const theme = useTheme();
  const router = useRouter();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const [filters, setFilters, resetFilters] = useFilterStorage('mkg_filter_integration_outbox', INITIAL_FILTERS);
  const [draft, setDraft] = useState(filters);
  const [live, setLive] = useState(true);
  const [selected, setSelected] = useState([]);
  const [dialog, setDialog] = useState({ open: false, mode: 'dispatch', rows: [] });
  const [processing, setProcessing] = useState(false);
  const { issues, summary: rawSummary, health, eventTypes, pagination, permissions, issuesLoading, issuesRefreshing, issuesError, refreshIssues } =
    useIntegrationIssues(filters, { live: live && !dialog.open });
  const summary = rawSummary || EMPTY_SUMMARY;
  const canAct = permissions.can_requeue;

  useEffect(() => setDraft(filters), [filters]);
  useEffect(() => setSelected([]), [filters]);

  const actionable = (row) => row.retry?.dispatch_allowed || row.retry?.requeue_allowed;
  const selectableRows = useMemo(() => (canAct ? issues.filter(actionable) : []), [issues, canAct]);
  const selectedRows = issues.filter((row) => selected.includes(row.id));
  const dispatchRows = selectedRows.filter((row) => row.retry?.dispatch_allowed);
  const requeueRows = selectedRows.filter((row) => row.retry?.requeue_allowed);

  const update = (patch) => setFilters((current) => ({ ...current, ...patch, page: 1 }));
  const applyDraft = () => update({ search: draft.search, event_type: draft.event_type, company_code: draft.company_code, date_from: draft.date_from, date_to: draft.date_to });
  const toggle = (row) => setSelected((current) => (current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id]));
  const toggleAll = () => setSelected((current) => (current.length === selectableRows.length ? [] : selectableRows.map((row) => row.id)));
  const openAction = (mode, rows) => setDialog({ open: true, mode, rows });
  const hasFilters = Boolean(filters.search || filters.event_type || filters.company_code || filters.date_from || filters.date_to);

  const processQueue = async () => {
    setProcessing(true);
    try {
      const response = await processIntegrationQueue();
      const tally = Object.entries(response?.rows?.by_status || {}).map(([status, total]) => `${STATUS_PRESENTATION[status]?.label || status} ${total}`).join(', ');
      openNotification({ open: true, title: 'Antrean diproses', message: `${response?.diagnostic?.message || 'Selesai'}${tally ? ` — ${tally}` : ''}`, alert: { color: 'success' } });
    } catch (error) {
      openNotification({ open: true, title: 'Gagal', message: getErrorMessage(error, 'Antrean gagal diproses'), alert: { color: 'error' } });
    } finally {
      setProcessing(false);
      refreshIssues();
    }
  };

  const activeTab = STATUS_TABS.some((tab) => tab.value === filters.status) ? filters.status : false;

  return (
    <Fragment>
      <Box
        sx={{
          mt: 1,
          mb: 3,
          px: { xs: 2.5, md: 4 },
          py: { xs: 3, md: 3.5 },
          borderRadius: 3,
          color: 'common.white',
          background: 'linear-gradient(125deg, #0b1437 0%, #1e3a8a 55%, #0f766e 135%)',
          position: 'relative',
          overflow: 'hidden',
          '&:before': { content: '""', position: 'absolute', width: 320, height: 320, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.05)', top: -180, right: 120 },
          '&:after': { content: '""', position: 'absolute', width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(45,212,191,.10)', bottom: -90, left: -40 }
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ maxWidth: 640 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ opacity: 0.8 }}>
              <CloudConnection size={18} />
              <Typography variant="overline" sx={{ letterSpacing: 1.4 }}>OPS → Accounting</Typography>
            </Stack>
            <Typography variant="h2" color="inherit" sx={{ mt: 0.5 }}>Pantau setiap data yang dikirim ke pembukuan</Typography>
            <Typography sx={{ mt: 1, opacity: 0.8 }}>
              Lihat antrean, kegagalan, dan data terkirim dalam satu tempat. Kirim sekarang atau kirim ulang langsung dari daftar, dan setiap aksi tercatat di riwayat audit.
            </Typography>
          </Box>
          <HealthPanel
            summary={summary}
            health={health}
            live={live}
            onLive={setLive}
            refreshing={issuesRefreshing}
            onRefresh={() => refreshIssues()}
            canProcess={canAct}
            processing={processing}
            onProcess={processQueue}
          />
        </Stack>
      </Box>

      <StatusPipeline summary={summary} active={filters.status} onSelect={(status) => update({ status })} />

      <MainCard content={false}>
        <Box sx={{ px: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={(_, status) => update({ status })} variant="scrollable" scrollButtons="auto">
            {STATUS_TABS.map((tab) => (
              <Tab
                key={tab.value}
                value={tab.value}
                label={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <span>{tab.label}</span>
                    <Chip size="small" label={(summary[tab.countKey] || 0).toLocaleString('id-ID')} color={tab.value === 'ATTENTION' && summary.attention ? 'error' : 'default'} sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />
                  </Stack>
                }
              />
            ))}
          </Tabs>
        </Box>

        <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Grid container spacing={1.5} alignItems="center">
            <Grid item xs={12} lg={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="Cari no. dokumen, kode PD, ID outbox, event ID…"
                value={draft.search}
                onChange={(event) => setDraft((current) => ({ ...current, search: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') applyDraft(); }}
                InputProps={{ startAdornment: <SearchNormal1 size={18} style={{ marginRight: 8, opacity: 0.6 }} /> }}
              />
            </Grid>
            <Grid item xs={6} sm={4} lg={2}>
              <TextField fullWidth select size="small" label="Transaksi" value={draft.event_type} onChange={(event) => setDraft((current) => ({ ...current, event_type: event.target.value }))}>
                <MenuItem value="">Semua transaksi</MenuItem>
                {eventTypes.map((event) => <MenuItem key={event.value} value={event.value}>{event.label} ({event.total})</MenuItem>)}
                {draft.event_type && !eventTypes.some((event) => event.value === draft.event_type) && <MenuItem value={draft.event_type}>{draft.event_type}</MenuItem>}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={4} lg={1.5}>
              <TextField fullWidth select size="small" label="Company" value={draft.company_code} onChange={(event) => setDraft((current) => ({ ...current, company_code: event.target.value }))}>
                <MenuItem value="">Semua</MenuItem>
                {COMPANY_OPTIONS.map((company) => <MenuItem key={company.value} value={company.value}>{company.label}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={2} lg={1.5}>
              <TextField fullWidth size="small" type="date" label="Dari" InputLabelProps={{ shrink: true }} value={draft.date_from} onChange={(event) => setDraft((current) => ({ ...current, date_from: event.target.value }))} />
            </Grid>
            <Grid item xs={6} sm={2} lg={1.5}>
              <TextField fullWidth size="small" type="date" label="Sampai" InputLabelProps={{ shrink: true }} value={draft.date_to} onChange={(event) => setDraft((current) => ({ ...current, date_to: event.target.value }))} />
            </Grid>
            <Grid item xs={12} lg={1.5}>
              <Stack direction="row" spacing={1}>
                <Button fullWidth variant="contained" onClick={applyDraft}>Terapkan</Button>
                {hasFilters && (
                  <Tooltip title="Hapus filter">
                    <IconButton color="secondary" onClick={() => { resetFilters(); setDraft(INITIAL_FILTERS); }}><CloseCircle size={20} /></IconButton>
                  </Tooltip>
                )}
              </Stack>
            </Grid>
          </Grid>
        </Box>

        <Collapse in={canAct && selected.length > 0} unmountOnExit>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            alignItems={{ sm: 'center' }}
            sx={{ px: 2.5, py: 1.5, bgcolor: 'primary.lighter', borderBottom: '1px solid', borderColor: 'divider' }}
          >
            <Typography variant="subtitle2" sx={{ mr: 'auto' }}>{selected.length} data dipilih</Typography>
            {dispatchRows.length > 0 && <Button size="small" variant="contained" startIcon={<Send2 size={16} />} onClick={() => openAction('dispatch', dispatchRows)}>Kirim sekarang ({dispatchRows.length})</Button>}
            {requeueRows.length > 0 && <Button size="small" variant="contained" color="warning" startIcon={<RepeatCircle size={16} />} onClick={() => openAction('requeue', requeueRows)}>Kirim ulang ({requeueRows.length})</Button>}
            <Button size="small" color="secondary" onClick={() => setSelected([])}>Batal pilih</Button>
          </Stack>
        </Collapse>

        {issuesRefreshing && !issuesLoading && <LinearProgress sx={{ height: 2 }} />}
        {issuesError && <Alert severity="error" sx={{ m: 2 }}>{getErrorMessage(issuesError)}</Alert>}

        {issuesLoading ? (
          <Stack spacing={1.25} sx={{ p: 2.5 }}>{[1, 2, 3, 4].map((row) => <Skeleton key={row} variant="rounded" height={mobile ? 170 : 56} />)}</Stack>
        ) : issues.length === 0 ? (
          <Box sx={{ px: 3, py: 8, textAlign: 'center' }}>
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', bgcolor: 'success.lighter', color: 'success.main', display: 'grid', placeItems: 'center', mx: 'auto', mb: 2 }}>
              <TickCircle size={34} variant="Bulk" />
            </Box>
            <Typography variant="h4">{filters.status === 'DELIVERED' || filters.status === 'ALL' ? 'Belum ada data' : 'Tidak ada data tertunda'}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {hasFilters ? 'Tidak ada data yang cocok dengan filter ini.' : 'Seluruh data pada tampilan ini sudah terkirim ke Accounting.'}
            </Typography>
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 2 }}>
              <Button onClick={() => update({ status: 'DELIVERED' })} endIcon={<ArrowRight2 size={16} />}>Lihat yang terkirim</Button>
            </Stack>
          </Box>
        ) : mobile ? (
          <Stack spacing={1.25} sx={{ p: 2 }}>
            {issues.map((row) => (
              <OutboxMobileCard
                key={row.id}
                row={row}
                selected={selected.includes(row.id)}
                selectable={canAct && actionable(row)}
                onToggle={toggle}
                canAct={canAct}
                onAction={openAction}
              />
            ))}
          </Stack>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1100 }} size="small">
              <TableHead>
                <TableRow sx={{ '& th': { bgcolor: 'action.hover', fontWeight: 700, whiteSpace: 'nowrap', py: 1.25 } }}>
                  <TableCell padding="checkbox">
                    {canAct && (
                      <Checkbox
                        size="small"
                        disabled={!selectableRows.length}
                        indeterminate={selected.length > 0 && selected.length < selectableRows.length}
                        checked={selectableRows.length > 0 && selected.length === selectableRows.length}
                        onChange={toggleAll}
                      />
                    )}
                  </TableCell>
                  <TableCell>Dokumen</TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell align="right">Nilai</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Keterangan</TableCell>
                  <TableCell>Percobaan</TableCell>
                  <TableCell>Diperbarui</TableCell>
                  <TableCell align="right">Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {issues.map((row) => {
                  const isSelected = selected.includes(row.id);
                  const tone = STATUS_PRESENTATION[row.status]?.color || 'secondary';
                  return (
                    <TableRow
                      key={row.id}
                      hover
                      selected={isSelected}
                      onClick={() => router.push(`/integration-issues/${row.id}`)}
                      sx={{ cursor: 'pointer', '& td': { py: 1.25 }, '& td:first-of-type': { boxShadow: (t) => `inset 3px 0 0 ${t.palette[tone]?.main || 'transparent'}` } }}
                    >
                      <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                        {canAct && actionable(row) && <Checkbox size="small" checked={isSelected} onChange={() => toggle(row)} />}
                      </TableCell>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Typography variant="body2" fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{row.document?.number || row.document?.request_code || row.document?.id || '-'}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          #{row.id} · {row.event?.label}
                          {row.document?.request_code && row.document?.number ? ` · ${row.document.request_code}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{row.organization?.company_code || '-'}</Typography>
                        <Typography variant="caption" color="text.secondary">{row.organization?.branch_name || row.organization?.business_name || `Bisnis ${row.organization?.business_id || '-'}`}</Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        <Typography variant="body2" fontWeight={600}>{formatMoney(row.amount, row.currency)}</Typography>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <StatusChip status={row.status} />
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}><StatusNote row={row} /></Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 340 }}>
                        <Typography variant="body2" fontWeight={700}>{row.title}</Typography>
                        <Tooltip title={row.error_message || ''} placement="bottom-start" disableHoverListener={!row.error_message}>
                          <Typography variant="caption" color={row.status === 'DEAD_LETTER' ? 'error.main' : 'text.secondary'} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {row.error_message || row.summary}
                          </Typography>
                        </Tooltip>
                        {row.missing_mapping_count > 0 && <Chip size="small" variant="outlined" color="warning" icon={<Link2 size={14} />} label={`${row.missing_mapping_count} mapping`} sx={{ mt: 0.5, height: 22 }} />}
                      </TableCell>
                      <TableCell><AttemptMeter attempts={row.attempts} /></TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title={formatDateTime(row.updated_at)}><Typography variant="body2">{formatRelative(row.updated_at)}</Typography></Tooltip>
                        <Typography variant="caption" color="text.secondary">dibuat {formatRelative(row.created_at)}</Typography>
                      </TableCell>
                      <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                        <RowActions row={row} canAct={canAct} onAction={openAction} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        )}

        {!issuesLoading && pagination.total > 0 && (
          <TablePagination
            component="div"
            count={pagination.total}
            page={Math.max(0, pagination.page - 1)}
            rowsPerPage={pagination.per_page}
            rowsPerPageOptions={[10, 25, 50, 100]}
            labelRowsPerPage="Baris"
            onPageChange={(_, page) => setFilters((current) => ({ ...current, page: page + 1 }))}
            onRowsPerPageChange={(event) => update({ per_page: Number(event.target.value) })}
          />
        )}
      </MainCard>

      {!canAct && permissions.can_read && (
        <Alert severity="info" sx={{ mt: 2 }}>Anda dapat melihat data outbox, tetapi tidak memiliki akses untuk mengirim ulang. Minta akses <b>update/validate</b> pada menu ini.</Alert>
      )}

      <OutboxActionDialog
        open={dialog.open}
        mode={dialog.mode}
        rows={dialog.rows}
        onClose={() => { setDialog((current) => ({ ...current, open: false })); setSelected([]); }}
        onDone={() => refreshIssues()}
      />
    </Fragment>
  );
}

const PAGE_TABS = {
  outbox: { label: 'Outbox Integrasi Akunting', crumb: 'Outbox Integrasi' },
  reversal: { label: 'Reverse Jurnal', crumb: 'Reverse Jurnal' },
  rejection: { label: 'Jurnal Ditolak', crumb: 'Jurnal Ditolak' },
  stock: { label: 'Rekonsiliasi Stok', crumb: 'Rekonsiliasi Stok' }
};
const LINKABLE_TABS = ['stock', 'reversal', 'rejection'];

// Page-level tabs; the active tab is kept in ?tab= so it can be linked directly.
export default function IntegrationIssuesScreen() {
  const [tab, setTab] = useState('outbox');
  const { report } = useStockReconciliation();
  const alerts = report?.totals_by_severity?.alert || 0;
  const newAlerts = report?.new_alerts || 0;
  const { counts: reversalCounts } = useIntegrationReversals({ status: 'OPEN', perPage: 1 });
  const openReversals = reversalCounts?.OPEN || 0;
  const { counts: rejectionCounts } = useIntegrationRejections({ status: 'OPEN', perPage: 1 });
  const openRejections = rejectionCounts?.OPEN || 0;

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (LINKABLE_TABS.includes(requested)) setTab(requested);
  }, []);

  const select = (value) => {
    setTab(value);
    const url = new URL(window.location.href);
    if (LINKABLE_TABS.includes(value)) url.searchParams.set('tab', value);
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url.toString());
  };

  return (
    <Fragment>
      <Breadcrumbs custom heading={PAGE_TABS[tab].label} links={[...breadcrumbLinks.slice(0, -1), { title: PAGE_TABS[tab].crumb }]} />
      <Box sx={{ mb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, value) => select(value)} variant="scrollable" scrollButtons="auto">
          <Tab value="outbox" label={PAGE_TABS.outbox.label} />
          <Tab
            value="reversal"
            label={
              <Stack direction="row" spacing={1} alignItems="center">
                <span>{PAGE_TABS.reversal.label}</span>
                {openReversals > 0 && (
                  <Tooltip title="Jurnal di-reverse di mkgkeu yang belum ditangani di mkgapp">
                    <Chip size="small" color="warning" label={openReversals.toLocaleString('id-ID')} sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />
                  </Tooltip>
                )}
              </Stack>
            }
          />
          <Tab
            value="rejection"
            label={
              <Stack direction="row" spacing={1} alignItems="center">
                <span>{PAGE_TABS.rejection.label}</span>
                {openRejections > 0 && (
                  <Tooltip title="Jurnal integrasi (Disetujui, belum di-post) yang ditolak akuntan di mkgkeu dan belum ditangani di mkgapp">
                    <Chip size="small" color="error" label={openRejections.toLocaleString('id-ID')} sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />
                  </Tooltip>
                )}
              </Stack>
            }
          />
          <Tab
            value="stock"
            label={
              <Stack direction="row" spacing={1} alignItems="center">
                <span>{PAGE_TABS.stock.label}</span>
                {alerts > 0 && (
                  <Tooltip title={newAlerts ? `${newAlerts} alert baru dalam 24 jam` : 'Alert rekonsiliasi stok'}>
                    <Chip size="small" color="error" label={alerts.toLocaleString('id-ID')} sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />
                  </Tooltip>
                )}
              </Stack>
            }
          />
        </Tabs>
      </Box>
      {tab === 'stock' ? (
        <StockReconciliationPanel />
      ) : tab === 'reversal' ? (
        <ReversalPanel />
      ) : tab === 'rejection' ? (
        <RejectionPanel />
      ) : (
        <OutboxScreen />
      )}
    </Fragment>
  );
}
