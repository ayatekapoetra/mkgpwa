'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Pagination,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import { ArrowRight2, CloseCircle, InfoCircle, Refresh, TickCircle } from 'iconsax-react';

import { resolveIntegrationRejection, syncIntegrationRejections, useIntegrationRejections } from 'api/integration-rejections';
import { formatDateTime, formatMoney, formatRelative, getErrorMessage } from './presentation';

const STATUS_TABS = [
  { value: 'OPEN', label: 'Belum ditangani' },
  { value: 'RESOLVED', label: 'Sudah ditangani' }
];

function RejectionCard({ row, canManage, onResolve }) {
  const g = row.guidance || {};
  const doc = g.document;
  return (
    <Card variant="outlined" sx={{ borderLeft: 4, borderLeftColor: row.review_status === 'RESOLVED' ? 'success.main' : 'error.main' }}>
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ sm: 'center' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <CloseCircle size={20} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{g.title || `Jurnal ${row.event_label} ditolak akuntan`}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip size="small" color="error" label="Ditolak akuntan" />
              <Chip size="small" variant="outlined" label={row.event_label || row.event_type} />
              {row.company_code && <Chip size="small" variant="outlined" label={row.company_code} />}
            </Stack>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Jurnal <b>{row.keu_journal_no || row.keu_journal_id}</b>
            {' · '}{formatMoney(row.amount)}{' · '}ditolak oleh <b>{row.actor || '-'}</b>{' · '}
            <span title={formatDateTime(row.changed_at)}>{formatRelative(row.changed_at)}</span>
          </Typography>

          {row.reason && (
            <Alert severity="error" icon={false}>
              <Typography variant="body2"><b>Alasan penolakan:</b> {row.reason}</Typography>
            </Alert>
          )}

          {g.explanation && <Typography variant="body2">{g.explanation}</Typography>}

          {doc?.link && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip size="small" variant="outlined" clickable component={Link} href={doc.link} label={`${doc.type} ${doc.code || doc.id}`} />
            </Stack>
          )}

          {Array.isArray(g.steps) && g.steps.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Cara menindaklanjuti di mkgapp</Typography>
              <Box component="ol" sx={{ m: 0, pl: 3 }}>
                {g.steps.map((s, i) => (
                  <Box component="li" key={i} sx={{ mb: 0.75 }}>
                    <Typography variant="body2" component="span">{s.text}</Typography>
                    {s.link && (
                      <Button size="small" component={Link} href={s.link} endIcon={<ArrowRight2 size={14} />} sx={{ ml: 1, py: 0 }}>
                        {s.link_label || 'Buka'}
                      </Button>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {row.review_status === 'RESOLVED' ? (
            <Alert severity="success" icon={<TickCircle size={18} />}>
              Ditangani oleh <b>{row.resolved_by_name || '-'}</b> · {formatDateTime(row.resolved_at)} — {row.resolution_note}
            </Alert>
          ) : (
            canManage && (
              <>
                <Divider />
                <Stack direction="row" justifyContent="flex-end">
                  <Button variant="outlined" color="success" startIcon={<TickCircle size={16} />} onClick={() => onResolve(row)}>
                    Tandai selesai
                  </Button>
                </Stack>
              </>
            )
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function ResolveDialog({ row, onClose, onDone }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!note.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await resolveIntegrationRejection(row.id, note.trim());
      setNote('');
      onDone();
    } catch (e) {
      setError(getErrorMessage(e, 'Gagal menandai selesai'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(row)} onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
      <DialogTitle>Tandai jurnal ditolak sudah ditangani</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <TextField
            label="Catatan penanganan"
            placeholder="Mis. faktur di-rollback dan dibuat ulang dengan nilai yang benar"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            multiline
            minRows={3}
            inputProps={{ maxLength: 2000 }}
            required
            autoFocus
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>Batal</Button>
        <Button variant="contained" color="success" onClick={submit} disabled={busy || !note.trim()}>Simpan</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function RejectionPanel() {
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState(null);
  const { rejections, meta, counts, canManage, rejectionsLoading, rejectionsRefreshing, rejectionsError, refreshRejections } =
    useIntegrationRejections({ status, page });
  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.per_page || 25)));

  const sync = async () => {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await syncIntegrationRejections();
      const inserted = res?.rows?.inserted || 0;
      setMessage({ severity: 'success', text: inserted ? `${inserted} perubahan status jurnal ditarik dari akuntansi.` : 'Tidak ada perubahan status jurnal baru.' });
      await refreshRejections();
    } catch (e) {
      setMessage({ severity: 'error', text: getErrorMessage(e, 'Gagal sinkron dengan akuntansi') });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={<InfoCircle size={18} />}>
        Jurnal dari mkgapp yang <b>ditolak akuntan di mkgkeu</b> saat masih berstatus <b>Disetujui</b> (belum di-post). Jurnal yang ditolak tidak pernah masuk buku
        besar, sehingga dokumen sumbernya perlu diperbaiki atau dibatalkan di mkgapp mengikuti langkah di setiap kartu. Pembayaran yang
        jurnalnya ditolak sudah boleh di-rollback. Data ditarik otomatis berkala dari akuntansi.
      </Alert>

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
        <Tabs value={status} onChange={(_, v) => { setStatus(v); setPage(1); }}>
          {STATUS_TABS.map((t) => (
            <Tab key={t.value} value={t.value} label={`${t.label} (${(counts[t.value] || 0).toLocaleString('id-ID')})`} />
          ))}
        </Tabs>
        {canManage && (
          <Button variant="outlined" startIcon={<Refresh size={16} />} onClick={sync} disabled={syncing}>
            {syncing ? 'Menyinkronkan…' : 'Sinkron sekarang'}
          </Button>
        )}
      </Stack>

      {(rejectionsRefreshing || syncing) && <LinearProgress />}
      {message && <Alert severity={message.severity} onClose={() => setMessage(null)}>{message.text}</Alert>}
      {rejectionsError && <Alert severity="error">{getErrorMessage(rejectionsError, 'Gagal memuat data jurnal ditolak')}</Alert>}

      {rejectionsLoading ? (
        <Stack spacing={2}>{[0, 1].map((i) => <Skeleton key={i} variant="rounded" height={180} />)}</Stack>
      ) : rejections.length === 0 ? (
        <Card variant="outlined">
          <CardContent>
            <Stack alignItems="center" spacing={1} sx={{ py: 3 }}>
              <TickCircle size={32} />
              <Typography color="text.secondary">
                {status === 'OPEN' ? 'Tidak ada jurnal ditolak yang perlu ditangani.' : 'Belum ada jurnal ditolak yang ditangani.'}
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {rejections.map((row) => <RejectionCard key={row.id} row={row} canManage={canManage} onResolve={setResolving} />)}
        </Stack>
      )}

      {totalPages > 1 && (
        <Stack alignItems="center">
          <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} />
        </Stack>
      )}

      {resolving && (
        <ResolveDialog row={resolving} onClose={() => setResolving(null)} onDone={() => { setResolving(null); refreshRejections(); }} />
      )}
    </Stack>
  );
}
