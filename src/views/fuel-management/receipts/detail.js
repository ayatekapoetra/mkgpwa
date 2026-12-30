'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import {
  cancelVerifyReceipt,
  downloadBastPdf,
  errorMessage,
  fetchReceiptAttachmentBlob,
  rejectReceipt,
  submitReceipt,
  useReceiptAccess,
  useReceiptAttachments,
  useReceiptDetail,
  verifyReceipt
} from 'api/fuel-management';
import { AttachmentCard } from '../purchase-orders/PoAttachments';
import { normalizeAttachmentList } from '../purchase-orders/attachments';
import { saveBlob } from '../purchase-orders/download';
import ActionReasonDialog from '../action-reason-dialog';
import { accountingStatus } from '../accounting-status';
import PoReceiptCard from './PoReceiptCard';
import {
  BAST_OPTIONS,
  RECEIPT_LIST_PATH,
  bastFilename,
  bastLabel,
  canClosePo,
  eventMeta,
  fmtL,
  formatDate,
  formatDateTime,
  formatNumber,
  formatSelisih,
  normalizeReceiptDetail,
  parseDecimal,
  receiptActions,
  receiptStatusChip,
  selisihColor,
  sortEvents,
  toleransiRows
} from './utils';

const FAB_SAFE_PX = 80;
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const DOT = { grey: 'grey.500', info: 'info.main', success: 'success.main', error: 'error.main', warning: 'warning.main' };

function Row({ label, children, color }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.6 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: { xs: 120, sm: 170 }, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere', color }}>
        {children}
      </Typography>
    </Stack>
  );
}

export default function ReceiptDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { receiptAccess } = useReceiptAccess();
  const { receiptRaw, receiptLoading, receiptError, receiptMutate } = useReceiptDetail(id);
  const { attData, attLoading, attError } = useReceiptAttachments(id);
  const att = normalizeAttachmentList(attData);
  const [attBusy, setAttBusy] = useState(null);
  const [busy, setBusy] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [alasanError, setAlasanError] = useState('');
  const [tambah, setTambah] = useState(null); // null = belum diubah (pakai nilai tersimpan)
  const [ket, setKet] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [dasar, setDasar] = useState('aktual');
  const [cancelOpen, setCancelOpen] = useState(false);

  const detail = useMemo(() => normalizeReceiptDetail(receiptRaw), [receiptRaw]);
  const r = detail?.receipt;
  const tol = toleransiRows(r);
  const acts = receiptActions(r, detail?.permissions, receiptAccess);
  const chip = r ? receiptStatusChip(r.status) : null;
  const acc = accountingStatus(r?.akunting); // FUEL-ACC-001: null = penerimaan ini tidak dijurnal otomatis
  const events = sortEvents(detail?.events || []);
  const tambahValue = tambah === null ? String(r?.penambahan_liter ?? 0).replace('.', ',') : tambah;
  const ketValue = ket === null ? r?.penambahan_keterangan || '' : ket;

  const run = async (name, fn, okMsg) => {
    setBusy(name);
    try {
      await fn();
      notify('success', okMsg);
      await receiptMutate();
      return true;
    } catch (err) {
      notify('error', errorMessage(err, 'Aksi gagal'));
      receiptMutate();
      return false;
    } finally {
      setBusy('');
    }
  };

  const openAtt = async (a, download) => {
    setAttBusy(a.id);
    const win = download ? null : window.open('', '_blank');
    try {
      const blob = await fetchReceiptAttachmentBlob(id, a.id, { download });
      const typed = blob.type ? blob : new Blob([blob], { type: a.kind === 'PDF' ? 'application/pdf' : undefined });
      if (download) {
        saveBlob(typed, a.name);
      } else {
        const url = URL.createObjectURL(typed);
        if (win) win.location.href = url;
        else window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
      }
    } catch (err) {
      if (win) win.close();
      notify('error', err?.diagnostic?.message || errorMessage(err, 'Gagal membuka lampiran'));
    } finally {
      setAttBusy(null);
    }
  };

  const onVerify = async () => {
    setVerifyError('');
    const payload = {};
    const n = String(tambahValue).trim() === '' ? 0 : parseDecimal(tambahValue);
    if (Number.isNaN(n)) {
      setVerifyError('Penambahan harus angka (boleh negatif)');
      return;
    }
    if (n !== 0 && !String(ketValue).trim()) {
      setVerifyError('Keterangan wajib diisi bila penambahan tidak 0');
      return;
    }
    if (tambah !== null) payload.penambahan_liter = n;
    if (ket !== null || tambah !== null) payload.penambahan_keterangan = String(ketValue).trim();
    const ok = await run('verify', () => verifyReceipt(id, payload), 'Penerimaan diverifikasi.');
    if (ok) {
      setTambah(null);
      setKet(null);
    }
  };

  const onReject = async () => {
    if (!alasan.trim()) {
      setAlasanError('Alasan penolakan wajib diisi');
      return;
    }
    const ok = await run('reject', () => rejectReceipt(id, alasan.trim()), 'Penerimaan ditolak, kembali ke Admin.');
    if (ok) {
      setRejectOpen(false);
      setAlasan('');
    }
  };

  const onCancelVerify = async (alasanBatal) => {
    await cancelVerifyReceipt(id, alasanBatal);
    setCancelOpen(false);
    notify('success', 'Verifikasi dibatalkan. Penerimaan kembali menunggu verifikasi.');
    await receiptMutate();
  };

  const onBast = async () => {
    setBusy('bast');
    try {
      const blob = await downloadBastPdf(id, dasar);
      saveBlob(blob, bastFilename(r, dasar));
      receiptMutate();
    } catch (err) {
      notify('error', err?.diagnostic?.message || errorMessage(err, 'Gagal mengunduh BAST'));
    } finally {
      setBusy('');
    }
  };

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      {receiptLoading && <LinearProgress sx={{ mb: 2 }} />}
      {receiptError && !receiptLoading && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => receiptMutate()}>Coba lagi</Button>}>
          {errorMessage(receiptError, 'Gagal memuat penerimaan')}
        </Alert>
      )}
      {r && (
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }} sx={{ '& .MuiButton-root': { minHeight: { xs: 44, md: 'auto' } } }}>
            <Typography variant="h4" component="h1">
              Penerimaan Solar {r.nomor}
            </Typography>
            <Chip color={chip.color} label={chip.label} variant="light" />
            {acc && <Chip color={acc.color} label={acc.label} variant="light" data-testid="receipt-accounting-chip" />}
            <Box sx={{ flexGrow: 1 }} />
            <Button onClick={() => router.push(RECEIPT_LIST_PATH)}>Kembali</Button>
            {acts.edit && (
              <Button variant="outlined" color="secondary" onClick={() => router.push(`${RECEIPT_LIST_PATH}/${id}/edit`)}>
                Edit
              </Button>
            )}
            {acts.cancelVerify && (
              <Button variant="outlined" color="error" disabled={!!busy} onClick={() => setCancelOpen(true)}>
                Batal Verifikasi
              </Button>
            )}
            {acts.submit && (
              <Button variant="contained" disabled={!!busy} onClick={() => run('submit', () => submitReceipt(id), 'Penerimaan diajukan untuk verifikasi.')}>
                {busy === 'submit' ? 'Memproses…' : r.status === 'DITOLAK' ? 'Ajukan Ulang' : 'Ajukan Verifikasi'}
              </Button>
            )}
          </Stack>

          {r.status === 'DITOLAK' && r.alasan_tolak && <Alert severity="error">Ditolak: {r.alasan_tolak}</Alert>}

          {r.status === 'MENUNGGU' && r.alasan_batal_verifikasi && (
            <Alert severity="warning">
              Verifikasi dibatalkan{r.unverified_by_nama ? ` oleh ${r.unverified_by_nama}` : ''}: {r.alasan_batal_verifikasi}
            </Alert>
          )}
          {acc?.kode === 'GAGAL' && <Alert severity="error">Jurnal penerimaan ini gagal di mkgkeu{acc.message ? `: ${acc.message}` : '. Lihat menu Integrasi Akunting.'}</Alert>}

          <Grid container spacing={2}>
            <Grid item xs={12} lg={8}>
              <MainCard>
                <Row label="PO">
                  {r.po_nomor || '-'}
                  {r.pemasok_nama ? ` · ${r.pemasok_nama}` : ''}
                </Row>
                <Row label="Tanggal terima">{formatDate(r.tanggal_terima)}</Row>
                <Row label="Transportir / No. Plat">
                  {r.transportir_nama || '-'} · {r.no_plat || '-'}
                </Row>
                <Row label="Qty surat jalan">{fmtL(r.qty_surat_jalan)}</Row>
                <Row label="T2 kompartemen 1 / 2">
                  {formatNumber(r.t2_k1_cm, 2)} cm / {r.t2_k2_cm === null ? '-' : `${formatNumber(r.t2_k2_cm, 2)} cm`}
                </Row>
                <Row label="Tangki tujuan">
                  {r.tank_kode || '-'}
                  {r.tank_metode === 'LINEAR' && r.tank_tera !== null ? ` (LINEAR ${formatNumber(r.tank_tera, 2)} L/cm)` : r.tank_metode ? ` (${r.tank_metode})` : ''}
                </Row>
                <Row label="Sonding awal">
                  {formatNumber(r.sonding_awal_cm, 2)} cm = {fmtL(r.sonding_awal_liter)}
                </Row>
                <Row label="Sonding akhir">
                  {formatNumber(r.sonding_akhir_cm, 2)} cm = {fmtL(r.sonding_akhir_liter)}
                </Row>
                <Row label="Penambahan">
                  {formatNumber(r.penambahan_liter, 2)} L{r.penambahan_keterangan ? ` — ${r.penambahan_keterangan}` : ''}
                </Row>
                <Row label="Total masuk">
                  <b>{fmtL(r.total_masuk)}</b>
                </Row>
                <Row label="Selisih vs surat jalan" color={selisihColor(r.selisih_liter, r.selisih_pct)}>
                  {formatSelisih(r.selisih_liter, r.selisih_pct)}
                </Row>
                {tol && <Row label={tol.toleransiLabel}>{tol.toleransi}</Row>}
                {tol && (
                  <Row label="Tambahan diperlukan" color="warning.main">
                    {tol.tambahan}
                  </Row>
                )}
                {acc?.journalNo && <Row label="Nomor jurnal">{acc.journalNo}</Row>}
                {r.catatan && <Row label="Catatan">{r.catatan}</Row>}
                <Row label="Dibuat oleh">
                  {r.createdby_nama || '-'} · {formatDateTime(r.created_at)}
                </Row>

                <Box sx={{ mt: 2 }}>
                  <AttachmentCard
                    active={att.active}
                    history={[]}
                    loading={attLoading}
                    error={attError ? errorMessage(attError, 'Gagal memuat lampiran') : ''}
                    busyId={attBusy}
                    onView={(a) => openAtt(a, false)}
                    onDownload={(a) => openAtt(a, true)}
                  />
                </Box>

                {(acts.verify || acts.reject) && (
                  <Box sx={{ mt: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1.5, bgcolor: 'action.hover' }} data-testid="receipt-verify-panel">
                    <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
                      Verifikasi Penanggung Jawab BBM
                    </Typography>
                    {verifyError && (
                      <Alert severity="error" sx={{ mb: 1.5 }}>
                        {verifyError}
                      </Alert>
                    )}
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={5}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Penambahan (boleh dikoreksi)"
                          value={tambahValue}
                          onChange={(e) => setTambah(e.target.value)}
                          disabled={!acts.verify}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{ endAdornment: <InputAdornment position="end">L</InputAdornment> }}
                          inputProps={{ inputMode: 'decimal' }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={7}>
                        <TextField fullWidth size="small" label="Keterangan" value={ketValue} placeholder="—" onChange={(e) => setKet(e.target.value)} disabled={!acts.verify} InputLabelProps={{ shrink: true }} />
                      </Grid>
                    </Grid>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      Tolak: alasan wajib → kembali ke Admin untuk diperbaiki.
                    </Typography>
                    {!acts.verify && acts.reason && (
                      <Alert severity="info" sx={{ mt: 1 }}>
                        {acts.reason}
                      </Alert>
                    )}
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="flex-end" sx={{ mt: 1.5, '& .MuiButton-root': { minHeight: { xs: 44, sm: 'auto' } } }}>
                      {acts.reject && (
                        <Button variant="outlined" color="error" disabled={!!busy} onClick={() => setRejectOpen(true)}>
                          Tolak
                        </Button>
                      )}
                      {acts.verify && (
                        <Button variant="contained" color="success" disabled={!!busy} onClick={onVerify}>
                          {busy === 'verify' ? 'Memproses…' : 'Verifikasi'}
                        </Button>
                      )}
                    </Stack>
                  </Box>
                )}
              </MainCard>
            </Grid>

            <Grid item xs={12} lg={4}>
              <Stack spacing={2}>
                <PoReceiptCard summary={detail.po} canClose={canClosePo(detail.po, detail.permissions, receiptAccess)} onChanged={receiptMutate} currentId={id} />

                <MainCard title="BAST (setelah terverifikasi)" data-testid="receipt-bast-card">
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    Jumlah di BAST:
                  </Typography>
                  <RadioGroup value={dasar} onChange={(e) => setDasar(e.target.value)} aria-label="Jumlah di BAST">
                    {BAST_OPTIONS.map((o) => (
                      <FormControlLabel key={o.value} value={o.value} control={<Radio size="small" />} label={bastLabel(o, r)} />
                    ))}
                  </RadioGroup>
                  <Button fullWidth variant="contained" sx={{ mt: 1 }} disabled={!acts.bast || !!busy} onClick={onBast}>
                    {busy === 'bast' ? 'Mengunduh…' : 'Unduh BAST PDF'}
                  </Button>
                  {!acts.bast && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      Tombol nonaktif selama {r.status === 'MENUNGGU' ? 'Menunggu verifikasi' : `status ${chip.label}`}.
                    </Typography>
                  )}
                </MainCard>

                <MainCard title="Riwayat">
                  {!events.length && <Typography color="text.secondary">Belum ada riwayat.</Typography>}
                  <Stack spacing={1.5} component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    {events.map((ev, i) => {
                      const m = eventMeta(ev.aksi);
                      return (
                        <Stack key={`${ev.waktu}-${i}`} component="li" direction="row" spacing={1.5}>
                          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: DOT[m.color], mt: 0.75, flexShrink: 0 }} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="caption" color="text.secondary">
                              {formatDateTime(ev.waktu)} · {ev.user_nama || '-'}
                            </Typography>
                            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                              {m.label}
                              {ev.catatan ? `: ${ev.catatan}` : ''}
                            </Typography>
                          </Box>
                        </Stack>
                      );
                    })}
                  </Stack>
                </MainCard>
              </Stack>
            </Grid>
          </Grid>
        </Stack>
      )}

      <ActionReasonDialog
        open={cancelOpen}
        title={`Batalkan verifikasi ${r?.nomor || ''}?`}
        description={`Solar ${fmtL(r?.total_masuk)} dikeluarkan lagi dari stok tangki${acc ? ' dan jurnalnya dibalik di mkgkeu' : ''}. Penerimaan kembali menunggu verifikasi.`}
        confirmLabel="Batalkan verifikasi"
        onClose={() => setCancelOpen(false)}
        onConfirm={onCancelVerify}
      />
      <Dialog open={rejectOpen} onClose={() => busy !== 'reject' && setRejectOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Tolak penerimaan {r?.nomor}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>Alasan penolakan wajib diisi; penerimaan kembali ke Admin untuk diperbaiki.</DialogContentText>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Alasan penolakan *"
            value={alasan}
            onChange={(e) => {
              setAlasan(e.target.value);
              setAlasanError('');
            }}
            error={!!alasanError}
            helperText={alasanError || ' '}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectOpen(false)} disabled={busy === 'reject'}>
            Batal
          </Button>
          <Button variant="contained" color="error" onClick={onReject} disabled={busy === 'reject'}>
            {busy === 'reject' ? 'Memproses…' : 'Tolak'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
