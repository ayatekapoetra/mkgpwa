'use client';

import { Fragment, useMemo, useState } from 'react';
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
  Divider,
  Grid,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import {
  ArrowDown2,
  ArrowLeft,
  Code1,
  Copy,
  Danger,
  DocumentText,
  Link2,
  Refresh,
  RepeatCircle,
  Send2,
  TickCircle,
  Timer1,
  UserTick
} from 'iconsax-react';

import { openNotification } from 'api/notification';
import { useIntegrationIssue } from 'api/integration-issues';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import { APP_DEFAULT_PATH } from 'config';
import OutboxActionDialog from './OutboxActionDialog';
import { formatDateTime, formatMoney, formatRelative, getErrorMessage, parseDate, SEVERITY_PRESENTATION, STATUS_PRESENTATION } from './presentation';

const HERO_BACKGROUND = {
  DELIVERED: 'linear-gradient(130deg, #052e16, #166534 60%, #0f766e)',
  DEAD_LETTER: 'linear-gradient(130deg, #450a0a, #991b1b 62%, #c2410c)',
  BLOCKED_MAPPING: 'linear-gradient(130deg, #431407, #9a3412 60%, #b45309)',
  FAILED: 'linear-gradient(130deg, #422006, #a16207 60%, #b45309)'
};

function Meta({ label, value, mono }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={650} sx={{ overflowWrap: 'anywhere', fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined, fontSize: mono ? 12.5 : undefined }}>
        {value === 0 ? 0 : value || '-'}
      </Typography>
    </Box>
  );
}

function TimelineItem({ icon, tone = 'primary', title, time, children, last }) {
  return (
    <Stack direction="row" spacing={1.75} sx={{ position: 'relative', pb: last ? 0 : 2.5 }}>
      {!last && <Box sx={{ position: 'absolute', left: 15, top: 34, bottom: 0, width: 2, bgcolor: 'divider' }} />}
      <Box sx={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: `${tone}.lighter`, color: `${tone}.main` }}>{icon}</Box>
      <Box sx={{ minWidth: 0, pt: 0.25 }}>
        <Typography variant="body2" fontWeight={700}>{title}</Typography>
        {time && <Tooltip title={formatDateTime(time)}><Typography variant="caption" color="text.secondary">{formatDateTime(time)} · {formatRelative(time)}</Typography></Tooltip>}
        {children && <Box sx={{ mt: 0.5 }}>{children}</Box>}
      </Box>
    </Stack>
  );
}

function buildTimeline(issue) {
  const items = [{ key: 'created', time: issue.created_at, icon: <DocumentText size={16} />, tone: 'primary', title: 'Event dibuat di OPS' }];
  (issue.history || []).forEach((entry) => {
    const dispatch = String(entry.reason || '').startsWith('[KIRIM SEKARANG]');
    items.push({
      key: `h-${entry.id}`,
      time: entry.created_at,
      icon: dispatch ? <Send2 size={16} /> : <RepeatCircle size={16} />,
      tone: dispatch ? 'primary' : 'warning',
      title: `${dispatch ? 'Kirim sekarang' : 'Kirim ulang'} oleh ${entry.actor?.username || `user #${entry.actor?.id || '-'}`}`,
      body: (
        <>
          <Chip size="small" variant="outlined" label={`dari ${STATUS_PRESENTATION[entry.from_status]?.label || entry.from_status}`} sx={{ height: 20, fontSize: 11, mb: 0.5 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {String(entry.reason || '').replace(/^\[KIRIM SEKARANG\]\s*/, '').split('\n[upgrade]')[0]}
          </Typography>
        </>
      )
    });
  });
  if (issue.last_attempt_at) {
    const ok = issue.status === 'DELIVERED';
    items.push({
      key: 'attempt',
      time: issue.last_attempt_at,
      icon: ok ? <TickCircle size={16} /> : <Danger size={16} />,
      tone: ok ? 'success' : issue.status === 'DEAD_LETTER' ? 'error' : 'warning',
      title: ok ? 'Diterima Accounting' : `Percobaan ke-${issue.attempts?.count || 0} gagal${issue.last_http_status ? ` (HTTP ${issue.last_http_status})` : ''}`,
      body: !ok && issue.error_message ? <Typography variant="caption" color="error.main" sx={{ overflowWrap: 'anywhere' }}>{issue.error_message}</Typography> : null
    });
  }
  items.sort((a, b) => (parseDate(a.time)?.getTime() || 0) - (parseDate(b.time)?.getTime() || 0));
  if (['PENDING', 'FAILED'].includes(issue.status) && issue.retry?.next_attempt_at) {
    items.push({ key: 'next', time: issue.retry.next_attempt_at, icon: <Timer1 size={16} />, tone: 'info', title: 'Jadwal kirim berikutnya' });
  }
  if (issue.status === 'PROCESSING') items.push({ key: 'processing', icon: <Timer1 size={16} />, tone: 'info', title: 'Sedang dikirim…' });
  return items;
}

export default function IntegrationIssueDetailScreen({ issueId }) {
  const [dialog, setDialog] = useState({ open: false, mode: 'dispatch' });
  const { issue, permissions, issueLoading, issueRefreshing, issueError, refreshIssue } = useIntegrationIssue(issueId, { live: !dialog.open });
  const timeline = useMemo(() => (issue ? buildTimeline(issue) : []), [issue]);
  const payloadText = useMemo(() => (issue?.payload_preview ? JSON.stringify(issue.payload_preview, null, 2) : ''), [issue]);

  const breadcrumbs = [
    { title: 'Home', to: APP_DEFAULT_PATH },
    { title: 'Outbox Integrasi', to: '/integration-issues' },
    { title: issue?.document?.number || `#${issueId}` }
  ];

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payloadText);
      openNotification({ open: true, title: 'Disalin', message: 'Payload disalin ke clipboard', alert: { color: 'success' } });
    } catch {
      openNotification({ open: true, title: 'Gagal', message: 'Clipboard tidak tersedia', alert: { color: 'error' } });
    }
  };

  if (issueLoading) {
    return <Stack spacing={2}><Skeleton variant="rounded" height={180} /><Skeleton variant="rounded" height={360} /></Stack>;
  }

  if (issueError || !issue) {
    return (
      <Fragment>
        <Breadcrumbs custom heading="Detail Outbox" links={breadcrumbs} />
        <MainCard>
          <Alert severity="info">{getErrorMessage(issueError, 'Data outbox tidak ditemukan.')}</Alert>
          <Button component={Link} href="/integration-issues" sx={{ mt: 2 }} startIcon={<ArrowLeft size={18} />}>Kembali ke daftar</Button>
        </MainCard>
      </Fragment>
    );
  }

  const severity = SEVERITY_PRESENTATION[issue.severity] || { label: issue.severity, color: 'default' };
  const status = STATUS_PRESENTATION[issue.status] || { label: issue.status, color: 'default' };
  const canDispatch = permissions.can_requeue && issue.retry?.dispatch_allowed;
  const canRequeue = permissions.can_requeue && issue.retry?.requeue_allowed;
  const steps = issue.resolution_steps || [];

  return (
    <Fragment>
      <Breadcrumbs custom heading="Detail Outbox" links={breadcrumbs} />

      <Box
        sx={{
          mt: 1,
          mb: 3,
          p: { xs: 2.5, md: 4 },
          borderRadius: 3,
          color: 'common.white',
          background: HERO_BACKGROUND[issue.status] || 'linear-gradient(130deg, #0b1437, #1e3a8a 60%, #0f766e)',
          position: 'relative',
          overflow: 'hidden',
          '&:after': { content: '""', position: 'absolute', width: 280, height: 280, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.06)', top: -160, right: -60 }
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.5 }}>
              <Chip label={status.label} color={status.color} size="small" sx={{ fontWeight: 700 }} />
              <Chip label={severity.label} size="small" sx={{ bgcolor: 'rgba(255,255,255,.16)', color: 'inherit' }} />
              <Chip label={`Outbox #${issue.id}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,.16)', color: 'inherit' }} />
              <Chip label={issue.event?.label} size="small" sx={{ bgcolor: 'rgba(255,255,255,.16)', color: 'inherit' }} />
            </Stack>
            <Typography variant="h2" color="inherit" sx={{ overflowWrap: 'anywhere' }}>{issue.document?.number || issue.document?.request_code || issue.title}</Typography>
            <Typography sx={{ mt: 1, opacity: 0.85, maxWidth: 760 }}>{issue.title} — {issue.summary}</Typography>
            <Stack direction="row" spacing={4} sx={{ mt: 2.5 }} flexWrap="wrap" useFlexGap>
              <Box><Typography variant="caption" sx={{ opacity: 0.7 }}>Nilai</Typography><Typography variant="h4" color="inherit">{formatMoney(issue.amount, issue.currency)}</Typography></Box>
              <Box><Typography variant="caption" sx={{ opacity: 0.7 }}>Company</Typography><Typography variant="h4" color="inherit">{issue.organization?.company_code || '-'}</Typography></Box>
              <Box><Typography variant="caption" sx={{ opacity: 0.7 }}>Percobaan</Typography><Typography variant="h4" color="inherit">{issue.attempts?.count || 0} / {issue.attempts?.max || 0}</Typography></Box>
            </Stack>
          </Box>
          <Stack direction="row" alignItems="flex-start" gap={1} flexWrap="wrap">
            <Button variant="outlined" color="inherit" disabled={issueRefreshing} onClick={() => refreshIssue()} startIcon={<Refresh size={18} />}>Refresh</Button>
            {canDispatch && (
              <Button variant="contained" onClick={() => setDialog({ open: true, mode: 'dispatch' })} startIcon={<Send2 size={18} />} sx={{ bgcolor: 'common.white', color: 'primary.dark', '&:hover': { bgcolor: 'grey.100' } }}>
                Kirim sekarang
              </Button>
            )}
            {canRequeue && <Button variant="contained" color="warning" onClick={() => setDialog({ open: true, mode: 'requeue' })} startIcon={<RepeatCircle size={18} />}>Kirim ulang</Button>}
          </Stack>
        </Stack>
      </Box>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Stack spacing={2.5}>
            <MainCard title="Apa yang terjadi?">
              <Stack spacing={2}>
                {issue.error_message && (
                  <Alert severity={issue.status === 'DEAD_LETTER' ? 'error' : 'warning'} variant="outlined" icon={<Danger size={20} />}>
                    <Typography variant="body2" fontWeight={700}>Pesan dari Accounting</Typography>
                    <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{issue.error_message}</Typography>
                  </Alert>
                )}
                <Box><Typography variant="subtitle1" fontWeight={700}>Penjelasan</Typography><Typography color="text.secondary" sx={{ mt: 0.5 }}>{issue.explanation}</Typography></Box>
                <Divider />
                <Box><Typography variant="subtitle1" fontWeight={700}>Dampak</Typography><Typography color="text.secondary" sx={{ mt: 0.5 }}>{issue.impact}</Typography></Box>
              </Stack>
            </MainCard>

            {steps.length > 0 && (
              <MainCard title="Langkah penyelesaian">
                <Stack spacing={0}>
                  {steps.map((step, index) => (
                    <Stack key={`${step.title}-${index}`} direction="row" spacing={2} sx={{ position: 'relative', pb: index === steps.length - 1 ? 0 : 3 }}>
                      {index < steps.length - 1 && <Box sx={{ position: 'absolute', left: 17, top: 36, bottom: 0, width: 2, bgcolor: 'divider' }} />}
                      <Box sx={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: step.action_type === 'OPEN_MAPPING' ? 'warning.lighter' : 'primary.lighter', color: step.action_type === 'OPEN_MAPPING' ? 'warning.main' : 'primary.main', fontWeight: 800 }}>{index + 1}</Box>
                      <Box sx={{ pt: 0.25, flex: 1 }}>
                        <Typography fontWeight={700}>{step.title}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{step.description}</Typography>
                        {step.action_type === 'OPEN_MAPPING' && step.action_url && permissions.can_open_mapping && <Button component={Link} href={step.action_url} size="small" sx={{ mt: 1 }} startIcon={<Link2 size={16} />}>Buka mapping</Button>}
                        {step.action_type === 'REQUEUE' && canRequeue && <Button size="small" color="warning" sx={{ mt: 1 }} startIcon={<RepeatCircle size={16} />} onClick={() => setDialog({ open: true, mode: 'requeue' })}>Kirim ulang</Button>}
                        {step.action_type === 'WAIT_RETRY' && canDispatch && <Button size="small" sx={{ mt: 1 }} startIcon={<Send2 size={16} />} onClick={() => setDialog({ open: true, mode: 'dispatch' })}>Kirim sekarang</Button>}
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              </MainCard>
            )}

            {issue.missing_mappings?.length > 0 && (
              <MainCard title={`Dependency mapping (${issue.missing_mappings.length})`}>
                <Stack spacing={1.25}>
                  {issue.missing_mappings.map((mapping, index) => (
                    <Card key={`${mapping.entity_type}-${mapping.source_id}-${index}`} variant="outlined" sx={{ bgcolor: 'warning.lighter' }}>
                      <CardContent>
                        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
                          <Box>
                            <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Typography fontWeight={800}>{mapping.entity_type || 'ENTITY'}</Typography><Chip size="small" label={`Source ${mapping.source_code || mapping.source_id || '-'}`} /></Stack>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>Membutuhkan target {mapping.target_type || 'Accounting'} pada company ini.</Typography>
                          </Box>
                          {permissions.can_open_mapping
                            ? <Button component={Link} href={mapping.mapping_url} variant="contained" color="warning" startIcon={<Link2 size={17} />}>Buka Mapping</Button>
                            : <Chip label="Akses mapping diperlukan" size="small" variant="outlined" />}
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </MainCard>
            )}

            <Accordion variant="outlined" disableGutters sx={{ borderRadius: '12px !important', '&:before': { display: 'none' } }}>
              <AccordionSummary expandIcon={<ArrowDown2 size={18} />}>
                <Stack direction="row" alignItems="center" gap={1}><Code1 size={19} /><Typography fontWeight={700}>Payload yang dikirim</Typography><Chip size="small" label={`schema v${issue.technical?.schema_version || 1}`} sx={{ height: 20, fontSize: 11 }} /></Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Box sx={{ position: 'relative' }}>
                  <Tooltip title="Salin payload">
                    <IconButton size="small" onClick={copyPayload} sx={{ position: 'absolute', top: 8, right: 8, color: 'grey.300', bgcolor: 'rgba(255,255,255,.08)', '&:hover': { bgcolor: 'rgba(255,255,255,.16)' } }}><Copy size={16} /></IconButton>
                  </Tooltip>
                  <Box
                    component="pre"
                    sx={{ m: 0, p: 2, pr: 6, borderRadius: 2, bgcolor: '#0b1220', color: '#cbd5e1', fontSize: 12, lineHeight: 1.55, maxHeight: 460, overflow: 'auto', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                  >
                    {payloadText}
                  </Box>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Kunci sensitif (token, password, secret) disamarkan.</Typography>
              </AccordionDetails>
            </Accordion>

            <Accordion variant="outlined" disableGutters sx={{ borderRadius: '12px !important', '&:before': { display: 'none' } }}>
              <AccordionSummary expandIcon={<ArrowDown2 size={18} />}><Stack direction="row" alignItems="center" gap={1}><DocumentText size={19} /><Typography fontWeight={700}>Diagnostik teknis</Typography></Stack></AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}><Meta label="Error code" value={issue.technical?.error_code} /></Grid>
                  <Grid item xs={12} sm={6}><Meta label="HTTP status" value={issue.last_http_status} /></Grid>
                  <Grid item xs={12} sm={6}><Meta label="Event ID" value={issue.technical?.event_id} mono /></Grid>
                  <Grid item xs={12} sm={6}><Meta label="Accounting job ID" value={issue.technical?.accounting_job_id} mono /></Grid>
                  <Grid item xs={12} sm={6}><Meta label="Aggregate" value={`${issue.technical?.aggregate_type || '-'} / ${issue.technical?.aggregate_id || '-'}`} mono /></Grid>
                  <Grid item xs={12} sm={6}><Meta label="Waktu kejadian (occurred_at)" value={formatDateTime(issue.technical?.occurred_at)} /></Grid>
                  <Grid item xs={12}><Meta label="Pesan tersanitasi" value={issue.technical?.error_message} /></Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </Stack>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <MainCard title="Riwayat pengiriman">
              {timeline.map((item, index) => (
                <TimelineItem key={item.key} icon={item.icon} tone={item.tone} title={item.title} time={item.time} last={index === timeline.length - 1}>
                  {item.body}
                </TimelineItem>
              ))}
            </MainCard>
            <MainCard title="Dokumen OPS">
              <Stack spacing={1.75}>
                <Meta label="Nomor dokumen" value={issue.document?.number} />
                {issue.document?.request_code && <Meta label="Kode Pengajuan Dana" value={issue.document.request_code} />}
                <Meta label="Jenis / source ID" value={`${issue.document?.type || '-'} · ${issue.document?.id || '-'}`} />
                {issue.document?.business_source_number && <Meta label="Nomor PO / sumber bisnis" value={issue.document.business_source_number} />}
                <Divider />
                <Meta label="Company" value={[issue.organization?.company_code, issue.organization?.company_name].filter(Boolean).join(' — ')} />
                <Meta label="Unit bisnis" value={issue.organization?.business_name || issue.organization?.business_id} />
                {(issue.organization?.branch_name || issue.organization?.branch_code) && <Meta label="Cabang" value={issue.organization?.branch_name || issue.organization?.branch_code} />}
                {(issue.counterparty?.name || issue.counterparty?.code) && <Meta label="Counterparty" value={issue.counterparty?.name || issue.counterparty?.code} />}
              </Stack>
            </MainCard>
            {!permissions.can_requeue && (issue.retry?.requeue_allowed || issue.retry?.dispatch_allowed) && (
              <Alert severity="info" icon={<UserTick size={20} />}>Anda dapat melihat data ini, tetapi tidak memiliki akses untuk mengirim ulang.</Alert>
            )}
            {!permissions.can_open_mapping && issue.missing_mappings?.length > 0 && <Alert severity="info">Hubungi administrator yang memiliki akses Akunting Mapping untuk melengkapi dependency.</Alert>}
          </Stack>
        </Grid>
      </Grid>

      <OutboxActionDialog
        open={dialog.open}
        mode={dialog.mode}
        rows={[issue]}
        onClose={() => setDialog((current) => ({ ...current, open: false }))}
        onDone={() => refreshIssue()}
      />
    </Fragment>
  );
}
