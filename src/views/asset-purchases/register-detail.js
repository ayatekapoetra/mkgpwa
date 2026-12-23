'use client';

import { useState } from 'react';
import { ArrowDown2 } from 'iconsax-react';
import moment from 'moment';
import Link from 'next/link';
import { Alert, Box, Button, Dialog, ListItemText, Menu, MenuItem, DialogActions, DialogContent, DialogTitle, Divider, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';

import { assetEndpoints, getAssetErrorMessage, isVersionConflict, reversePaymentInstruction, runResourceAction, useAssetContract, useAssetGiro, useAssetPayment } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import useUser from 'hooks/useUser';
import { date, humanize, money, rowValue } from './presentation';
import { StatusChip } from './shared';

const definitions = {
  contracts: { title: 'Kontrak Pembiayaan', base: '/asset-financing-contracts', hook: useAssetContract, endpoint: assetEndpoints.contract, actions: [['activate', 'Aktifkan', 'can_manage_contract'], ['restructure', 'Restrukturisasi', 'can_manage_contract'], ['request-ownership-transfer', 'Ajukan transfer ownership', 'can_manage_contract'], ['confirm-ownership-transfer', 'Konfirmasi transfer ownership', 'can_manage_contract']] },
  payments: { title: 'Instruksi Pembayaran', base: '/asset-payment-instructions', hook: useAssetPayment, endpoint: assetEndpoints.payment, actions: [['submit', 'Submit', 'can_create_payment_instruction'], ['approve', 'Setujui', 'can_approve_payment_instruction'], ['execute', 'Eksekusi pembayaran', 'can_execute_payment'], ['void', 'Void', 'can_execute_payment']] },
  giros: { title: 'Giro Aset', base: '/asset-giros', hook: useAssetGiro, endpoint: assetEndpoints.giro, actions: [['approve', 'Setujui', 'can_manage_giro'], ['issue', 'Terbitkan', 'can_manage_giro'], ['hand-over', 'Serahkan', 'can_manage_giro'], ['hold', 'Tahan sebagai collateral', 'can_manage_giro'], ['approve-execution', 'Setujui eksekusi', 'can_manage_giro'], ['present', 'Present', 'can_manage_giro'], ['clear', 'Clearing', 'can_clear_giro'], ['bounce', 'Tandai bounced', 'can_clear_giro'], ['request-return', 'Minta pengembalian', 'can_manage_giro'], ['return', 'Kembalikan', 'can_manage_giro'], ['void', 'Void', 'can_manage_giro']] }
};

/**
 * Penjelasan fitur (bahasa awam) per jenis halaman. `steps` = [status yang relevan, judul, penjelasan];
 * langkah yang cocok dengan status dokumen saat ini disorot.
 */
const FEATURE_GUIDES = {
  contracts: {
    intro: 'Kontrak pembiayaan mencatat perjanjian cicilan dengan leasing/bank untuk aset pengajuan ini: pokok hutang, bunga, tenor, dan jadwal angsuran.',
    steps: [
      [['DRAFT'], 'Aktifkan', 'Menyatakan kontrak resmi berlaku. Sistem membuat jadwal angsuran, status pengajuan menjadi Terkontrak, dan akuntansi (mkgkeu) mencatat hutang pembiayaan. Hanya untuk kontrak Draft — kontrak yang dibuat dengan "Simpan & aktifkan" sudah aktif.'],
      [['ACTIVE', 'RESTRUCTURED'], 'Bayar angsuran', 'Klik "Bayar angsuran" (atau "Bayar" di baris jadwal): form instruksi pembayaran terisi otomatis — kontrak, leasing, angsuran, pokok + bunga, jatuh tempo. Tinggal pilih rekening sumber lalu simpan. Pokok mengurangi hutang, bunga dicatat sebagai biaya. Pengingat muncul H-14, H-7, dan H-1.'],
      [['ACTIVE', 'SUSPENDED'], 'Restrukturisasi', 'Bila ada perjanjian ulang dengan leasing (tenor/bunga/angsuran berubah): upload tabel angsuran baru dari leasing. Angsuran yang belum dibayar diganti, angsuran lunas tetap, jadwal lama tersimpan di Riwayat restrukturisasi. Bila pokok berubah, selisihnya dijurnal ke akuntansi.'],
      [['ACTIVE', 'RESTRUCTURED', 'SETTLEMENT_PENDING'], 'Ajukan transfer kepemilikan', 'Khusus Sewa Guna Usaha (SGU): setelah semua angsuran lunas, giro jaminan kembali, dan dokumen kepemilikan (BPKB/sertifikat) diterima. Sistem menolak bila masih ada sisa hutang.'],
      [['OWNERSHIP_TRANSFER_PENDING'], 'Konfirmasi transfer kepemilikan', 'Dilakukan user lain (bukan yang mengajukan). Aset resmi menjadi milik perusahaan dan kontrak selesai. Tidak ada uang yang bergerak, jadi tanpa jurnal.'],
    ],
  },
  payments: {
    intro: 'Instruksi pembayaran adalah perintah membayar terkait pengajuan aset — DP ke vendor, angsuran ke leasing, atau biaya lain — yang dieksekusi kasir.',
    steps: [
      [['DRAFT'], 'Submit', 'Pembuat mengajukan instruksi untuk disetujui. Masih bisa di-Void bila salah.'],
      [['SUBMITTED'], 'Setujui', 'Harus user lain (bukan pembuat) — kontrol dua orang untuk pengeluaran uang. Pengecualian: usertype developer boleh menyetujui instruksi buatannya sendiri (untuk pengujian).'],
      [['APPROVED'], 'Eksekusi pembayaran', 'Kanal Giro: klik "Terbitkan giro" — instruksi otomatis dieksekusi saat giro dicairkan. Kanal lain: kasir mentransfer/membayar. Saldo kas/bank berkurang, angsuran ditandai terbayar, dan akuntansi (mkgkeu) membuat jurnal: angsuran → hutang + bunga; tanpa kontrak (DP) → uang muka aset.'],
      [['EXECUTED', 'VERIFIED', 'POSTED'], 'Reversal', 'Membatalkan pembayaran yang sudah dieksekusi (salah nominal/rekening). Hanya Finance Manager/Direksi. Saldo kas/bank dikembalikan, angsuran dibuka kembali, dan jurnal di mkgkeu otomatis ditolak (belum diposting) atau dibalik (sudah diposting). Ditolak bila periode akuntansinya sudah ditutup.'],
    ],
  },
  giros: {
    intro: 'Giro aset mencatat cek/bilyet giro yang diterbitkan untuk pembayaran atau sebagai jaminan ke leasing.',
    steps: [
      [['DRAFT', 'APPROVED', 'ISSUED'], 'Setujui → Terbitkan → Serahkan', 'Giro disetujui, dicetak (nomor giro), lalu diserahkan ke penerima. Belum ada uang keluar.'],
      [['HANDED_OVER', 'PRESENTED'], 'Present → Cair', 'Penerima mencairkan giro ke bank. Pembayaran baru dianggap terjadi saat giro CAIR — saat itulah saldo bank berkurang dan jurnal dibuat.'],
      [['HANDED_OVER', 'HELD_AS_COLLATERAL'], 'Giro jaminan', 'Giro jaminan tidak mengurangi hutang. Dikembalikan saat kontrak lunas, atau dieksekusi (dicairkan leasing) bila perusahaan gagal bayar — eksekusi butuh persetujuan.'],
      [['BOUNCED'], 'Ditolak bank', 'Giro kosong/ditolak: ganti dengan giro baru atau proses sengketa. Hutang tetap ada.'],
    ],
  },
};

function FeatureGuide({ type, status }) {
  const guide = FEATURE_GUIDES[type];
  if (!guide) return null;
  return <Paper variant="outlined" sx={{ p: 2.5, mt: 2 }}>
    <Typography variant="h5">Penjelasan fitur</Typography>
    <Divider sx={{ my: 2 }} />
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{guide.intro}</Typography>
    <Stack spacing={1.25}>
      {guide.steps.map(([statuses, title, text]) => {
        const current = statuses.includes(status);
        return <Box key={title} sx={{ p: 1.25, borderRadius: 1, border: '1px solid', borderColor: current ? 'primary.main' : 'divider', bgcolor: current ? 'primary.lighter' : 'transparent' }}>
          <Typography variant="subtitle2" color={current ? 'primary.main' : 'text.primary'}>{title}{current ? ' — berlaku untuk status saat ini' : ''}</Typography>
          <Typography variant="caption" color="text.secondary" component="div">{text}</Typography>
        </Box>;
      })}
    </Stack>
  </Paper>;
}

/** PRD v1.1 #16 — tombol aksi kontrak sesuai status (Aktifkan hanya Draft, dst.). Jenis lain: semua tampil. */
const CONTRACT_ACTION_STATUSES = {
  activate: ['DRAFT'],
  restructure: ['ACTIVE', 'SUSPENDED', 'RESTRUCTURED'],
  'request-ownership-transfer': ['ACTIVE', 'RESTRUCTURED', 'SETTLEMENT_PENDING'],
  'confirm-ownership-transfer': ['OWNERSHIP_TRANSFER_PENDING']
};
/** Instruksi pembayaran: tiap aksi hanya pada status asalnya — setelah dibayar (Dieksekusi/Verified) tidak ada aksi alur lagi. */
const PAYMENT_ACTION_STATUSES = {
  submit: ['DRAFT'],
  approve: ['SUBMITTED'],
  execute: ['APPROVED'],
  void: ['DRAFT']
};
const ACTION_STATUSES = { contracts: CONTRACT_ACTION_STATUSES, payments: PAYMENT_ACTION_STATUSES };
const actionVisible = (type, action, status, row = {}) => {
  if (type === 'giros') return (GIRO_TRANSITIONS[row.purpose]?.[status] || []).includes(GIRO_ACTION_TARGET[action]);
  // Kanal Giro: instruksi dieksekusi otomatis saat giro dicairkan (tombol "Terbitkan giro" menggantikan Eksekusi).
  if (type === 'payments' && action === 'execute' && row.payment_channel === 'GIRO') return false;
  const map = ACTION_STATUSES[type];
  return !map || !map[action] || map[action].includes(status);
};
const REVERSIBLE_PAYMENT_STATUSES = ['EXECUTED', 'VERIFIED'];

/** Giro: aksi → status tujuan; transisi sama dengan AssetPurchasePolicy.GIRO_TRANSITIONS (backend). */
const GIRO_ACTION_TARGET = {
  approve: 'APPROVED', issue: 'ISSUED', 'hand-over': 'HANDED_OVER', hold: 'HELD_AS_COLLATERAL', 'request-return': 'RETURN_REQUESTED',
  'approve-execution': 'EXECUTION_APPROVED', present: 'PRESENTED', clear: 'CLEARED', bounce: 'BOUNCED', return: 'RETURNED', void: 'VOIDED'
};
const GIRO_TRANSITIONS = {
  PAYMENT: { DRAFT: ['APPROVED'], APPROVED: ['ISSUED'], ISSUED: ['HANDED_OVER', 'VOIDED'], HANDED_OVER: ['PRESENTED', 'BOUNCED'], PRESENTED: ['CLEARED', 'BOUNCED'] },
  COLLATERAL: {
    DRAFT: ['APPROVED'], APPROVED: ['ISSUED'], ISSUED: ['HANDED_OVER', 'VOIDED'], HANDED_OVER: ['HELD_AS_COLLATERAL'],
    HELD_AS_COLLATERAL: ['RETURN_REQUESTED'], RETURN_REQUESTED: ['RETURNED'], RETURNED: ['VOIDED'], EXECUTION_NOTIFIED: ['EXECUTION_APPROVED'],
    EXECUTION_APPROVED: ['PRESENTED'], PRESENTED: ['CLEARED']
  }
};
/** Keterangan singkat tiap aksi giro di menu dropdown. */
const GIRO_ACTION_HINTS = {
  approve: 'Persetujuan oleh user lain (bukan pembuat); developer & administrator dikecualikan', issue: 'Giro dicetak/ditandatangani', 'hand-over': 'Diserahkan ke penerima',
  hold: 'Giro dipegang leasing sebagai jaminan', 'request-return': 'Minta leasing mengembalikan giro (kontrak lunas)', return: 'Fisik giro sudah diterima kembali',
  'approve-execution': 'Setujui pencairan giro jaminan oleh leasing', present: 'Giro diajukan ke bank untuk dicairkan',
  clear: 'Dana didebet bank — saldo berkurang & dijurnal', bounce: 'Giro ditolak bank (dana tidak cukup, dll.)', void: 'Batalkan lembar giro'
};
const DANGER_ACTIONS = ['void', 'bounce'];

/** Label field Informasi (pengganti humanize nama kolom) & kolom yang disembunyikan. */
const FIELD_LABELS = {
  purchase_id: 'Pengajuan', contract_id: 'Kontrak', paying_business_id: 'Perusahaan pembayar', payee_type: 'Jenis penerima',
  payee_source_id: 'Penerima (master)', payee_name_snapshot: 'Nama penerima', destination_bank_name: 'Bank tujuan',
  destination_account_number: 'No. rekening tujuan', destination_account_name: 'Atas nama', payment_purpose: 'Tujuan pembayaran',
  payment_channel: 'Kanal', currency_code: 'Mata uang', amount: 'Nilai', due_date: 'Jatuh tempo', company_wallet_id: 'Rekening sumber',
  debit_account_source_id: 'Akun debit', payment_reference: 'Referensi pembayaran', notes: 'Catatan', instruction_number: 'Nomor instruksi',
  created_by: 'Dibuat oleh', created_at: 'Dibuat pada', approved_by: 'Disetujui oleh', approved_at: 'Disetujui pada',
  executed_by: 'Dieksekusi oleh', executed_at: 'Dieksekusi pada', updated_at: 'Diperbarui pada',
  // Giro
  giro_number: 'Nomor giro', instruction_id: 'Instruksi pembayaran', company_bank_id: 'Rekening bank sumber', purpose: 'Jenis giro',
  face_amount: 'Nominal', issue_date: 'Tanggal terbit', effective_date: 'Tanggal efektif', maturity_date: 'Tanggal kedaluwarsa',
  handed_over_by: 'Diserahkan oleh', handed_over_at: 'Diserahkan pada', received_by_name: 'Diterima oleh', presented_at: 'Diajukan ke bank pada',
  cleared_at: 'Cair pada', bounced_at: 'Ditolak bank pada', bounce_reason: 'Alasan ditolak bank', returned_at: 'Dikembalikan pada',
  replacement_giro_id: 'Giro pengganti', bank_mutation_reference: 'Referensi mutasi bank'
};
const HIDDEN_FIELDS = {
  payments: ['asset_purchase_id', 'asset_purchase_number'],
  // amount & payee_name = alias face_amount & payee_name_snapshot.
  giros: ['asset_purchase_id', 'asset_purchase_number', 'amount', 'payee_name']
};
/** Jenis yang menampilkan field kosong sebagai '-' (tahap yang belum dilalui tetap terlihat). */
const SHOW_EMPTY_TYPES = ['payments', 'giros'];
const formatDateTime = (value) => { const parsed = moment(value); return parsed.isValid() ? parsed.format('DD-MM-YYYY HH:mm') : '-'; };
const fieldValue = (row, key, value) => {
  if (row.display?.[key]) return row.display[key];
  if (key.endsWith('_at')) return formatDateTime(value);
  if (key.includes('amount') || key.includes('principal')) return money(value, row.currency_code);
  if (key.includes('date')) return date(value);
  if (['payee_name_snapshot', 'destination_bank_name', 'destination_account_number', 'destination_account_name', 'notes', 'payment_reference', 'instruction_number', 'contract_number', 'giro_number', 'received_by_name', 'bounce_reason', 'bank_mutation_reference'].includes(key)) return String(value);
  return humanize(value);
};

/** Jadwal aktif (bukan RESTRUCTURED) + riwayat versi yang diganti restrukturisasi. */
/** Kontrak yang menerima pembayaran angsuran. */
const PAYABLE_CONTRACT_STATUSES = ['ACTIVE', 'RESTRUCTURED', 'SUSPENDED', 'SETTLEMENT_PENDING'];
const PAYABLE_INSTALLMENT = (item) => !['RESTRUCTURED', 'PAID', 'WAIVED', 'CANCELLED'].includes(item.status) && Number(item.outstanding_amount) > 0;
const payHref = (contract, installmentId) => `/asset-payment-instructions/create?purchase=${contract.purchase_id || contract.asset_purchase_id}&contract=${contract.id}${installmentId ? `&installment=${installmentId}` : ''}`;

function InstallmentSchedule({ contract, canPay = false }) {
  const [showHistory, setShowHistory] = useState(false);
  const rows = contract.installments || [];
  const active = rows.filter((item) => item.status !== 'RESTRUCTURED');
  const history = rows.filter((item) => item.status === 'RESTRUCTURED');
  const versions = [...new Set(history.map((item) => Number(item.schedule_version)))].sort((a, b) => a - b);
  // Teks satu baris; tabel bergulir horizontal bila kolom tidak muat.
  const cellSx = { '& th, & td': { whiteSpace: 'nowrap', px: 1.25 } };
  const row = (item) => <TableRow key={item.id}><TableCell>{item.installment_number}</TableCell><TableCell>{date(item.due_date)}</TableCell><TableCell align="right">{money(item.principal_amount, contract.currency_code)}</TableCell><TableCell align="right">{money(item.interest_amount, contract.currency_code)}</TableCell><TableCell align="right">{money(item.total_due, contract.currency_code)}</TableCell><TableCell align="right">{money(item.outstanding_amount, contract.currency_code)}</TableCell><TableCell><StatusChip status={item.status} /></TableCell>{canPay && <TableCell align="right">{PAYABLE_INSTALLMENT(item) && <Button size="small" component={Link} href={payHref(contract, item.id)}>Bayar</Button>}</TableCell>}</TableRow>;
  const head = <TableHead><TableRow><TableCell>No</TableCell><TableCell>Jatuh tempo</TableCell><TableCell align="right">Pokok</TableCell><TableCell align="right">Bunga</TableCell><TableCell align="right">Angsuran</TableCell><TableCell align="right">Sisa</TableCell><TableCell>Status</TableCell>{canPay && <TableCell />}</TableRow></TableHead>;
  return <Paper variant="outlined" sx={{ p: 2.5, mt: 2 }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
      <Typography variant="h5">Jadwal angsuran{active.length ? ` (${active.length} angsuran)` : ''}</Typography>
      {history.length > 0 && <Button size="small" onClick={() => setShowHistory((v) => !v)}>{showHistory ? 'Sembunyikan riwayat' : `Riwayat restrukturisasi (${versions.length} versi)`}</Button>}
    </Stack>
    {active.length ? <Box sx={{ overflowX: 'auto', maxHeight: 480 }}><Table size="small" stickyHeader sx={cellSx}>{head}<TableBody>{active.map(row)}</TableBody></Table></Box> : <Typography color="text.secondary">Jadwal belum tersedia. Jadwal dibentuk saat kontrak diaktifkan.</Typography>}
    {showHistory && versions.map((version) => <Box key={version} sx={{ mt: 2 }}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>Jadwal versi {version} — diganti restrukturisasi</Typography>
      <Box sx={{ overflowX: 'auto', maxHeight: 320, opacity: 0.75 }}><Table size="small" sx={cellSx}>{head}<TableBody>{history.filter((item) => Number(item.schedule_version) === version).map(row)}</TableBody></Table></Box>
    </Box>)}
  </Paper>;
}

/** Tombol dropdown aksi (giro): hanya aksi yang sah untuk status saat ini. */
function ActionMenu({ actions, onSelect }) {
  const [anchor, setAnchor] = useState(null);
  if (!actions.length) return null;
  return <>
    <Button variant="contained" endIcon={<ArrowDown2 size={16} />} onClick={(event) => setAnchor(event.currentTarget)}>Aksi ({actions.length})</Button>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
      {actions.map((item) => <MenuItem key={item[0]} onClick={() => { setAnchor(null); onSelect(item); }} sx={{ minWidth: 260 }}>
        <ListItemText primary={item[1]} secondary={GIRO_ACTION_HINTS[item[0]]} primaryTypographyProps={{ fontWeight: 600, color: DANGER_ACTIONS.includes(item[0]) ? 'error.main' : 'text.primary' }} secondaryTypographyProps={{ variant: 'caption' }} />
      </MenuItem>)}
    </Menu>
  </>;
}

function ReversePaymentDialog({ open, onClose, onSubmit, loading, user, permissions, instructionNumber }) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const userRole = String(user?.role || '').toLowerCase();
  const isAuthorized = Boolean(
    permissions?.can_reverse_payment ||
    userRole.includes('finance manager') ||
    userRole.includes('direksi') ||
    userRole.includes('director') ||
    userRole.includes('admin') ||
    userRole.includes('developer')
  );

  const handleSubmit = () => {
    setTouched(true);
    if (!reason.trim() || !isAuthorized) return;
    onSubmit({ reason: reason.trim(), notes: reason.trim() });
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Konfirmasi Reversal Pembayaran</DialogTitle>
      <DialogContent>
        {instructionNumber && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Instruksi Pembayaran: <strong>{instructionNumber}</strong>
          </Typography>
        )}
        {!isAuthorized ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            <strong>Akses Ditolak:</strong> Anda tidak memiliki hak otorisasi khusus untuk membatalkan/reversal pembayaran. Otorisasi Finance Manager atau Direksi diperlukan.
          </Alert>
        ) : (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Perhatian: tindakan ini <strong>mengembalikan saldo kas/bank</strong>, membuka kembali angsuran yang dibayar (status kembali <strong>Terjadwal</strong> / Dibayar sebagian), dan mengirim pembatalan ke akuntansi (mkgkeu): jurnal yang belum diposting <strong>ditolak</strong>, jurnal yang sudah diposting <strong>dibalik</strong> otomatis. Reversal ditolak bila jurnalnya sudah diposting di periode yang ditutup.
          </Alert>
        )}
        <TextField
          fullWidth
          multiline
          minRows={3}
          label="Alasan Pembatalan / Reversal"
          required
          disabled={!isAuthorized || loading}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={touched && !reason.trim()}
          helperText={touched && !reason.trim() ? 'Alasan pembatalan wajib diisi' : ''}
          placeholder="Masukkan alasan pembatalan pembayaran secara rinci..."
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>Batal</Button>
        <Button
          variant="contained"
          color="error"
          disabled={!isAuthorized || !reason.trim() || loading}
          onClick={handleSubmit}
        >
          {loading ? 'Memproses Reversal...' : 'Konfirmasi Reversal'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Aksi giro yang wajib isian: Cair → referensi mutasi bank; Bounce → alasan.
const REQUIRED_NOTES = { clear: 'Referensi mutasi bank', bounce: 'Alasan ditolak bank' };

function MutationDialog({ action, open, onClose, onSubmit, loading }) {
  const [notes, setNotes] = useState('');
  const required = REQUIRED_NOTES[action?.[0]];
  return <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm"><DialogTitle>{action?.[1]}</DialogTitle><DialogContent>{GIRO_ACTION_HINTS[action?.[0]] && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{GIRO_ACTION_HINTS[action?.[0]]}.</Typography>}<Alert severity="info" sx={{ mb: 2 }}>Aksi ini dicatat pada audit trail dan menggunakan idempotency key baru.</Alert><TextField fullWidth multiline minRows={3} required={Boolean(required)} label={required || 'Catatan/alasan'} value={notes} onChange={(event) => setNotes(event.target.value)} /></DialogContent><DialogActions><Button onClick={onClose}>Batal</Button><Button variant="contained" disabled={loading || (required && !notes.trim())} onClick={() => onSubmit({ reason: notes, notes })}>Konfirmasi</Button></DialogActions></Dialog>;
}

export default function AssetRegisterDetail({ type, id }) {
  const definition = definitions[type];
  const result = definition.hook(id);
  const user = useUser();
  const [action, setAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reverseOpen, setReverseOpen] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);

  if (result.loading) return <LoadingScreen fullScreen={false} message={`Memuat ${definition.title.toLowerCase()}`} />;
  if (result.error || !result.row) return <ErrorScreen error={result.error || { message: 'Data tidak ditemukan' }} variant="data" showDetails={false} />;
  if (!result.permissions.can_read) return <ErrorScreen error={{ message: `Anda tidak memiliki akses ke ${definition.title.toLowerCase()} ini.` }} variant="data" showDetails={false} />;
  const row = result.row;
  const process = async (payload) => {
    setLoading(true);
    try {
      await runResourceAction(definition.endpoint(id), action[0], payload, row.version);
      openNotification({ open: true, title: 'success', message: 'Aksi berhasil diproses', alert: { color: 'success' } });
      setAction(null);
      result.mutate();
    } catch (error) {
      if (isVersionConflict(error)) {
        await result.mutate();
        openNotification({
          open: true,
          title: 'Perhatian',
          message: 'Data telah diperbarui oleh sesi lain; tampilan dimuat ulang dengan versi terbaru — silakan ulangi aksi Anda.',
          alert: { color: 'warning' }
        });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error), alert: { color: 'error' } });
    } finally {
      setLoading(false);
    }
  };
  const handleReverse = async (payload) => {
    setReverseLoading(true);
    try {
      await reversePaymentInstruction(id, payload, row.version);
      openNotification({ open: true, title: 'success', message: 'Reversal pembayaran berhasil diproses', alert: { color: 'success' } });
      setReverseOpen(false);
      result.mutate();
    } catch (error) {
      if (isVersionConflict(error)) {
        await result.mutate();
        openNotification({
          open: true,
          title: 'Perhatian',
          message: 'Data telah diperbarui oleh sesi lain; tampilan dimuat ulang dengan versi terbaru — silakan ulangi aksi Anda.',
          alert: { color: 'warning' }
        });
        return;
      }
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error), alert: { color: 'error' } });
    } finally {
      setReverseLoading(false);
    }
  };
  const excluded = ['id', 'permissions', 'installments', 'allocations', 'histories', 'version', 'status', ...(HIDDEN_FIELDS[type] || [])];
  // Kolom *_by / *_id yang kosong (mis. belum disetujui) tetap ditampilkan '-' agar user tahu tahapnya.
  const values = Object.entries(row).filter(([key, value]) => !excluded.includes(key) && (['string', 'number', 'boolean'].includes(typeof value) || (value === null && SHOW_EMPTY_TYPES.includes(type) && FIELD_LABELS[key])));
  return <>
    <Breadcrumbs custom heading={definition.title} links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: definition.title, to: definition.base }, { title: String(id) }]} />
    <MainCard content={false}><Box sx={{ p: { xs: 2.5, md: 3 }, bgcolor: 'primary.lighter' }}><Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}><Box><Typography variant="overline">{definition.title}</Typography><Typography variant="h2">{rowValue(row, 'contract_number', 'instruction_number', 'document_number', 'masked_giro_number', 'giro_number', 'number')}</Typography><Stack direction="row" gap={1} sx={{ mt: 1 }}><StatusChip status={row.status} />{row.purpose && <StatusChip status={row.purpose} />}</Stack></Box><Stack direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ md: 'center' }}>{type === 'giros' && <ActionMenu actions={definition.actions.filter((item) => result.permissions[item[2]] && actionVisible(type, item[0], row.status, row))} onSelect={setAction} />}{type !== 'giros' && definition.actions.filter((item) => result.permissions[item[2]] && actionVisible(type, item[0], row.status, row)).map((item) => type === 'contracts' && item[0] === 'restructure' ? <Button key={item[0]} variant="outlined" component={Link} href={`/asset-financing-contracts/${id}/restructure`}>{item[1]}</Button> : <Button key={item[0]} variant={item[0] === 'activate' || item[0] === 'execute' || item[0] === 'clear' ? 'contained' : 'outlined'} color={['void', 'bounce'].includes(item[0]) ? 'error' : 'primary'} onClick={() => setAction(item)}>{item[1]}</Button>)}{type === 'payments' && row.payment_channel === 'GIRO' && row.status === 'APPROVED' && result.permissions.can_manage_giro && <Button variant="contained" component={Link} href={`/asset-giros/create?instruction=${id}`}>Terbitkan giro</Button>}{type === 'contracts' && result.permissions.can_manage_giro && PAYABLE_CONTRACT_STATUSES.concat('DRAFT').includes(row.status) && <Button variant="outlined" component={Link} href={`/asset-giros/create?contract=${id}`}>Giro jaminan</Button>}{type === 'contracts' && result.permissions.can_create_payment_instruction && PAYABLE_CONTRACT_STATUSES.includes(row.status) && (row.installments || []).some(PAYABLE_INSTALLMENT) && <Button variant="contained" component={Link} href={payHref(row)}>Bayar angsuran</Button>}{type === 'payments' && REVERSIBLE_PAYMENT_STATUSES.includes(row.status) && <Button variant="contained" color="error" onClick={() => setReverseOpen(true)}>Batalkan/Reversal Pembayaran</Button>}</Stack></Stack></Box>
      <Box sx={{ p: { xs: 2, md: 3 } }}><Grid container spacing={2}><Grid item xs={12} lg={8}><Paper variant="outlined" sx={{ p: 2.5 }}><Typography variant="h5" sx={{ mb: 2 }}>Informasi</Typography><Grid container spacing={2}>{values.map(([key, value]) => <Grid item xs={6} md={4} key={key}><Typography variant="caption" color="text.secondary">{FIELD_LABELS[key] || humanize(key)}</Typography><Typography fontWeight={650} sx={{ wordBreak: 'break-word' }}>{value === null || value === '' ? '-' : fieldValue(row, key, value)}</Typography></Grid>)}</Grid></Paper>{type === 'contracts' && <InstallmentSchedule contract={row} canPay={result.permissions.can_create_payment_instruction && PAYABLE_CONTRACT_STATUSES.includes(row.status)} />}</Grid><Grid item xs={12} lg={4}><Paper variant="outlined" sx={{ p: 2.5 }}><Typography variant="h5">Keterkaitan</Typography><Divider sx={{ my: 2 }} /><Stack spacing={1}><Typography variant="body2">Pengajuan: {row.asset_purchase_number || row.asset_purchase_id || '-'}</Typography>{row.asset_purchase_id && <Button component={Link} href={`/asset-purchases/${row.asset_purchase_id}`} variant="outlined">Buka pengajuan</Button>}</Stack></Paper><FeatureGuide type={type} status={row.status} /></Grid></Grid>
      </Box>
    </MainCard><MutationDialog action={action} open={Boolean(action)} onClose={() => setAction(null)} onSubmit={process} loading={loading} />
    <ReversePaymentDialog open={reverseOpen} onClose={() => setReverseOpen(false)} onSubmit={handleReverse} loading={reverseLoading} user={user} permissions={result.permissions} instructionNumber={rowValue(row, 'instruction_number', 'number')} />
  </>;
}
