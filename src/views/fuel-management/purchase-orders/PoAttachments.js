'use client';

import { useRef } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';

import { ATT_ACCEPT, ATT_HINT, attachmentCount, formatBytes } from './attachments';

const BADGE = { IMG: { bg: '#2e7d32', label: 'IMG' }, PDF: { bg: '#d81b60', label: 'PDF' } };

function Chip({ item, readOnly, onOpen, onRemove, onRetry }) {
  const bad = item.status === 'error';
  const badge = BADGE[item.kind] || { bg: '#757575', label: '?' };
  const uploading = item.status === 'uploading';
  return (
    <Box
      data-testid="po-att-chip"
      sx={{
        display: 'inline-flex',
        flexDirection: 'column',
        maxWidth: { xs: '100%', sm: 340 },
        border: 1,
        borderColor: bad ? 'error.main' : 'divider',
        bgcolor: bad ? 'error.lighter' : 'background.paper',
        borderRadius: 1.5,
        px: 1,
        py: 0.5
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
        <Box component="span" sx={{ bgcolor: badge.bg, color: '#fff', fontSize: 10, fontWeight: 700, px: 0.75, py: 0.25, borderRadius: 0.75, flexShrink: 0 }}>
          {badge.label}
        </Box>
        <Box
          component="button"
          type="button"
          onClick={() => onOpen(item)}
          disabled={item.invalid || uploading || (item.source === 'local' && !item.file)}
          title={item.name}
          sx={{ all: 'unset', cursor: 'pointer', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', typography: 'body2', color: bad ? 'error.main' : 'primary.main', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' }, '&[disabled]': { cursor: 'default', color: 'text.disabled' } }}
        >
          {item.name}
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
          {formatBytes(item.size)}
        </Typography>
        {!readOnly && (
          <Box
            component="button"
            type="button"
            aria-label={`Hapus ${item.name}`}
            disabled={uploading}
            onClick={() => onRemove(item)}
            sx={{ all: 'unset', cursor: 'pointer', px: 0.5, fontSize: 16, lineHeight: 1, color: 'text.secondary', '&:hover': { color: 'error.main' }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}
          >
            ×
          </Box>
        )}
      </Stack>
      {uploading && <LinearProgress variant={item.progress ? 'determinate' : 'indeterminate'} value={item.progress || 0} sx={{ mt: 0.5 }} />}
      {bad && (
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="caption" color="error" role="alert" sx={{ overflowWrap: 'anywhere' }}>
            {item.error}
          </Typography>
          {!item.invalid && !readOnly && (
            <Button size="small" onClick={() => onRetry(item)} sx={{ minWidth: 0, py: 0, flexShrink: 0 }}>
              Coba lagi
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}

// Daftar chip + judul + petunjuk (di atas baris tombol). Tombol "+ Lampiran" dirender terpisah oleh AttachButton.
export function AttachmentChips({ items, readOnly, onOpen, onRemove, onRetry }) {
  const visible = items.filter((it) => !it.removed);
  if (!visible.length && readOnly) return null;
  return (
    <Box sx={{ mt: 2 }}>
      <Stack direction="row" spacing={1.5} alignItems="baseline" flexWrap="wrap" useFlexGap>
        <Typography variant="subtitle2">Lampiran ({attachmentCount(items)})</Typography>
        <Typography variant="caption" color="text.secondary">
          {ATT_HINT}
        </Typography>
      </Stack>
      {visible.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
          {visible.map((it) => (
            <Chip key={it.key} item={it} readOnly={readOnly} onOpen={onOpen} onRemove={onRemove} onRetry={onRetry} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

// camera=true (FUEL-005 AC-11): tambah tombol "Kamera" (input accept=image/* capture=environment) di samping pilih file; hanya HP yang membuka kamera.
export function AttachButton({ disabled, onPick, camera = false, fullWidthXs = false }) {
  const ref = useRef(null);
  const camRef = useRef(null);
  const btnSx = fullWidthXs ? { width: { xs: 1, sm: 'auto' }, minHeight: { xs: 44, md: 'auto' } } : undefined;
  return (
    <>
      <input
        ref={ref}
        type="file"
        multiple
        hidden
        accept={ATT_ACCEPT}
        data-testid="po-att-input"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          if (files.length) onPick(files);
        }}
      />
      {camera && (
        <input
          ref={camRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          data-testid="po-att-camera"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = '';
            if (files.length) onPick(files);
          }}
        />
      )}
      <Button variant="outlined" disabled={disabled} onClick={() => ref.current?.click()} sx={btnSx}>
        + Lampiran
      </Button>
      {camera && (
        <Button variant="outlined" disabled={disabled} onClick={() => camRef.current?.click()} sx={btnSx} aria-label="Ambil foto dengan kamera">
          Kamera
        </Button>
      )}
    </>
  );
}

// Buka lampiran di tab baru: lokal = object URL; tersimpan = GET .../file ber-token -> blob URL.
// Tab dibuka sinkron dulu agar tidak diblokir popup-blocker.
export async function openAttachment(item, poId, fetchBlob, notifyError) {
  const win = typeof window !== 'undefined' ? window.open('', '_blank') : null;
  try {
    const blob = item.source === 'local' ? item.file : await fetchBlob(poId, item.id);
    if (!blob) throw new Error('File tidak tersedia');
    const typed = blob.type ? blob : new Blob([blob], { type: item.kind === 'PDF' ? 'application/pdf' : undefined });
    const url = URL.createObjectURL(typed);
    if (win) win.location.href = url;
    else window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
  } catch (err) {
    if (win) win.close();
    notifyError(err?.diagnostic?.message || err?.response?.data?.diagnostic?.message || err?.message || 'Gagal membuka lampiran');
  }
}

// Kartu "Lampiran" read-only di Detail PO (Lihat/Unduh) + bagian lipat "Riwayat lampiran".
export function AttachmentCard({ active, history, loading, error, onView, onDownload, busyId }) {
  const row = (a, dim) => (
    <Stack key={`${a.id}-${a.revisi_ke}`} direction="row" spacing={1} alignItems="center" sx={{ py: 0.5, opacity: dim ? 0.75 : 1, minWidth: 0 }} data-testid="po-att-row">
      <Box component="span" sx={{ bgcolor: (BADGE[a.kind] || { bg: '#757575' }).bg, color: '#fff', fontSize: 10, fontWeight: 700, px: 0.75, py: 0.25, borderRadius: 0.75, flexShrink: 0 }}>
        {(BADGE[a.kind] || { label: '?' }).label}
      </Box>
      <Typography variant="body2" sx={{ minWidth: 0, flexGrow: 1, overflowWrap: 'anywhere' }}>
        {a.name}
        {dim && a.revisi_ke !== null && a.revisi_ke !== undefined ? ` · Rev. ${a.revisi_ke}` : ''}
        {dim && !a.aktif ? ' · dihapus' : ''}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
        {formatBytes(a.size)}
      </Typography>
      <Button size="small" disabled={busyId === a.id} onClick={() => onView(a)} sx={{ flexShrink: 0 }}>
        Lihat
      </Button>
      <Button size="small" disabled={busyId === a.id} onClick={() => onDownload(a)} sx={{ flexShrink: 0 }}>
        Unduh
      </Button>
    </Stack>
  );
  return (
    <MainCard title={`Lampiran (${active.length})`} data-testid="po-att-card">
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && <Alert severity="warning">{error}</Alert>}
      {!loading && !error && !active.length && <Typography color="text.secondary">Belum ada lampiran.</Typography>}
      {active.map((a) => row(a, false))}
      {history.length > 0 && (
        <Box component="details" sx={{ mt: 1.5 }}>
          <Typography component="summary" variant="body2" sx={{ cursor: 'pointer', color: 'text.secondary' }}>
            Riwayat lampiran ({history.length})
          </Typography>
          <Box sx={{ mt: 0.5 }}>{history.map((a) => row(a, true))}</Box>
        </Box>
      )}
    </MainCard>
  );
}
