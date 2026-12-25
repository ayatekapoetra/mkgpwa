'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Grid, IconButton, LinearProgress, Stack, Typography } from '@mui/material';
import { AddCircle, Trash } from 'iconsax-react';
import { uploadOrderPaymentAttachments, replaceOrderPaymentAttachment, deleteOrderPaymentAttachment } from 'api/order-payments';
import { openNotification } from 'api/notification';
import { PROOF_ACCEPT, validateProofFiles, paymentProofStorageKey, legacyPaymentProofs, legacyProofToFile } from './payment-proofs';
import { TILE_WIDTH, fileTile, formatStamp, sectionHeader } from './document-tiles';

export default function PaymentProofManager({ paymentId, attachments = [], permissions, busy = false, mutationLock, onBusyChange, onChanged }) {
  const ownLock = useRef(false);
  const lock = mutationLock || ownLock;
  const [action, setAction] = useState('');
  const [progress, setProgress] = useState(0);
  const [drafts, setDrafts] = useState([]);
  const [draftWarning, setDraftWarning] = useState('');
  const disabled = busy || !!action;

  useEffect(() => {
    setDrafts([]);
    setDraftWarning('');
    try {
      setDrafts(legacyPaymentProofs(JSON.parse(window.localStorage.getItem(paymentProofStorageKey(paymentId)) || 'null')));
    } catch (_) {
      setDraftWarning('Draft lokal tidak dapat dibaca. Data browser tetap dipertahankan.');
    }
  }, [paymentId]);

  useEffect(() => {
    if (!permissions.can_upload_attachment) return undefined;
    const preventDrop = (event) => event.preventDefault();
    window.addEventListener('dragover', preventDrop);
    window.addEventListener('drop', preventDrop);
    return () => {
      window.removeEventListener('dragover', preventDrop);
      window.removeEventListener('drop', preventDrop);
    };
  }, [permissions.can_upload_attachment]);

  const notify = (title, message, color) => openNotification({ open: true, title, message, alert: { color } });
  const updateProgress = (event) => { if (event.total) setProgress(Math.round((event.loaded / event.total) * 100)); };

  const sync = async (change) => {
    try { await onChanged(change); } catch (_) {
      notify('Bukti sudah tersimpan', 'Muat ulang halaman untuk menampilkan data lampiran terbaru.', 'warning');
    }
  };

  const perform = async (label, work) => {
    if (lock.current || busy) return;
    lock.current = true;
    setAction(label);
    setProgress(0);
    onBusyChange(true);
    try {
      await work();
      notify('Berhasil', `${label} berhasil`, 'success');
    } catch (error) {
      notify('Gagal', error?.message || 'Gagal memproses bukti pembayaran', 'error');
    } finally {
      lock.current = false;
      setAction('');
      onBusyChange(false);
    }
  };

  const upload = (files, fromDraft = false) => {
    if (!permissions.can_upload_attachment || disabled || lock.current) return;
    const list = Array.from(files || []);
    if (!list.length) return;
    const error = validateProofFiles(list);
    if (error) return notify('Validasi', error, 'warning');
    return perform('Upload bukti pembayaran', async () => {
      const saved = await uploadOrderPaymentAttachments(paymentId, list, updateProgress);
      if (fromDraft) {
        setDrafts([]);
        try { window.localStorage.removeItem(paymentProofStorageKey(paymentId)); } catch (_) {
          setDraftWarning('Bukti sudah tersimpan di server, tetapi draft browser tidak dapat dibersihkan.');
        }
      }
      await sync({ files: saved });
    });
  };

  const uploadDrafts = () => {
    try { return upload(drafts.map(legacyProofToFile), true); } catch (error) { notify('Draft tidak valid', error.message, 'warning'); }
  };

  const replace = (attachment, files) => {
    if (!permissions.can_replace_attachment || disabled || lock.current) return;
    const file = files?.[0];
    if (!file) return;
    const error = validateProofFiles([file]);
    if (error) return notify('Validasi', error, 'warning');
    return perform('Penggantian bukti pembayaran', async () => {
      const saved = await replaceOrderPaymentAttachment(paymentId, attachment.id, file, updateProgress);
      await sync({ removedId: attachment.id, files: [saved] });
    });
  };

  const remove = (attachment) => {
    if (!permissions.can_remove_attachment || disabled || lock.current) return;
    if (!window.confirm('Hapus bukti pembayaran ini dari dokumen?')) return;
    return perform('Hapus bukti pembayaran', async () => {
      await deleteOrderPaymentAttachment(paymentId, attachment.id);
      await sync({ removedId: attachment.id });
    });
  };

  const canUpload = permissions.can_upload_attachment;
  const dropProps = canUpload ? {
    onDragOver: (event) => { event.preventDefault(); },
    onDrop: (event) => { event.preventDefault(); upload(event.dataTransfer.files); },
  } : {};

  return (
    <Grid item xs={12} md={6} {...dropProps}>
      {sectionHeader({ title: 'Bukti pembayaran dari sistem', count: attachments.length, hint: 'Bukti transfer/kuitansi yang diunggah kasir untuk pembayaran ini.' })}
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="flex-start">
        {attachments.map((attachment, index) => {
          const name = `Bukti ${index + 1}`;
          const fileName = attachment.name || `#${attachment.id}`;
          return fileTile({
            key: attachment.id || attachment.url,
            url: attachment.url,
            name,
            datatype: attachment.datatype,
            meta: formatStamp(attachment.created_at) || fileName,
            actions: (permissions.can_replace_attachment || permissions.can_remove_attachment) && attachment.id ? (
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 0.25, mx: -0.75 }}>
                {permissions.can_replace_attachment ? (
                  <Button size="small" component="label" disabled={disabled} sx={{ minWidth: 0, px: 0.75, fontSize: 12 }}>
                    Ganti
                    <input hidden type="file" accept={PROOF_ACCEPT} disabled={disabled} aria-label={`Ganti ${name}`}
                      onChange={(event) => { replace(attachment, event.target.files); event.target.value = ''; }} />
                  </Button>
                ) : <span />}
                {permissions.can_remove_attachment ? (
                  <IconButton size="small" color="error" disabled={disabled} aria-label={`Hapus ${name}`} onClick={() => remove(attachment)}><Trash size={15} /></IconButton>
                ) : null}
              </Stack>
            ) : null,
          });
        })}
        {canUpload ? (
          <Box
            component="label"
            aria-disabled={disabled}
            sx={{
              width: TILE_WIDTH,
              height: 84,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.5,
              border: '1px dashed',
              borderColor: 'divider',
              borderRadius: 1,
              color: 'text.secondary',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.6 : 1,
              transition: 'border-color .15s ease, color .15s ease',
              '&:hover': disabled ? {} : { borderColor: 'primary.main', color: 'primary.main' },
            }}
          >
            <AddCircle size={20} />
            <Typography variant="caption" fontWeight={600}>{attachments.length ? 'Tambah bukti' : 'Upload bukti'}</Typography>
            <input hidden type="file" multiple accept={PROOF_ACCEPT} disabled={disabled} aria-label="Upload bukti pembayaran"
              onChange={(event) => { upload(event.target.files); event.target.value = ''; }} />
          </Box>
        ) : null}
      </Stack>
      {canUpload ? (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
          JPG, PNG, WEBP, HEIC · maks. 5 MB per file · pilih beberapa sekaligus atau seret ke sini.
        </Typography>
      ) : (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: attachments.length ? 1 : 0 }}>
          {attachments.length ? '' : 'Belum ada bukti pembayaran. '}Anda tidak memiliki izin upload bukti.
        </Typography>
      )}
      {action ? <Stack spacing={1} sx={{ mt: 1 }} aria-live="polite"><Stack direction="row" spacing={1} alignItems="center"><CircularProgress size={14} /><Typography variant="caption">{action}…</Typography></Stack><LinearProgress variant={progress ? 'determinate' : 'indeterminate'} value={progress} /></Stack> : null}
      {draftWarning ? <Alert severity="warning" sx={{ mt: 1 }}>{draftWarning}</Alert> : null}
      {drafts.length ? (
        <Alert severity="info" sx={{ mt: 1 }}>
          {drafts.length} bukti lokal lama belum tersimpan ke server.
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
            {drafts.map((proof, index) => <Box key={index} component="img" src={proof.dataUrl} alt={proof.name || 'Draft bukti'} sx={{ width: 48, height: 40, objectFit: 'cover', borderRadius: 1 }} />)}
          </Stack>
          {canUpload ? <Button size="small" disabled={disabled} onClick={uploadDrafts}>Unggah draft ke server</Button> : null}
        </Alert>
      ) : null}
    </Grid>
  );
}
