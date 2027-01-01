'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import moment from 'moment';
import 'moment/locale/id';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  MenuList,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { Add, ArrowDown2, ArrowUp2, Calendar, DocumentDownload, Filter, Refresh, DocumentText, Chart21 } from 'iconsax-react';

import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import { openNotification } from 'api/notification';
import {
  useBreakdownList,
  useBreakdownStatistics,
  downloadBreakdownPdf,
  getBreakdownMasters
} from 'api/daily-breakdown-form';
import { downloadSummaryBreakdownPdf } from 'api/summary-breakdown';
import useFilterStorage from 'hooks/useFilterStorage';
import useDebouncedValue from 'hooks/useDebouncedValue';
import EquipmentAutocomplete from './equipment-autocomplete';
import WorkOrderRows, { activeWorkOrders } from './work-order-rows';
import {
  ALL_BREAKDOWN_STATUSES,
  BREAKDOWN_STATUS,
  buildCompactParams,
  calculateDuration,
  defaultFilters,
  formatBreakdownAt,
  formatBreakdownIssues,
  formatDateIssue,
  getStatusInfo,
  hasActiveFilters
} from './utils';

moment.locale('id');

const saveDownload = ({ blob, filename }) => {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
};

const SUMMARY_CARDS = [
  { key: 'total', label: 'Total', color: '#6366f1', bg: '#eef2ff', field: 'total', statusCode: 'all' },
  { key: 0, label: 'Tunggu Teknisi', color: '#92400e', bg: '#fef3c7', field: 'waiting_teknisi', statusCode: 0 },
  { key: 1, label: 'Tunggu Part', color: '#831843', bg: '#fef9c3', field: 'waiting_part', statusCode: 1 },
  { key: 8, label: 'Sedang Dikerjakan', color: '#1e40af', bg: '#dbeafe', field: 'in_progress', statusCode: 8 },
  { key: 9, label: 'Selesai', color: '#064e3b', bg: '#d1fae5', field: 'completed', statusCode: 9 }
];

const COLUMN_COUNT = 10;

export default function BreakdownList() {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));

  const [filters, setFilters, resetFilters] = useFilterStorage('mkg_filter_daily_breakdown', defaultFilters, { preservePagination: true });
  const [filterOpen, setFilterOpen] = useState(false);
  const [expanded, setExpanded] = useState(() => new Set());
  const [reportAnchor, setReportAnchor] = useState(null);
  const [downloadingReport, setDownloadingReport] = useState('');
  const [masters, setMasters] = useState({ cabangs: [], equipments: [], lokasis: [], penyewas: [], shifts: [], pengawases: [] });

  const compactParams = useMemo(() => buildCompactParams(filters), [filters]);
  const debouncedCompactParams = useDebouncedValue(compactParams, 300);

  // Statistics parameter excludes status and pagination so counter remains informative
  const statParams = useMemo(() => {
    const { status, page, perPage, ...rest } = debouncedCompactParams;
    return rest;
  }, [debouncedCompactParams]);

  const { data, total, dataLoading, dataError, mutate } = useBreakdownList(debouncedCompactParams, true);
  const { data: statistics, dataLoading: statLoading } = useBreakdownStatistics(statParams, true);

  useEffect(() => {
    let mounted = true;
    getBreakdownMasters()
      .then((result) => {
        if (mounted) {
          setMasters(result);
          if (result._failed.length > 0) {
            openNotification({
              open: true,
              message: `Beberapa data master gagal dimuat: ${result._failed.join(', ')}`,
              alert: { color: 'warning', variant: 'filled' },
              variant: 'alert'
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));

  const filtered = hasActiveFilters(filters);

  const handleApplyFilter = (nextFilters) => {
    setFilters({ ...nextFilters, page: 1 });
    setFilterOpen(false);
  };

  const handleResetFilter = () => {
    resetFilters();
    setFilterOpen(false);
  };

  const handleSelectQuickFilter = (status) => {
    setFilters((prev) => ({
      ...prev,
      status,
      page: 1
    }));
  };

  const handleOutstandingReport = async () => {
    setReportAnchor(null);
    if (downloadingReport) return;
    setDownloadingReport('outstanding');
    try {
      const apiFilters = buildCompactParams(filters);
      const today = moment().format('YYYY-MM-DD');
      const params = {
        ...apiFilters,
        startdate: apiFilters.startdate || today,
        enddate: apiFilters.enddate || today
      };
      const { blob, filename } = await downloadBreakdownPdf(params);
      saveDownload({ blob, filename });
      openNotification({ open: true, message: 'Laporan outstanding berhasil diunduh', alert: { color: 'success', variant: 'filled' }, variant: 'alert' });
    } catch (error) {
      openNotification({ open: true, message: error?.message || 'Gagal mengunduh laporan', alert: { color: 'error', variant: 'filled' }, variant: 'alert' });
    } finally {
      setDownloadingReport('');
    }
  };

  const handleDowntimeReport = async () => {
    setReportAnchor(null);
    if (downloadingReport) return;
    setDownloadingReport('downtime');
    try {
      const apiFilters = buildCompactParams(filters);
      const startdate = apiFilters.startdate || moment().startOf('month').format('YYYY-MM-DD');
      const enddate = apiFilters.enddate || moment().format('YYYY-MM-DD');
      const params = {
        startdate,
        enddate,
        equipment_ids: apiFilters.equipment_id || undefined,
        lokasi_ids: apiFilters.lokasi_id || undefined
      };
      const { blob, filename } = await downloadSummaryBreakdownPdf(params);
      saveDownload({ blob, filename });
      openNotification({ open: true, message: 'Laporan downtime berhasil diunduh', alert: { color: 'success', variant: 'filled' }, variant: 'alert' });
    } catch (error) {
      openNotification({ open: true, message: error?.message || 'Gagal mengunduh laporan', alert: { color: 'error', variant: 'filled' }, variant: 'alert' });
    } finally {
      setDownloadingReport('');
    }
  };

  const rows = useMemo(() => data || [], [data]);

  const toggleWorkOrders = (id) => setExpanded((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const equipmentOption = (id) => masters.equipments.find((item) => String(item.id) === String(id)) || null;
  const cabangOption = (row) => {
    if (!row?.cabang) return null;
    return masters.cabangs.find((item) => String(item.id) === String(row.cabang.id)) || row.cabang;
  };
  const lokasiOption = (id) => masters.lokasis.find((item) => String(item.id) === String(id)) || null;

  return (
    <>
      <Breadcrumbs custom heading="Daily Breakdown" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Maintenances' }, { title: 'Daily Breakdown', to: '/daily-breakdown' }]} />

      <SummaryCards
        statistics={statistics}
        loading={statLoading}
        activeStatus={filters.status}
        onSelectStatus={handleSelectQuickFilter}
      />

      <MainCard
        sx={{ mt: 2 }}
        title={
          <Button component={Link} href="/daily-breakdown/create" variant="contained" startIcon={<Add size={18} />}>
            Buat Breakdown
          </Button>
        }
        secondary={
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title="Filter">
              <IconButton color={filtered ? 'primary' : 'default'} onClick={() => setFilterOpen(true)} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                <Filter size={20} variant={filtered ? 'Bold' : 'Outline'} />
                {filtered && <Box component="span" sx={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main' }} />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Refresh">
              <IconButton onClick={() => mutate()} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                <Refresh size={20} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download Report">
              <IconButton onClick={(event) => setReportAnchor(event.currentTarget)} disabled={!!downloadingReport} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                {downloadingReport ? <CircularProgress size={18} /> : <DocumentDownload size={20} />}
              </IconButton>
            </Tooltip>
          </Stack>
        }
        content={false}
      >
        {dataError && (
          <Alert severity="error" sx={{ m: 2.5, mb: 0 }}>
            {dataError?.message || 'Gagal memuat data breakdown'}
          </Alert>
        )}

        {dataLoading && (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <CircularProgress />
          </Box>
        )}

        {!dataLoading && rows.length === 0 && (
          <Alert severity="info" sx={{ m: 2.5 }}>
            Tidak ada data breakdown
          </Alert>
        )}

        {!dataLoading && mobile && rows.length > 0 && (
          <Stack spacing={1.5} sx={{ p: 2 }}>
            {rows.map((row) => {
              const statusInfo = getStatusInfo(row.status);
              const eq = equipmentOption(row.equipment_id);
              const lk = lokasiOption(row.lokasi_id);
              const issueText = formatBreakdownIssues(row.items);
              const durationText = calculateDuration(row.breakdown_at, row.ready_at).text;
              const locationName = lk?.nama || row.lokasi?.nama || '-';
              const open = expanded.has(row.id);

              return (
                <Card key={row.id} variant="outlined">
                  <CardContent component={Link} href={`/daily-breakdown/${row.id}`} sx={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                          {row.equipment?.kode || eq?.kode || 'N/A'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.cabang?.area || '-'} {row.cabang?.nama || '-'}
                        </Typography>
                      </Box>
                      <Chip label={statusInfo.label} size="small" sx={{ bgcolor: statusInfo.bg, color: statusInfo.text, fontWeight: 600 }} />
                    </Stack>
                    <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Calendar size={14} />
                        <Typography variant="body2">{formatDateIssue(row.date_issue)}</Typography>
                      </Stack>
                      <Typography variant="body2">{formatBreakdownAt(row.breakdown_at)}</Typography>
                    </Stack>
                    <Box sx={{ mt: 1, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 600, mb: 0.25 }}>
                        Issue Breakdown:
                      </Typography>
                      {issueText !== '-' ? (
                        <Tooltip title={issueText} arrow placement="top">
                          <Typography
                            variant="body2"
                            sx={{
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              wordBreak: 'break-word'
                            }}
                          >
                            {issueText}
                          </Typography>
                        </Tooltip>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          -
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Lokasi: <Box component="span" sx={{ color: 'text.primary', fontWeight: 500 }}>{locationName}</Box>
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Durasi: <Box component="span" sx={{ color: 'text.primary', fontWeight: 500 }}>{durationText}</Box>
                      </Typography>
                    </Stack>
                  </CardContent>
                  <Divider />
                  <Button fullWidth size="small" endIcon={open ? <ArrowUp2 size={16} /> : <ArrowDown2 size={16} />} onClick={() => toggleWorkOrders(row.id)} aria-expanded={open}>
                    Work order ({activeWorkOrders(row.items).length})
                  </Button>
                  <Collapse in={open} timeout="auto" unmountOnExit>
                    <Box sx={{ p: 1.5, pt: 1 }}><WorkOrderRows breakdownId={row.id} items={row.items} /></Box>
                  </Collapse>
                </Card>
              );
            })}
          </Stack>
        )}

        {!dataLoading && !mobile && rows.length > 0 && (
          <TableContainer sx={{ containerType: 'inline-size' }}>
            <Table size="small" data-testid="breakdown-table">
              <TableHead>
                <TableRow sx={{ bgcolor: theme.palette.grey[100] }}>
                  <TableCell sx={{ width: 48 }} />
                  <TableCell>No</TableCell>
                  <TableCell>Equipment</TableCell>
                  <TableCell>Cabang</TableCell>
                  <TableCell>Tanggal</TableCell>
                  <TableCell>BD At</TableCell>
                  <TableCell>Issue Breakdown</TableCell>
                  <TableCell>Lokasi</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="center">Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, index) => {
                  const statusInfo = getStatusInfo(row.status);
                  const eq = equipmentOption(row.equipment_id);
                  const cb = cabangOption(row);
                  const lk = lokasiOption(row.lokasi_id);
                  const no = (filters.page - 1) * filters.perPage + index + 1;
                  const issueText = formatBreakdownIssues(row.items);
                  const durationText = calculateDuration(row.breakdown_at, row.ready_at).text;
                  const locationName = lk?.nama || row.lokasi?.nama || '-';
                  const open = expanded.has(row.id);

                  return (
                    <Fragment key={row.id}>
                      <TableRow hover>
                        <TableCell sx={{ pr: 0 }}>
                          <IconButton size="small" onClick={() => toggleWorkOrders(row.id)} aria-expanded={open} aria-label={`${open ? 'Tutup' : 'Lihat'} work order ${row.equipment?.kode || eq?.kode || row.id}`}>
                            {open ? <ArrowUp2 size={16} /> : <ArrowDown2 size={16} />}
                          </IconButton>
                        </TableCell>
                        <TableCell>{no}</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {row.equipment?.kode || eq?.kode || '-'}
                          </Typography>
                          <Typography variant="body2" color={"text.secondary"} sx={{ fontSize: 10, lineHeight: 1.2 }}>
                            {row.equipment?.model || eq?.manufaktur || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="overline" color="text.primary">
                            {cb?.nama || row.cabang?.nama || '-'}
                          </Typography>
                          <Typography variant="body2" color={"text.secondary"} sx={{ fontSize: 10, lineHeight: 1.2 }}>
                            {cb?.area || row.cabang?.area || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>{formatDateIssue(row.date_issue)}</TableCell>
                        <TableCell>{formatBreakdownAt(row.breakdown_at)}</TableCell>
                        <TableCell sx={{ minWidth: 200, maxWidth: 360 }}>
                          {issueText !== '-' ? (
                            <Tooltip title={issueText} arrow placement="top">
                              <Typography
                                variant="body2"
                                sx={{
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  wordBreak: 'break-word',
                                  cursor: 'pointer'
                                }}
                              >
                                {issueText}
                              </Typography>
                            </Tooltip>
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              -
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {locationName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                            {durationText}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={statusInfo.label} size="small" sx={{ bgcolor: statusInfo.bg, color: statusInfo.text, fontWeight: 600 }} />
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            <Button size="small" variant="outlined" component={Link} href={`/daily-breakdown/${row.id}`}>
                              Detail
                            </Button>
                            <Button size="small" variant="contained" color="warning" component={Link} href={`/daily-breakdown/${row.id}/edit`}>
                              Edit
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell colSpan={COLUMN_COUNT} style={{ padding: 0 }} sx={{ borderBottom: open ? undefined : 'unset' }}>
                          {/* Selebar area yang terlihat, agar kolom Status & Aksi work order tidak ikut tergeser. */}
                          <Box sx={{ position: 'sticky', left: 0, width: '100cqw' }}>
                            <Collapse in={open} timeout="auto" unmountOnExit>
                              <Box sx={{ py: 2, pr: 2, pl: 6 }}><WorkOrderRows breakdownId={row.id} items={row.items} /></Box>
                            </Collapse>
                          </Box>
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <TablePagination
          component="div"
          count={total || 0}
          page={filters.page - 1}
          onPageChange={(_e, page) => setFilter('page', page + 1)}
          rowsPerPage={filters.perPage}
          onRowsPerPageChange={(e) => setFilters((current) => ({ ...current, perPage: Number(e.target.value), page: 1 }))}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} dari ${count}`}
        />
      </MainCard>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={handleApplyFilter}
        onReset={handleResetFilter}
        masters={masters}
      />

      <ReportMenu
        anchorEl={reportAnchor}
        onClose={() => setReportAnchor(null)}
        onOutstanding={handleOutstandingReport}
        onDowntime={handleDowntimeReport}
        downloading={downloadingReport}
      />
    </>
  );
}

function SummaryCards({ statistics, loading, activeStatus, onSelectStatus }) {
  const values = {
    total: statistics?.total || 0,
    waiting_teknisi: statistics?.by_status?.waiting_teknisi || 0,
    waiting_part: statistics?.by_status?.waiting_part || 0,
    in_progress: statistics?.by_status?.in_progress || 0,
    completed: statistics?.by_status?.completed || 0
  };

  const isAll = !Array.isArray(activeStatus) ||
    activeStatus.length === 0 ||
    (activeStatus.length >= ALL_BREAKDOWN_STATUSES.length &&
      ALL_BREAKDOWN_STATUSES.every((c) => activeStatus.includes(c)));

  const handleCardClick = (card) => {
    if (!onSelectStatus) return;
    if (card.statusCode === 'all') {
      onSelectStatus([...ALL_BREAKDOWN_STATUSES]);
      return;
    }
    // If this card is already specifically active, toggle back to 'all'
    if (!isAll && activeStatus?.length === 1 && activeStatus[0] === card.statusCode) {
      onSelectStatus([...ALL_BREAKDOWN_STATUSES]);
    } else {
      onSelectStatus([card.statusCode]);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
      {SUMMARY_CARDS.map((card) => {
        const isSelected = card.statusCode === 'all'
          ? isAll
          : !isAll && activeStatus?.length === 1 && activeStatus[0] === card.statusCode;

        return (
          <Box
            key={card.key}
            sx={{
              flex: { xs: '1 1 calc(50% - 6px)', sm: '1 1 0' },
              minWidth: 0
            }}
          >
            <Card
              variant="outlined"
              onClick={() => handleCardClick(card)}
              role="button"
              tabIndex={0}
              sx={{
                height: '100%',
                borderColor: isSelected ? card.color : card.color,
                borderWidth: isSelected ? 2 : 1,
                borderStyle: 'solid',
                bgcolor: isSelected ? card.bg : 'background.paper',
                boxShadow: isSelected ? 2 : 0,
                cursor: 'pointer',
                transition: 'all 0.18s ease-in-out',
                '&:hover': {
                  boxShadow: 2,
                  borderColor: card.color,
                  transform: 'translateY(-1px)'
                }
              }}
            >
              <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 }, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 6, height: 28, borderRadius: 1, bgcolor: card.color, flexShrink: 0 }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {card.label}
                  </Typography>
                  <Typography variant="h5" sx={{ color: card.color, fontWeight: 700, lineHeight: 1.2 }}>
                    {loading ? <CircularProgress size={14} /> : values[card.field]}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Box>
        );
      })}
    </Box>
  );
}

const equipmentInCabang = (item, cabangId) => {
  const own = String(item?.cabang_id || item?.cabang?.id || '');
  return !own || own === String(cabangId);
};

function FilterDrawer({ open, onClose, filters, onApply, onReset, masters }) {
  const [local, setLocal] = useState(filters);

  useEffect(() => {
    if (open) setLocal(filters);
  }, [open, filters]);

  const isAllActive = !Array.isArray(local.status) ||
    local.status.length === 0 ||
    (local.status.length >= ALL_BREAKDOWN_STATUSES.length &&
      ALL_BREAKDOWN_STATUSES.every((c) => local.status.includes(c)));

  const toggleStatus = (code) => {
    if (code === 'all') {
      setLocal((prev) => ({ ...prev, status: [...ALL_BREAKDOWN_STATUSES] }));
      return;
    }

    setLocal((prev) => {
      const arr = Array.isArray(prev.status) ? prev.status : [];
      const currentlyAll = arr.length === 0 ||
        (arr.length >= ALL_BREAKDOWN_STATUSES.length &&
          ALL_BREAKDOWN_STATUSES.every((c) => arr.includes(c)));

      if (currentlyAll) {
        return { ...prev, status: [code] };
      }

      let next;
      if (arr.includes(code)) {
        next = arr.filter((s) => s !== code);
      } else {
        next = [...arr, code];
      }

      if (next.length === 0 || (next.length >= ALL_BREAKDOWN_STATUSES.length && ALL_BREAKDOWN_STATUSES.every((c) => next.includes(c)))) {
        return { ...prev, status: [...ALL_BREAKDOWN_STATUSES] };
      }

      return { ...prev, status: next };
    });
  };

  const isFiltered = useMemo(() => hasActiveFilters(local), [local]);

  const filteredLokasis = useMemo(() => {
    if (!local.cabang_id) return masters.lokasis || [];
    return (masters.lokasis || []).filter(
      (item) => String(item.cabang_id || item?.cabang?.id || '') === String(local.cabang_id)
    );
  }, [masters.lokasis, local.cabang_id]);

  const filteredEquipments = useMemo(() => {
    if (!local.cabang_id) return masters.equipments || [];
    // Equipment tanpa cabang (banyak KP/WM/GS/TG) tetap bisa dipilih di cabang mana pun.
    return (masters.equipments || []).filter((item) => equipmentInCabang(item, local.cabang_id));
  }, [masters.equipments, local.cabang_id]);

  const handleReset = () => {
    setLocal(defaultFilters);
    onReset();
  };

  return (
    <Drawer open={open} onClose={onClose} anchor="right" PaperProps={{ sx: { width: { xs: 350, sm: 474 } } }}>
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Typography variant="h4" sx={{ mb: 1 }}>
          Filter Daily Breakdown
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Pilih kriteria untuk memfilter data
        </Typography>

        <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                Status Breakdown
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  label="Semua"
                  size="small"
                  onClick={() => toggleStatus('all')}
                  color={isAllActive ? 'primary' : 'default'}
                  variant={isAllActive ? 'filled' : 'outlined'}
                  sx={{
                    bgcolor: isAllActive ? '#6366f1' : 'transparent',
                    color: isAllActive ? '#fff' : 'text.primary',
                    borderColor: '#6366f1',
                    fontWeight: isAllActive ? 600 : 400,
                    '&:hover': { bgcolor: isAllActive ? '#6366f1' : '#eef2ff' }
                  }}
                />
                {BREAKDOWN_STATUS.map((opt) => {
                  const active = !isAllActive && local.status?.includes(opt.code);
                  return (
                    <Chip
                      key={opt.code}
                      label={opt.label}
                      size="small"
                      onClick={() => toggleStatus(opt.code)}
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      sx={{
                        bgcolor: active ? opt.color : 'transparent',
                        color: active ? '#fff' : 'text.primary',
                        borderColor: opt.color,
                        fontWeight: active ? 600 : 400,
                        '&:hover': { bgcolor: active ? opt.color : `${opt.bg}` }
                      }}
                    />
                  );
                })}
              </Stack>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                Cabang / Equipment / Lokasi
              </Typography>
              <Stack spacing={2}>
                <Autocomplete
                  options={masters.cabangs}
                  getOptionLabel={(option) => (option?.nama ? `[${option.kode || ''}] ${option.nama}` : '')}
                  isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                  value={masters.cabangs.find((item) => String(item.id) === String(local.cabang_id)) || null}
                  onChange={(_e, value) => {
                    const newCabangId = value?.id ? String(value.id) : '';
                    setLocal((prev) => {
                      const eqValid = !prev.equipment_id || (newCabangId ? (masters.equipments || []).some(
                        (eq) => String(eq.id) === String(prev.equipment_id) && equipmentInCabang(eq, newCabangId)
                      ) : true);

                      const locValid = !prev.lokasi_id || (newCabangId ? (masters.lokasis || []).some(
                        (loc) => String(loc.id) === String(prev.lokasi_id) && String(loc.cabang_id || loc?.cabang?.id || '') === newCabangId
                      ) : true);

                      return {
                        ...prev,
                        cabang_id: newCabangId,
                        equipment_id: eqValid ? prev.equipment_id : '',
                        lokasi_id: locValid ? prev.lokasi_id : ''
                      };
                    });
                  }}
                  renderInput={(params) => <TextField {...params} label="Cabang" size="small" />}
                />
                <EquipmentAutocomplete
                  options={filteredEquipments}
                  value={filteredEquipments.find((item) => String(item.id) === String(local.equipment_id)) || null}
                  onChange={(_e, value) => setLocal((prev) => ({ ...prev, equipment_id: value?.id || '' }))}
                />
                <Autocomplete
                  options={filteredLokasis}
                  getOptionLabel={(option) => option?.nama || option?.nama_lokasi || ''}
                  isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
                  value={filteredLokasis.find((item) => String(item.id) === String(local.lokasi_id)) || null}
                  onChange={(_e, value) => setLocal((prev) => ({ ...prev, lokasi_id: value?.id || '' }))}
                  renderInput={(params) => <TextField {...params} label="Lokasi" size="small" />}
                />
              </Stack>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                Rentang Tanggal
              </Typography>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Mulai"
                  type="date"
                  size="small"
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  value={local.startdate}
                  onChange={(e) => setLocal((prev) => ({ ...prev, startdate: e.target.value }))}
                />
                <TextField
                  label="Selesai"
                  type="date"
                  size="small"
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  value={local.enddate}
                  onChange={(e) => setLocal((prev) => ({ ...prev, enddate: e.target.value }))}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                Format: YYYY-MM-DD
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Divider sx={{ my: 2 }} />
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" fullWidth onClick={handleReset} disabled={!isFiltered}>
            Reset
          </Button>
          <Button variant="contained" fullWidth onClick={() => onApply(local)}>
            Terapkan Filter
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
}

function ReportMenu({ anchorEl, onClose, onOutstanding, onDowntime, downloading }) {
  return (
    <Drawer anchor="right" open={!!anchorEl} onClose={onClose} PaperProps={{ sx: { width: { xs: 320, sm: 380 } } }}>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>
          Laporan Breakdown
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Pilih jenis laporan yang ingin diunduh
        </Typography>

        <MenuList>
          <MenuItem onClick={onOutstanding} disabled={!!downloading}>
            <ListItemIcon>
              {downloading === 'outstanding' ? <CircularProgress size={20} /> : <DocumentText size={22} variant="Bold" />}
            </ListItemIcon>
            <ListItemText
              primary="Outstanding Breakdown Report"
              secondary={downloading === 'outstanding' ? 'Mengunduh PDF...' : 'Unduh PDF laporan breakdown (filter aktif)'}
            />
          </MenuItem>
          <MenuItem onClick={onDowntime} disabled={!!downloading}>
            <ListItemIcon>
              {downloading === 'downtime' ? <CircularProgress size={20} /> : <Chart21 size={22} variant="Bold" />}
            </ListItemIcon>
            <ListItemText
              primary="Equipment Downtime Report"
              secondary={downloading === 'downtime' ? 'Mengunduh PDF...' : 'Unduh PDF summary downtime'}
            />
          </MenuItem>
        </MenuList>

        <Button variant="outlined" fullWidth sx={{ mt: 3 }} onClick={onClose}>
          Batal
        </Button>
      </Box>
    </Drawer>
  );
}
