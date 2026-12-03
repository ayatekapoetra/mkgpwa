'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { alpha } from '@mui/material/styles';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { ArrowRight2, Box as BoxIcon, Calendar, Danger, InfoCircle, Refresh, SearchNormal1, Setting2, ShieldTick, TickCircle, Warning2 } from 'iconsax-react';

import MainCard from 'components/MainCard';
import { useStockReconciliation } from 'api/stock-reconciliation';
import { formatDateTime, formatRelative, getErrorMessage } from './presentation';

const CHECK_PRESENTATION = {
  AUDIT_WITHOUT_MOVEMENT: { label: 'Perubahan DB terdeteksi', hint: 'Tercatat trigger database tanpa movement (30 hari)', icon: ShieldTick },
  CHAIN_BREAK: { label: 'Rantai ledger terputus', hint: 'Saldo berubah di luar ledger di antara dua transaksi', icon: Danger },
  LEDGER_MISMATCH: { label: 'Saldo ≠ ledger', hint: 'Saldo rack berbeda dari movement terakhir', icon: Danger },
  UNLOGGED_CHANGE: { label: 'Perubahan tanpa ledger', hint: 'Saldo diubah langsung di database', icon: Warning2 },
  UOM_SUSPECT: { label: 'Satuan mencurigakan', hint: 'Saldo kemungkinan tersimpan dalam satuan pakai', icon: BoxIcon },
  EXCEEDS_RECEIPTS: { label: 'Melebihi penerimaan', hint: 'Saldo lebih besar dari total barang yang pernah diterima', icon: InfoCircle },
  UNLOGGED_LEGACY_BALANCE: { label: 'Saldo lama', hint: 'Saldo sebelum ledger aktif, belum terverifikasi', icon: Calendar }
};

const SEVERITY_COLOR = { alert: 'error', warning: 'warning', info: 'secondary' };
const SEVERITY_LABEL = { alert: 'Alert', warning: 'Warning', info: 'Info' };

const OPNAME_PRESENTATION = {
  OVERDUE: { label: 'Jatuh tempo', color: 'error' },
  DUE_SOON: { label: 'Segera', color: 'warning' },
  SCHEDULED: { label: 'Terjadwal', color: 'success' },
  NOT_SET: { label: 'Cycle time belum diatur', color: 'default' }
};

function qty(value) {
  if (value === null || value === undefined || value === '') return '-';
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString('id-ID', { maximumFractionDigits: 4 }) : String(value);
}

function OpnameChip({ opname }) {
  if (!opname) return <Typography variant="caption" color="text.secondary">-</Typography>;
  const item = OPNAME_PRESENTATION[opname.status] || OPNAME_PRESENTATION.NOT_SET;
  const note = opname.next_opname_at
    ? `${formatDateTime(opname.next_opname_at)} (${formatRelative(opname.next_opname_at)})`
    : opname.status === 'OVERDUE'
      ? 'Belum pernah opname'
      : opname.last_opname_at
        ? `Opname terakhir ${formatRelative(opname.last_opname_at)}`
        : 'Atur cycle time rack';
  return (
    <Box>
      <Chip size="small" color={item.color} variant={opname.status === 'NOT_SET' ? 'outlined' : 'filled'} label={item.label} sx={{ height: 22, fontWeight: 700 }} />
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>{note}</Typography>
    </Box>
  );
}

/** Kolom detail berbeda per jenis temuan. */
function FindingDetail({ code, row }) {
  const uom = row.order_uom || '';
  if (code === 'LEDGER_MISMATCH') {
    const gap = Number(row.qty) - Number(row.ledger_qty);
    return (
      <Typography variant="body2">
        Ledger <b>{qty(row.ledger_qty)}</b> {uom} · selisih <b>{gap > 0 ? '+' : ''}{qty(gap)}</b>
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>Movement terakhir {formatRelative(row.last_movement_at)}</Typography>
      </Typography>
    );
  }
  if (code === 'UOM_SUSPECT') {
    return (
      <Typography variant="body2">
        Tercatat sebagai <b>{row.snapshot_uom}</b> · jika satuan pakai ≈ <b>{qty(row.qty_if_used_uom)}</b> {uom}
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>1 {uom} = {qty(row.pembagi_pakai)} {row.used_uom}</Typography>
      </Typography>
    );
  }
  if (code === 'CHAIN_BREAK') {
    const gap = Number(row.gap);
    return (
      <Typography variant="body2">
        Akhir {qty(row.prev_qty_after)} → mulai <b>{qty(row.qty_before)}</b> · celah <b>{gap > 0 ? '+' : ''}{qty(gap)}</b> {uom}
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
          Antara {row.prev_source_doc_kode || row.prev_source_type} ({formatDateTime(row.prev_created_at)}) dan {row.source_doc_kode || row.source_type} ({formatDateTime(row.updated_at)})
        </Typography>
      </Typography>
    );
  }
  if (code === 'AUDIT_WITHOUT_MOVEMENT') {
    const delta = Number(row.qty_delta);
    return (
      <Typography variant="body2">
        {row.action} · {qty(row.qty_before)} → <b>{qty(row.qty)}</b> ({delta > 0 ? '+' : ''}{qty(delta)} {uom})
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
          oleh {row.db_user || '-'} · {formatDateTime(row.updated_at)}
        </Typography>
      </Typography>
    );
  }
  if (code === 'EXCEEDS_RECEIPTS') {
    return (
      <Typography variant="body2">
        Pernah diterima <b>{qty(row.received_qty)}</b> {uom}
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>Tersebar di {row.rack_count} rack</Typography>
      </Typography>
    );
  }
  return (
    <Typography variant="body2">
      Diubah {formatRelative(row.updated_at || row.created_at)}
      <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>{formatDateTime(row.updated_at || row.created_at)}</Typography>
    </Typography>
  );
}

function CheckCard({ check, selected, onSelect }) {
  const item = CHECK_PRESENTATION[check.code] || { label: check.code, hint: check.description, icon: InfoCircle };
  const color = SEVERITY_COLOR[check.severity] || 'secondary';
  const Icon = item.icon;
  return (
    <Card
      variant="outlined"
      onClick={onSelect}
      sx={{
        height: '100%',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        borderColor: selected ? `${color}.main` : 'divider',
        bgcolor: selected ? `${color}.lighter` : 'background.paper',
        transition: 'transform 160ms ease, border-color 160ms ease',
        '&:hover': { transform: 'translateY(-2px)', borderColor: `${color}.main` },
        '&:after': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, bgcolor: `${color}.main`, opacity: check.total ? 1 : 0.25 }
      }}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" fontWeight={600}>{item.label}</Typography>
            <Chip size="small" label={SEVERITY_LABEL[check.severity] || check.severity} color={color} variant="outlined" sx={{ height: 18, fontSize: 10, mt: 0.5 }} />
          </Box>
          <Box sx={{ width: 32, height: 32, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${color}.lighter`, color: `${color}.main`, flexShrink: 0 }}>
            <Icon size={18} variant="Bulk" />
          </Box>
        </Stack>
        <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mt: 0.5 }}>
          <Typography variant="h3" sx={{ color: check.total && check.severity !== 'info' ? `${color}.dark` : 'text.primary' }}>{check.total.toLocaleString('id-ID')}</Typography>
          {check.new_count > 0 && <Chip size="small" color="error" label={`${check.new_count} baru`} sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{item.hint}</Typography>
      </CardContent>
    </Card>
  );
}

function FindingMobileCard({ code, row }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.25}>
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>{row.item_code || `Barang #${row.barang_id}`}</Typography>
              <Typography variant="caption" color="text.secondary">{row.item_name}</Typography>
            </Box>
            {row.is_new && <Chip size="small" color="error" label="Baru" sx={{ height: 20 }} />}
          </Stack>
          <Typography variant="body2">
            {row.warehouse_name || `Gudang #${row.gudang_id}`}{row.rack_code ? ` · ${row.rack_code}` : ''} — saldo <b>{qty(row.qty)}</b> {row.order_uom}
          </Typography>
          <FindingDetail code={code} row={row} />
          {row.opname && <OpnameChip opname={row.opname} />}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function StockReconciliationPanel() {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const { report, reportLoading, reportRefreshing, reportError, refreshReport } = useStockReconciliation();
  const [activeCode, setActiveCode] = useState('LEDGER_MISMATCH');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const [checking, setChecking] = useState(false);

  const recheck = async () => {
    setChecking(true);
    try {
      await refreshReport();
    } finally {
      setChecking(false);
    }
  };

  const checks = report?.checks || [];
  const active = checks.find((check) => check.code === activeCode) || checks[0] || null;
  const showRack = active && active.code !== 'EXCEEDS_RECEIPTS';

  useEffect(() => setPage(0), [activeCode, search, perPage]);

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = active?.rows || [];
    if (!keyword) return list;
    return list.filter((row) => [row.item_code, row.item_name, row.warehouse_name, row.rack_code].some((value) => String(value || '').toLowerCase().includes(keyword)));
  }, [active, search]);
  const pageRows = rows.slice(page * perPage, page * perPage + perPage);
  const racks = report?.racks || { affected: 0, overdue: 0, due_soon: 0, not_set: 0 };
  const alertTotal = report?.totals_by_severity?.alert || 0;

  return (
    <Box>
      <Box
        sx={{
          mt: 1,
          mb: 3,
          px: { xs: 2.5, md: 4 },
          py: { xs: 3, md: 3.5 },
          borderRadius: 3,
          color: 'common.white',
          background: 'linear-gradient(125deg, #1f1305 0%, #7c2d12 55%, #0f766e 135%)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={3}>
          <Box sx={{ maxWidth: 640 }}>
            <Typography variant="overline" sx={{ letterSpacing: 1.4, opacity: 0.8 }}>Saldo rack → Ledger stok</Typography>
            <Typography variant="h2" color="inherit" sx={{ mt: 0.5 }}>Pastikan setiap saldo stok punya riwayat yang benar</Typography>
            <Typography sx={{ mt: 1, opacity: 0.8 }}>
              Diperiksa otomatis setiap hari pukul 02:30. Temuan dikoreksi lewat stock opname sesuai cycle time rack; halaman ini hanya membaca data.
            </Typography>
          </Box>
          <Box sx={{ p: 2.25, borderRadius: 3, bgcolor: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', minWidth: { md: 340 } }}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              {alertTotal ? <Danger size={20} variant="Bold" /> : <TickCircle size={20} variant="Bold" />}
              <Typography fontWeight={800} color="inherit">{alertTotal ? `${alertTotal.toLocaleString('id-ID')} alert perlu ditindaklanjuti` : 'Tidak ada alert'}</Typography>
            </Stack>
            <Grid container spacing={1.5} sx={{ mt: 0.75 }}>
              {[
                { label: 'Rack terdampak', value: racks.affected },
                { label: 'Opname jatuh tempo', value: racks.overdue + racks.due_soon },
                { label: 'Tanpa cycle time', value: racks.not_set }
              ].map((metric) => (
                <Grid item xs={4} key={metric.label}>
                  <Typography variant="caption" sx={{ opacity: 0.7 }}>{metric.label}</Typography>
                  <Typography variant="h5" color="inherit">{metric.value.toLocaleString('id-ID')}</Typography>
                </Grid>
              ))}
            </Grid>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.5 }}>
              <Typography variant="caption" sx={{ opacity: 0.7, mr: 'auto' }}>{checking ? 'Memeriksa ulang…' : report ? `Diperiksa ${formatRelative(report.generated_at)}` : 'Memuat…'}</Typography>
              <Tooltip title="Periksa ulang">
                <span>
                  <IconButton size="small" onClick={recheck} disabled={checking || reportRefreshing} sx={{ color: 'inherit', border: '1px solid rgba(255,255,255,.25)' }}>
                    <Refresh size={18} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Box>
        </Stack>
      </Box>

      {reportError && <Alert severity="error" sx={{ mb: 2 }}>{getErrorMessage(reportError, 'Gagal memuat rekonsiliasi stok')}</Alert>}

      {racks.not_set > 0 && (
        <Alert
          severity="warning"
          icon={<Calendar size={20} />}
          sx={{ mb: 2 }}
          action={<Button size="small" color="inherit" component={Link} href="/warehouse/racks" endIcon={<Setting2 size={16} />}>Atur cycle time</Button>}
        >
          {racks.not_set.toLocaleString('id-ID')} dari {racks.affected.toLocaleString('id-ID')} rack terdampak belum punya cycle time, sehingga tidak akan masuk jadwal opname otomatis.
        </Alert>
      )}

      {reportLoading ? (
        <Grid container spacing={1.5} sx={{ mb: 3 }}>{[1, 2, 3, 4, 5].map((key) => <Grid item xs={6} sm={4} lg={2.4} key={key}><Skeleton variant="rounded" height={128} /></Grid>)}</Grid>
      ) : (
        <Grid container spacing={1.5} sx={{ mb: 3 }}>
          {checks.map((check) => (
            <Grid item xs={6} sm={4} lg={12 / Math.max(checks.length, 1)} key={check.code}>
              <CheckCard check={check} selected={active?.code === check.code} onSelect={() => setActiveCode(check.code)} />
            </Grid>
          ))}
        </Grid>
      )}

      <MainCard content={false}>
        <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ mr: 'auto' }}>
            <Typography variant="h5">{CHECK_PRESENTATION[active?.code]?.label || 'Temuan'}</Typography>
            <Typography variant="caption" color="text.secondary">{active?.description}</Typography>
          </Box>
          <TextField
            size="small"
            placeholder="Cari kode, nama barang, gudang, rack…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ minWidth: { md: 320 } }}
            InputProps={{ startAdornment: <SearchNormal1 size={18} style={{ marginRight: 8, opacity: 0.6 }} /> }}
          />
        </Stack>

        {(checking || reportRefreshing) && !reportLoading && <LinearProgress sx={{ height: 2 }} />}
        {active && active.total > (active.rows || []).length && (
          <Alert severity="info" sx={{ m: 2 }}>Menampilkan {active.rows.length.toLocaleString('id-ID')} dari {active.total.toLocaleString('id-ID')} temuan (urut dari yang paling besar/terbaru).</Alert>
        )}

        {reportLoading ? (
          <Stack spacing={1.25} sx={{ p: 2.5 }}>{[1, 2, 3].map((key) => <Skeleton key={key} variant="rounded" height={56} />)}</Stack>
        ) : rows.length === 0 ? (
          <Box sx={{ px: 3, py: 8, textAlign: 'center' }}>
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', bgcolor: 'success.lighter', color: 'success.main', display: 'grid', placeItems: 'center', mx: 'auto', mb: 2 }}>
              <TickCircle size={34} variant="Bulk" />
            </Box>
            <Typography variant="h4">{search ? 'Tidak ada yang cocok' : 'Tidak ada temuan'}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>{search ? 'Ubah kata kunci pencarian.' : 'Saldo pada pemeriksaan ini konsisten dengan ledger.'}</Typography>
          </Box>
        ) : mobile ? (
          <Stack spacing={1.25} sx={{ p: 2 }}>{pageRows.map((row, index) => <FindingMobileCard key={`${row.balance_id || row.barang_id}-${index}`} code={active.code} row={row} />)}</Stack>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 1000 }}>
              <TableHead>
                <TableRow sx={{ '& th': { bgcolor: 'action.hover', fontWeight: 700, whiteSpace: 'nowrap', py: 1.25 } }}>
                  <TableCell>Barang</TableCell>
                  <TableCell>{showRack ? 'Gudang / Rack' : 'Gudang'}</TableCell>
                  <TableCell align="right">Saldo</TableCell>
                  <TableCell>Detail</TableCell>
                  {showRack && <TableCell>Jadwal opname</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {pageRows.map((row, index) => (
                  <TableRow
                    key={`${row.balance_id || row.barang_id}-${index}`}
                    hover
                    sx={{ '& td': { py: 1.25 }, '& td:first-of-type': { boxShadow: (t) => `inset 3px 0 0 ${alpha(t.palette[SEVERITY_COLOR[active.severity]]?.main || t.palette.grey[400], row.is_new ? 1 : 0.35)}` } }}
                  >
                    <TableCell sx={{ maxWidth: 320 }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{row.item_code || `Barang #${row.barang_id}`}</Typography>
                        {row.is_new && <Chip size="small" color="error" label="Baru" sx={{ height: 18, fontSize: 10 }} />}
                      </Stack>
                      <Typography variant="caption" color="text.secondary">{row.item_name}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{row.warehouse_name || `Gudang #${row.gudang_id}`}</Typography>
                      {showRack && <Typography variant="caption" color="text.secondary">{row.rack_code || `Rack #${row.rack_id}`}</Typography>}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      <Typography variant="body2" fontWeight={700}>{qty(row.qty)}</Typography>
                      <Typography variant="caption" color="text.secondary">{row.order_uom}</Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 360 }}><FindingDetail code={active.code} row={row} /></TableCell>
                    {showRack && <TableCell sx={{ whiteSpace: 'nowrap' }}><OpnameChip opname={row.opname} /></TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}

        {!reportLoading && rows.length > 0 && (
          <TablePagination
            component="div"
            count={rows.length}
            page={page}
            rowsPerPage={perPage}
            rowsPerPageOptions={[10, 25, 50, 100]}
            labelRowsPerPage="Baris"
            onPageChange={(_, next) => setPage(next)}
            onRowsPerPageChange={(event) => setPerPage(Number(event.target.value))}
          />
        )}
      </MainCard>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2, color: 'text.secondary' }}>
        <InfoCircle size={16} />
        <Typography variant="caption">
          Koreksi saldo hanya lewat dokumen stock opname agar tercatat di ledger. Rack dengan jadwal jatuh tempo diprioritaskan sesuai cycle time.
        </Typography>
        <Button size="small" component={Link} href="/warehouse/racks" endIcon={<ArrowRight2 size={14} />} sx={{ ml: 'auto' }}>Cycle time rack</Button>
      </Stack>
    </Box>
  );
}
