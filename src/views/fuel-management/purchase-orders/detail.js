'use client';

import { useState } from 'react';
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
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { openNotification } from 'api/notification';
import { approvePo, downloadPoPdf, errorMessage, fetchPoAttachmentBlob, rejectPo, submitPo, useReceiptAccess, usePoAttachments, usePoDetail, usePoReceipts } from 'api/fuel-management';
import PoReceiptCard from '../receipts/PoReceiptCard';
import { canClosePo, normalizePoDetailSummary, normalizeReceiptRows } from '../receipts/utils';
import { AttachmentCard } from './PoAttachments';
import { normalizeAttachmentList } from './attachments';
import { compareVersions, detailActions, eventMeta, formatDate, formatDateTime, formatMoney2, formatNumber, formatRp, poPeriodLabel, rincianRows, sortEvents, statusChip } from './utils';
import { saveBlob } from './download';

const FAB_SAFE_PX = 80;
const LIST_PATH = '/fuel-management/purchase-orders';
const notify = (color, message) => openNotification({ open: true, title: color, message, alert: { color } });
const DOT = { grey: 'grey.500', info: 'info.main', success: 'success.main', error: 'error.main', warning: 'warning.main' };

function Row({ label, children, changed }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: 150, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: changed ? 700 : 400, color: changed ? 'warning.main' : undefined, minWidth: 0, overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Stack>
  );
}

// Nilai + "(sebelumnya …)" bila berubah dibanding versi disetujui.
const withOld = (value, diff) => (diff ? `${value} (sebelumnya ${diff.old})` : value);

export default function PurchaseOrderDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { detail, detailLoading, detailError, detailMutate } = usePoDetail(id);
  const [busy, setBusy] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [alasanError, setAlasanError] = useState('');
  const [confirmApprove, setConfirmApprove] = useState(false);
  const { attData, attLoading, attError } = usePoAttachments(id);
  const [attBusy, setAttBusy] = useState(null);
  const att = normalizeAttachmentList(attData);

  const po = detail?.po;
  // FUEL-004: kartu Penerimaan (hanya PO yang sudah disetujui).
  const { receiptAccess } = useReceiptAccess();
  const { poReceiptsRaw, poReceiptsMutate } = usePoReceipts(po && String(po.status).toUpperCase() === 'DISETUJUI' ? id : null);
  const recvSummary = po && poReceiptsRaw ? normalizePoDetailSummary({ ...po, id: po.id ?? id }, detail?.penerimaan, normalizeReceiptRows(poReceiptsRaw?.rows)) : null;
  const approved = detail?.approved_version || null;
  const pending = po && String(po.status).toUpperCase() === 'MENUNGGU' && Number(po.revisi_ke) > 0;
  const diff = pending && approved ? compareVersions(po, approved.snapshot || {}) : {};
  const acts = detailActions(detail?.permissions, po);
  const chip = po ? statusChip(po.status, po.revisi_ke, { long: true }) : null;
  const events = sortEvents(detail?.events || []);

  const run = async (name, fn, okMsg) => {
    setBusy(name);
    try {
      await fn();
      notify('success', okMsg);
      await detailMutate();
      return true;
    } catch (err) {
      notify('error', errorMessage(err, 'Aksi gagal'));
      detailMutate();
      return false;
    } finally {
      setBusy('');
    }
  };

  const onPdf = async () => {
    setBusy('pdf');
    try {
      const { blob, filename } = await downloadPoPdf(id, po?.nomor);
      saveBlob(blob, filename);
      detailMutate();
    } catch (err) {
      notify('error', errorMessage(err, 'Gagal mengunduh PDF'));
    } finally {
      setBusy('');
    }
  };

  const openAtt = async (a, download) => {
    setAttBusy(a.id);
    const win = download ? null : window.open('', '_blank'); // tab dibuka sinkron agar tidak diblokir popup-blocker
    try {
      const blob = await fetchPoAttachmentBlob(id, a.id, { download });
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

  const onReject = async () => {
    if (!alasan.trim()) {
      setAlasanError('Alasan penolakan wajib diisi');
      return;
    }
    const ok = await run('reject', () => rejectPo(id, alasan.trim()), 'PO ditolak.');
    if (ok) {
      setRejectOpen(false);
      setAlasan('');
    }
  };

  const onApprove = async () => {
    const ok = await run('approve', () => approvePo(id), 'PO disetujui.');
    if (ok) setConfirmApprove(false);
  };

  const rows = po ? rincianRows(po.komponen || po, po.snapshot_profil) : [];

  return (
    <Box sx={{ pr: { xs: 0, md: `${FAB_SAFE_PX}px` } }}>
      {detailLoading && <LinearProgress sx={{ mb: 2 }} />}
      {detailError && !detailLoading && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => detailMutate()}>Coba lagi</Button>}>
          {errorMessage(detailError, 'Gagal memuat PO')}
        </Alert>
      )}
      {po && (
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
            <Typography variant="h4" component="h1">
              PO {po.nomor || '(draft, belum bernomor)'}
            </Typography>
            <Chip color={chip.color} label={chip.label} variant="light" />
          </Stack>

          {/* FUEL-003: kartu lampiran tampil di atas tombol aksi (Setujui/Tolak), juga untuk penyetuju */}
          <AttachmentCard
            active={att.active}
            history={att.history}
            loading={attLoading}
            error={attError ? errorMessage(attError, 'Gagal memuat lampiran') : ''}
            busyId={attBusy}
            onView={(a) => openAtt(a, false)}
            onDownload={(a) => openAtt(a, true)}
          />

          <Stack direction="row" justifyContent="flex-end">
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button onClick={() => router.push(LIST_PATH)}>Kembali</Button>
              {(acts.edit || acts.revise) && (
                <Button variant="outlined" color="secondary" onClick={() => router.push(`${LIST_PATH}/${id}/edit`)}>
                  {acts.editLabel}
                </Button>
              )}
              {acts.submit && (
                <Button variant="contained" disabled={!!busy} onClick={() => run('submit', () => submitPo(id), 'PO diajukan untuk persetujuan.')}>
                  {busy === 'submit' ? 'Memproses…' : 'Ajukan'}
                </Button>
              )}
              {acts.approve && (
                <Button variant="contained" color="success" disabled={!!busy} onClick={() => setConfirmApprove(true)}>
                  Setujui
                </Button>
              )}
              {acts.reject && (
                <Button variant="outlined" color="error" disabled={!!busy} onClick={() => setRejectOpen(true)}>
                  Tolak
                </Button>
              )}
            </Stack>
          </Stack>

          {acts.reason && (acts.approve === false || acts.reject === false) && String(po.status).toUpperCase() === 'MENUNGGU' && (
            <Alert severity="info">{acts.reason}</Alert>
          )}
          {String(po.status).toUpperCase() === 'DITOLAK' && po.alasan_tolak && (
            <Alert severity="error">Ditolak: {po.alasan_tolak}</Alert>
          )}

          {recvSummary && (
            <PoReceiptCard
              title="Penerimaan"
              summary={recvSummary}
              canClose={canClosePo(recvSummary, null, receiptAccess)}
              onChanged={async () => {
                await poReceiptsMutate();
                await detailMutate();
              }}
              showFootnote={false}
            />
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} lg={8}>
              <MainCard>
                <Row label="Tanggal PO">{formatDate(po.tanggal_po)}</Row>
                <Row label="Supplier">{po.pemasok_nama || '-'}</Row>
                <Row label="Barang">{po.nama_barang || '-'}</Row>
                <Row label="Qty" changed={!!diff.qty_liter}>
                  {withOld(`${formatNumber(po.qty_liter, 2)} L`, diff.qty_liter)}
                </Row>
                <Row label="Tanggal kirim" changed={!!diff.tanggal_kirim}>
                  {withOld(formatDate(po.tanggal_kirim), diff.tanggal_kirim)}
                </Row>
                <Row label="Alamat kirim">{po.alamat_snapshot || po.alamat_kirim || '-'}</Row>
                <Row label="Periode harga">{poPeriodLabel(po)}</Row>
                <Row label="Harga dasar" changed={!!diff.harga_dasar}>
                  {withOld(formatMoney2(po.harga_dasar), diff.harga_dasar)}
                </Row>
                <Row label="OAT" changed={!!diff.oat}>
                  {withOld(formatMoney2(po.oat), diff.oat)}
                </Row>
                <Row label="Harga satuan / L" changed={!!diff.total_per_liter}>
                  {withOld(formatMoney2(po.total_per_liter), diff.total_per_liter)}
                </Row>
                <Row label="Total" changed={!!diff.total}>
                  <b>{withOld(formatRp(po.total, 0), diff.total)}</b>
                </Row>
                <Row label="TOP">{Number(po.top_hari) > 0 ? `Tempo ${formatNumber(po.top_hari, 0)} hari` : 'Cash'}</Row>
                {po.catatan && <Row label="Catatan">{po.catatan}</Row>}
                <Row label="Dibuat oleh">
                  {po.createdby_nama || '-'} · {formatDateTime(po.created_at)}
                </Row>
                {po.approved_by_nama && (
                  <Row label="Disetujui oleh">
                    {po.approved_by_nama} · {formatDateTime(po.approved_at)}
                  </Row>
                )}
                {pending && po.alasan_revisi && <Row label="Alasan revisi">{po.alasan_revisi}</Row>}

                <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
                  Rincian harga per liter
                </Typography>
                <Box sx={{ maxWidth: 420 }}>
                  {rows.map((r) => (
                    <Stack key={r.key} direction="row" justifyContent="space-between" sx={{ py: 0.25 }}>
                      <Typography variant="body2">{r.label}</Typography>
                      <Typography variant="body2">{r.value === null ? '-' : formatMoney2(r.value)}</Typography>
                    </Stack>
                  ))}
                </Box>
              </MainCard>
            </Grid>
            <Grid item xs={12} lg={4}>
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
                {pending && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                    Selama revisi menunggu persetujuan, PDF yang bisa dicetak = versi terakhir yang disetujui (Rev. {approved?.revisi_ke ?? 0}).
                  </Typography>
                )}
                {acts.pdf && (
                  <Button fullWidth variant="outlined" sx={{ mt: 2 }} disabled={!!busy} onClick={onPdf}>
                    {busy === 'pdf' ? 'Mengunduh…' : acts.pdfLabel}
                  </Button>
                )}
              </MainCard>
            </Grid>
          </Grid>
        </Stack>
      )}

      <Dialog open={rejectOpen} onClose={() => busy !== 'reject' && setRejectOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Tolak PO {po?.nomor}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>Alasan penolakan wajib diisi dan akan tampil di riwayat.</DialogContentText>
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
            {busy === 'reject' ? 'Memproses…' : 'Tolak PO'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmApprove} onClose={() => busy !== 'approve' && setConfirmApprove(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Setujui PO?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {po ? `PO ${po.nomor} — ${formatRp(po.total, 0)} akan disetujui${Number(po.revisi_ke) > 0 ? ` (Rev. ${po.revisi_ke})` : ''}.` : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmApprove(false)} disabled={busy === 'approve'}>
            Batal
          </Button>
          <Button variant="contained" color="success" onClick={onApprove} disabled={busy === 'approve'} autoFocus>
            {busy === 'approve' ? 'Memproses…' : 'Ya, setujui'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
