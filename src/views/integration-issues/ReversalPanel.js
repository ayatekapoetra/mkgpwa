'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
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
import { ArrowDown2, ArrowRight2, Danger, InfoCircle, Refresh, TickCircle, Warning2 } from 'iconsax-react';

import { resolveIntegrationReversal, syncIntegrationReversals, useIntegrationReversals } from 'api/integration-reversals';
import { formatDateTime, formatMoney, formatRelative, getErrorMessage } from './presentation';

const SEVERITY = {
  CRITICAL: { label: 'Kritis', color: 'error', icon: Danger },
  ACTION_REQUIRED: { label: 'Perlu tindakan', color: 'warning', icon: Warning2 },
  INFO: { label: 'Sudah selaras', color: 'success', icon: InfoCircle }
};

const STATUS_TABS = [
  { value: 'OPEN', label: 'Belum ditangani' },
  { value: 'RESOLVED', label: 'Sudah ditangani' }
];

function DocumentLinks({ document }) {
  if (!document) return null;
  const links = [];
  if (document.link) links.push({ href: document.link, label: `${document.type} ${document.code || document.id}` });
  if (document.po) links.push({ href: document.po.link, label: `PO ${document.po.code || document.po.id} (${document.po.status || '-'})` });
  (document.pending_payments || []).forEach((p) => links.push({ href: p.link, label: `Pembayaran pending ${p.code}` }));
  (document.invoices || []).forEach((i) => links.push({ href: i.link, label: `Faktur ${i.code}` }));
  if (!links.length) return null;
  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
      {links.map((l) => (
        <Chip key={l.href + l.label} size="small" variant="outlined" clickable component={Link} href={l.href} label={l.label} />
      ))}
      {document.creator && <Chip size="small" variant="outlined" label={`Pembuat: ${document.creator}`} />}
      {(document.posted_payments || []).length > 0 && (
        <Chip size="small" color="error" variant="outlined" label={`Pembayaran terposting: ${document.posted_payments.join(', ')}`} />
      )}
    </Stack>
  );
}

const TONE_COLOR = { ok: 'success.main', warn: 'warning.main', bad: 'error.main', info: 'text.secondary' };

// Fakta terverifikasi dari data mkgapp saat ini (faktur, pengganti, pembayaran, status jurnal di outbox).
function FactList({ facts }) {
  if (!Array.isArray(facts) || !facts.length) return null;
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Kondisi saat ini di mkgapp</Typography>
      <Stack spacing={0.5}>
        {facts.map((f, i) => (
          <Stack key={i} direction="row" spacing={1} alignItems="flex-start">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: TONE_COLOR[f.tone] || TONE_COLOR.info, mt: '7px', flexShrink: 0 }} />
            <Typography variant="body2">
              {f.link ? (
                <Box component={Link} href={f.link} sx={{ fontWeight: 600, color: 'primary.main', textDecoration: 'none' }}>{f.label}</Box>
              ) : (
                <Box component="span" sx={{ fontWeight: 600 }}>{f.label}</Box>
              )}
              : {f.value}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

// Seluruh skenario playbook (PO & Pengajuan Dana); skenario yang cocok dengan kondisi saat ini ditandai.
function ScenarioGuide({ scenarios }) {
  if (!Array.isArray(scenarios) || !scenarios.length) return null;
  return (
    <Accordion disableGutters elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, '&:before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<ArrowDown2 size={16} />}>
        <Typography variant="subtitle2">Panduan semua skenario ({scenarios.length})</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={1.5}>
          {scenarios.map((s) => (
            <Box key={s.key} sx={{ p: 1.5, borderRadius: 1, border: '1px solid', borderColor: s.applies ? 'primary.main' : 'divider', bgcolor: s.applies ? 'action.hover' : 'transparent' }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{s.title}</Typography>
                {s.applies && <Chip size="small" color="primary" label="Kasus ini" sx={{ height: 20, fontSize: 11 }} />}
              </Stack>
              <Box component="ol" sx={{ m: 0, pl: 3 }}>
                {s.steps.map((t, i) => (
                  <Box component="li" key={i}><Typography variant="body2">{t}</Typography></Box>
                ))}
              </Box>
            </Box>
          ))}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}

function ReversalCard({ row, canManage, onResolve }) {
  const g = row.guidance || {};
  const sev = SEVERITY[g.severity] || SEVERITY.ACTION_REQUIRED;
  const Icon = sev.icon;
  return (
    <Card variant="outlined" sx={{ borderLeft: 4, borderLeftColor: `${sev.color}.main` }}>
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ sm: 'center' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Icon size={20} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{g.title || `Jurnal ${row.event_label} di-reverse`}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip size="small" color={sev.color} label={sev.label} />
              <Chip size="small" variant="outlined" label={row.event_label || row.event_type} />
              {row.company_code && <Chip size="small" variant="outlined" label={row.company_code} />}
            </Stack>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Jurnal <b>{row.keu_journal_no || row.keu_journal_id}</b> → pembalik <b>{row.keu_reversal_journal_no || row.keu_reversal_journal_id}</b>
            {' · '}{formatMoney(row.amount)}{' · '}oleh <b>{row.reversed_by || '-'}</b>{' · '}
            <span title={formatDateTime(row.reversed_at)}>{formatRelative(row.reversed_at)}</span>
          </Typography>

          {g.explanation && <Alert severity={sev.color === 'success' ? 'success' : sev.color} icon={false} sx={{ '& .MuiAlert-message': { width: '100%' } }}>{g.explanation}</Alert>}

          <DocumentLinks document={g.document} />

          <FactList facts={g.facts} />

          {Array.isArray(g.steps) && g.steps.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Cara memperbaiki data di mkgapp</Typography>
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

          <ScenarioGuide scenarios={g.scenarios} />

          {row.status === 'RESOLVED' ? (
            <Alert severity="success" icon={<TickCircle size={18} />}>
              Ditangani oleh <b>{row.resolved_by_name || '-'}</b> · {formatDateTime(row.resolved_at)} — {row.resolution_note}
            </Alert>
          ) : (
            canManage && (
              <>
                <Divider />
                <Stack direction="row" justifyContent="flex-end">
                  <Button variant={g.aligned ? 'contained' : 'outlined'} color="success" startIcon={<TickCircle size={16} />} onClick={() => onResolve(row)}>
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
  const aligned = Boolean(row?.guidance?.aligned);

  const submit = async () => {
    if (!note.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await resolveIntegrationReversal(row.id, note.trim());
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
      <DialogTitle>Tandai reverse jurnal sudah ditangani</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {!aligned && (
            <Alert severity="warning">
              Data mkgapp terdeteksi <b>belum selaras</b> dengan reverse jurnal ini. Pastikan langkah perbaikan sudah dijalankan, atau jelaskan alasannya di catatan.
            </Alert>
          )}
          <TextField
            label="Catatan penanganan"
            placeholder="Mis. faktur sudah di-rollback oleh gheby, PO dikembalikan ke open"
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

export default function ReversalPanel() {
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState(null);
  const { reversals, meta, counts, canManage, reversalsLoading, reversalsRefreshing, reversalsError, refreshReversals } = useIntegrationReversals({ status, page });
  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.per_page || 25)));

  const sync = async () => {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await syncIntegrationReversals();
      const inserted = res?.rows?.inserted || 0;
      setMessage({ severity: 'success', text: inserted ? `${inserted} reverse jurnal baru ditarik dari akuntansi.` : 'Tidak ada reverse jurnal baru.' });
      await refreshReversals();
    } catch (e) {
      setMessage({ severity: 'error', text: getErrorMessage(e, 'Gagal sinkron dengan akuntansi') });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={<InfoCircle size={18} />}>
        Jurnal hasil integrasi mkgapp yang <b>di-reverse manual oleh akuntan di mkgkeu</b>. mkgkeu tidak mengubah data mkgapp, sehingga dokumen
        sumber (faktur/pembayaran) perlu diselaraskan mengikuti langkah di setiap kartu. Data ditarik otomatis berkala dari akuntansi.
        Jurnal Pengajuan Dana (pengakuan/pembayaran beban PD) tidak dapat di-reverse di mkgkeu; koreksinya melalui jurnal penyesuaian oleh akuntan.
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

      {(reversalsRefreshing || syncing) && <LinearProgress />}
      {message && <Alert severity={message.severity} onClose={() => setMessage(null)}>{message.text}</Alert>}
      {reversalsError && <Alert severity="error">{getErrorMessage(reversalsError, 'Gagal memuat data reverse jurnal')}</Alert>}

      {reversalsLoading ? (
        <Stack spacing={2}>{[0, 1].map((i) => <Skeleton key={i} variant="rounded" height={180} />)}</Stack>
      ) : reversals.length === 0 ? (
        <Card variant="outlined">
          <CardContent>
            <Stack alignItems="center" spacing={1} sx={{ py: 3 }}>
              <TickCircle size={32} />
              <Typography color="text.secondary">
                {status === 'OPEN' ? 'Tidak ada reverse jurnal yang perlu ditangani.' : 'Belum ada reverse jurnal yang ditangani.'}
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {reversals.map((row) => <ReversalCard key={row.id} row={row} canManage={canManage} onResolve={setResolving} />)}
        </Stack>
      )}

      {totalPages > 1 && (
        <Stack alignItems="center">
          <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} />
        </Stack>
      )}

      {resolving && (
        <ResolveDialog row={resolving} onClose={() => setResolving(null)} onDone={() => { setResolving(null); refreshReversals(); }} />
      )}
    </Stack>
  );
}
