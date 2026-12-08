'use client';

import { useEffect, useMemo, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import { Clock, Edit2, SearchNormal1, ToggleOff, ToggleOn } from 'iconsax-react';

import Paginate from 'components/Paginate';
import useDebouncedValue from 'hooks/useDebouncedValue';
import { openNotification } from 'api/notification';
import { errorMessage, setFuelStatus, useFuelCoverage, useFuelList } from 'api/fuel-management';
import { TABS, getRowId, formatNumber, isAktif } from './utils';
import SupplierDialog from './supplier-dialog';
import TransportirDialog from './transportir-dialog';
import TankDialog from './tank-dialog';
import FuelRateDialog from './fuel-rate-dialog';
import TankCalibrationPanel from './tank-calibration-panel';
import { BranchHistoryDialog, MoveBranchDialog } from './tank-branch-dialogs'; // FUEL-008
import PricePeriodDialog from './price-period-dialog';
import DeliveryAddressDialog from './address-dialog';
import TransferPartnerDialog from './partner-dialog';
import { formatDate, formatMoney2, periodLabel, periodStatus } from '../purchase-orders/utils';

const PER_PAGE = 25;
const SEARCH_PLACEHOLDER = {
  supplier: 'Cari kode / nama supplier…',
  transportir: 'Cari nama transportir…',
  tangki: 'Cari kode / nama tangki…',
  'fuel-rate': 'Cari model / tipe…',
  'harga-periode': 'Cari supplier…',
  'alamat-kirim': 'Cari nama lokasi / alamat…',
  'mitra-transfer': 'Cari kode / nama mitra…'
};
const STATUS_OPTIONS = [
  { value: 'aktif', label: 'Status: Aktif' },
  { value: 'nonaktif', label: 'Status: Nonaktif' },
  { value: 'semua', label: 'Status: Semua' }
];
const DIALOGS = {
  supplier: SupplierDialog,
  transportir: TransportirDialog,
  tangki: TankDialog,
  'fuel-rate': FuelRateDialog,
  'harga-periode': PricePeriodDialog,
  'alamat-kirim': DeliveryAddressDialog,
  'mitra-transfer': TransferPartnerDialog
};
const NAME_OF = {
  supplier: (r) => r.nama,
  transportir: (r) => r.nama,
  tangki: (r) => `${r.kode} — ${r.nama}`,
  'fuel-rate': (r) => r.model,
  'harga-periode': (r) => `${r.pemasok_nama || 'Supplier'} ${periodLabel(r)}`,
  'alamat-kirim': (r) => r.nama_lokasi,
  'mitra-transfer': (r) => `${r.kode} — ${r.nama}`
};

const txt = (v) => (v === null || v === undefined || v === '' ? '-' : v);

// Teks panjang: dibatasi lebar + ellipsis; nilai penuh lewat tooltip (fokus keyboard juga bisa).
function Ellipsis({ value, maxWidth }) {
  const text = txt(value);
  if (text === '-') return <>-</>;
  return (
    <Tooltip title={String(text)} placement="top-start" enterTouchDelay={0}>
      <Box component="span" tabIndex={0} sx={{ display: 'block', maxWidth, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {text}
      </Box>
    </Tooltip>
  );
}

// Kolom aksi menempel di kanan supaya selalu terlihat walau tabel di-scroll horizontal.
const stickyCell = (extra = {}) => ({
  position: 'sticky',
  right: 0,
  zIndex: 1,
  bgcolor: 'background.paper',
  backgroundImage: 'none',
  boxShadow: (theme) => `-1px 0 0 ${theme.palette.divider}`,
  ...extra
});

// Kolom per tab: { id, label, align, render(row), minWidth }
const COLUMNS = {
  supplier: [
    { id: 'nama', label: 'Nama', render: (r) => <Ellipsis value={r.nama} maxWidth={220} />, bold: true, minWidth: 120 },
    {
      id: 'kontak',
      label: 'Kontak',
      minWidth: 120,
      render: (r) => (
        <>
          <Ellipsis value={r.nama_cp ?? r.namacp} maxWidth={140} />
          <Typography variant="caption" color="text.secondary">
            {txt(r.phone_cp || r.phonecp || r.phone)}
          </Typography>
        </>
      )
    },
    { id: 'alamat', label: 'Alamat', render: (r) => <Ellipsis value={r.alamat} maxWidth={300} />, minWidth: 160 },
    { id: 'tempo', label: 'Tempo', align: 'right', render: (r) => (r.tempo_hari === null || r.tempo_hari === undefined ? '-' : `${formatNumber(r.tempo_hari, 0)} hari`), minWidth: 80 }
  ],
  transportir: [
    { id: 'nama', label: 'Nama', render: (r) => <Ellipsis value={r.nama} maxWidth={240} />, bold: true, minWidth: 140 },
    { id: 'alamat', label: 'Alamat', render: (r) => <Ellipsis value={r.alamat} maxWidth={320} />, minWidth: 160 },
    { id: 'phone', label: 'Telepon', render: (r) => txt(r.phone), minWidth: 130 },
    { id: 'nama_cp', label: 'Nama CP', render: (r) => <Ellipsis value={r.nama_cp} maxWidth={200} />, minWidth: 120 }
  ],
  tangki: [
    { id: 'kode', label: 'Kode', render: (r) => <b>{txt(r.kode)}</b>, minWidth: 80 },
    { id: 'kapasitas', label: 'Kapasitas (L)', align: 'right', render: (r) => formatNumber(r.kapasitas_liter, 2), minWidth: 120 },
    { id: 'metode', label: 'Metode', render: (r) => (r.metode === 'TABEL' ? 'Tabel' : 'Linear'), minWidth: 80 },
    // FUEL-008: kolom Tera/cm diganti Cabang (tera/cm tetap bisa dilihat di dialog Edit & panel kalibrasi)
    { id: 'cabang', label: 'Cabang', render: (r) => txt(r.branch_nama), minWidth: 100 }
  ],
  'fuel-rate': [
    { id: 'model', label: 'Model', render: (r) => <b>{txt(r.model)}</b>, minWidth: 150 },
    { id: 'tipe', label: 'Tipe equipment', render: (r) => txt(r.tipe), minWidth: 130 },
    { id: 'kategori', label: 'Kategori', render: (r) => txt(r.kategori), minWidth: 80 },
    { id: 'lpj', label: 'Liter/jam', align: 'right', render: (r) => (r.kategori === 'HE' ? formatNumber(r.liter_per_jam, 2) : '-'), minWidth: 90 },
    { id: 'lpr', label: 'Liter/ritase', align: 'right', render: (r) => (r.kategori === 'DT' ? formatNumber(r.liter_per_ritase, 2) : '-'), minWidth: 100 },
    { id: 'unit', label: 'Unit aktif', align: 'right', render: (r) => formatNumber(r.jumlah_unit, 0), minWidth: 90 }
  ],
  // FUEL-002 — kolom Status (Berlaku/Lewat) ada di kolom sendiri; sel "Status" umum menampilkan Aktif/Nonaktif.
  'harga-periode': [
    { id: 'supplier', label: 'Supplier', render: (r) => <Ellipsis value={r.pemasok_nama} maxWidth={220} />, bold: true, minWidth: 140 },
    { id: 'periode', label: 'Periode', render: (r) => `${formatDate(r.tgl_mulai)} s/d ${formatDate(r.tgl_akhir)}`, minWidth: 190 },
    { id: 'harga_dasar', label: 'Harga dasar', align: 'right', render: (r) => formatMoney2(r.harga_dasar), minWidth: 110 },
    { id: 'total_l', label: 'Harga per Liter', align: 'right', render: (r) => formatMoney2(r.total_per_liter_simulasi), minWidth: 130 },
    {
      id: 'berlaku',
      label: 'Status periode',
      render: (r) => {
        const s = periodStatus(r);
        return <Chip size="small" color={s.color} label={s.label} variant="light" />;
      },
      minWidth: 100
    }
  ],
  'alamat-kirim': [
    { id: 'nama_lokasi', label: 'Nama lokasi', render: (r) => <Ellipsis value={r.nama_lokasi} maxWidth={240} />, bold: true, minWidth: 150 },
    { id: 'alamat', label: 'Alamat', render: (r) => <Ellipsis value={[r.alamat, r.kabupaten].filter(Boolean).join(', ')} maxWidth={320} />, minWidth: 180 },
    { id: 'cabang', label: 'Cabang', render: (r) => txt(r.cabang_nama), minWidth: 110 },
    {
      id: 'pic',
      label: 'PIC',
      minWidth: 120,
      render: (r) => (
        <>
          <Ellipsis value={r.nama_pic} maxWidth={160} />
          <Typography variant="caption" color="text.secondary">
            {txt(r.phone_pic)}
          </Typography>
        </>
      )
    }
  ]
};

COLUMNS['mitra-transfer'] = [
  { id: 'kode', label: 'Kode', render: (r) => <b>{txt(r.kode)}</b>, minWidth: 90 },
  { id: 'nama', label: 'Nama', render: (r) => <Ellipsis value={r.nama} maxWidth={320} />, minWidth: 180 }
];

const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });

function TableSkeletonRows({ cols }) {
  return (
    <TableRow>
      <TableCell colSpan={cols}>
        <LinearProgress />
      </TableCell>
    </TableRow>
  );
}

export default function MasterTab({ tab, access }) {
  const meta = TABS.find((t) => t.key === tab);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('aktif');
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 350);
  const [dialog, setDialog] = useState({ open: false, id: null });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const [moveOpen, setMoveOpen] = useState(false); // FUEL-008
  const [historyTank, setHistoryTank] = useState(null); // FUEL-008

  useEffect(() => setPage(1), [debounced, status]);

  const params = useMemo(() => ({ q: debounced.trim(), status, page, perPage: PER_PAGE }), [debounced, status, page]);
  const { list, listLoading, listError, listValidating, listMutate } = useFuelList(tab, params);
  const { coverage, coverageMutate } = useFuelCoverage(tab === 'fuel-rate');

  const columns = COLUMNS[tab];
  const colSpan = columns.length + 2;
  const FormComp = DIALOGS[tab];
  const canInsert = !!access?.insert;
  const canUpdate = !!access?.update;

  // Tab Tangki: otomatis pilih baris pertama bila belum ada yang dipilih / terpilih hilang dari daftar.
  useEffect(() => {
    if (tab !== 'tangki') return;
    if (!list.rows.length) {
      setSelected(null);
    } else if (!selected || !list.rows.some((r) => getRowId(tab, r) === selected)) {
      setSelected(getRowId(tab, list.rows[0]));
    }
  }, [tab, list.rows, selected]);

  const refresh = () => {
    listMutate();
    if (tab === 'fuel-rate') coverageMutate();
  };

  const onSaved = () => {
    setDialog({ open: false, id: null });
    refresh();
  };

  const doToggle = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await setFuelStatus(tab, getRowId(tab, confirm.row), !isAktif(confirm.row));
      notify('success', `${NAME_OF[tab](confirm.row)} ${isAktif(confirm.row) ? 'dinonaktifkan' : 'diaktifkan'}.`);
      setConfirm(null);
      refresh();
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengubah status'));
    } finally {
      setBusy(false);
    }
  };

  const table = (
    <>
      <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 480 }}>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableCell key={c.id} align={c.align} sx={{ whiteSpace: 'nowrap', minWidth: c.minWidth }}>
                  {c.label}
                </TableCell>
              ))}
              <TableCell sx={{ whiteSpace: 'nowrap' }}>Status</TableCell>
              <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 96, zIndex: 2 })}>
                Aksi
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {listLoading && !list.rows.length && <TableSkeletonRows cols={colSpan} />}
            {listError && !listLoading && (
              <TableRow>
                <TableCell colSpan={colSpan}>
                  <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => listMutate()}>Coba lagi</Button>}>
                    {errorMessage(listError, 'Gagal memuat data')}
                  </Alert>
                </TableCell>
              </TableRow>
            )}
            {!listLoading && !listError && !list.rows.length && (
              <TableRow>
                <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
                  <Typography color="text.secondary">
                    Belum ada data{canInsert ? ` — klik ${meta.addLabel}` : ''}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {list.rows.map((row) => (
              <TableRow
                key={getRowId(tab, row)}
                hover
                selected={tab === 'tangki' && selected === getRowId(tab, row)}
                onClick={tab === 'tangki' ? () => setSelected(getRowId(tab, row)) : undefined}
                sx={{ cursor: tab === 'tangki' ? 'pointer' : 'default', '& td': { verticalAlign: 'top' } }}
              >
                {columns.map((c) => (
                  <TableCell key={c.id} align={c.align} sx={c.bold ? { fontWeight: 700 } : undefined}>
                    {c.render(row)}
                  </TableCell>
                ))}
                <TableCell>
                  <Chip size="small" color={isAktif(row) ? 'success' : 'default'} label={isAktif(row) ? 'Aktif' : 'Nonaktif'} variant="light" />
                </TableCell>
                <TableCell align="right" sx={stickyCell({ whiteSpace: 'nowrap', width: 96 })}>
                  {tab === 'tangki' && (
                    <Tooltip title="Riwayat cabang">
                      <IconButton
                        size="small"
                        aria-label={`Riwayat cabang ${NAME_OF[tab](row)}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHistoryTank(row);
                        }}
                      >
                        <Clock size={18} />
                      </IconButton>
                    </Tooltip>
                  )}
                  {canUpdate && (
                    <>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          aria-label={`Edit ${NAME_OF[tab](row)}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDialog({ open: true, id: getRowId(tab, row) });
                          }}
                        >
                          <Edit2 size={18} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={tab === 'supplier' ? (isAktif(row) ? 'Nonaktifkan profil BBM — tidak menghapus pemasok di master Pemasok' : 'Aktifkan profil BBM') : isAktif(row) ? 'Nonaktifkan' : 'Aktifkan'}>
                        <IconButton
                          size="small"
                          color={isAktif(row) ? 'error' : 'success'}
                          aria-label={`${isAktif(row) ? 'Nonaktifkan' : 'Aktifkan'} ${NAME_OF[tab](row)}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirm({ row });
                          }}
                        >
                          {isAktif(row) ? <ToggleOff size={20} /> : <ToggleOn size={20} />}
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {listValidating && list.rows.length > 0 && <LinearProgress />}
      </TableContainer>
      <Box sx={{ mt: 1.5 }}>
        <Paginate page={list.page} lastPage={list.lastPage} total={list.total} perPage={PER_PAGE} onPageChange={setPage} />
      </Box>
      {tab === 'tangki' && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Klik baris untuk lihat kalibrasi · Edit / Nonaktifkan lewat ikon aksi di kolom kanan · ikon jam = Riwayat cabang
        </Typography>
      )}
    </>
  );

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
        <TextField
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={SEARCH_PLACEHOLDER[tab]}
          inputProps={{ 'aria-label': 'Cari' }}
          sx={{ width: { xs: '100%', md: 320 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchNormal1 size={16} />
              </InputAdornment>
            )
          }}
        />
        <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} inputProps={{ 'aria-label': 'Filter status' }} sx={{ minWidth: 170 }}>
          {STATUS_OPTIONS.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ flexGrow: 1 }} />
        {tab === 'tangki' && canUpdate && (
          <Button variant="outlined" onClick={() => setMoveOpen(true)} sx={{ whiteSpace: 'nowrap' }}>
            Pindah cabang
          </Button>
        )}
        {canInsert && (
          <Button variant="contained" onClick={() => setDialog({ open: true, id: null })} sx={{ whiteSpace: 'nowrap' }}>
            {meta.addLabel}
          </Button>
        )}
      </Stack>

      {tab === 'fuel-rate' && coverage && (
        <Alert severity={Number(coverage.tanpa_fuel_rate) > 0 ? 'warning' : 'success'}>
          {Number(coverage.tanpa_fuel_rate) > 0
            ? `${formatNumber(coverage.tanpa_fuel_rate, 0)} dari ${formatNumber(coverage.total_model_aktif, 0)} model aktif belum punya fuel rate.`
            : `Semua ${formatNumber(coverage.total_model_aktif, 0)} model aktif sudah punya fuel rate.`}
        </Alert>
      )}

      {tab === 'tangki' ? (
        <Grid container spacing={2}>
          <Grid item xs={12} xl={7}>
            {table}
          </Grid>
          <Grid item xs={12} xl={5}>
            <TankCalibrationPanel tankId={selected} />
          </Grid>
        </Grid>
      ) : (
        table
      )}

      {moveOpen && (
        <MoveBranchDialog
          tanks={list.rows}
          initialTankId={selected}
          onClose={() => setMoveOpen(false)}
          onSaved={() => {
            setMoveOpen(false);
            refresh();
          }}
        />
      )}
      {historyTank && <BranchHistoryDialog tank={historyTank} onClose={() => setHistoryTank(null)} />}

      {dialog.open && <FormComp open id={dialog.id} onClose={() => setDialog({ open: false, id: null })} onSaved={onSaved} />}

      <Dialog open={!!confirm} onClose={() => !busy && setConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{confirm && isAktif(confirm.row) ? 'Nonaktifkan data?' : 'Aktifkan data?'}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirm ? `${NAME_OF[tab](confirm.row)} akan ${isAktif(confirm.row) ? 'dinonaktifkan' : 'diaktifkan kembali'}. Data tidak dihapus.${tab === 'supplier' ? ' Hanya profil BBM yang diubah; pemasok di master Pemasok tidak dihapus.' : ''}` : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)} disabled={busy}>
            Batal
          </Button>
          <Button variant="contained" onClick={doToggle} disabled={busy} autoFocus>
            {busy ? 'Memproses…' : 'Ya, lanjutkan'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
