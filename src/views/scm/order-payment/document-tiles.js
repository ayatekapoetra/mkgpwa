'use client';

import { Box, Stack, Tooltip, Typography } from '@mui/material';
import { DocumentText } from 'iconsax-react';

/**
 * Blok tampilan bersama untuk panel "Dokumen Pembayaran" (berkas proses sebelumnya & bukti pembayaran).
 * Sengaja berupa fungsi render biasa (bukan komponen) agar elemen di dalamnya — input/tombol — tetap terlihat
 * oleh pohon elemen induk (dipakai test order-payment-proofs).
 */

export const TILE_WIDTH = 112;
const THUMB_HEIGHT = 84;

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|heic|heif)(\?|$)/i;

export function fileExt(url = '') {
  const ext = String(url).split('?')[0].split('.').pop() || '';
  return ext.length >= 2 && ext.length <= 5 ? ext.toUpperCase() : 'FILE';
}

export function isImageFile({ url = '', datatype = '' } = {}) {
  const type = String(datatype || '').toLowerCase();
  return type.startsWith('image/') || /^(jpe?g|png|gif|webp|heic|heif)$/.test(type) || IMAGE_EXT.test(url);
}

export function formatStamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }).format(date);
}

/** Judul kolom: nama, jumlah berkas, dan keterangan singkat. */
export function sectionHeader({ title, count, hint }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Stack direction="row" alignItems="baseline" spacing={1}>
        <Typography variant="subtitle2" fontWeight={700}>{title}</Typography>
        <Typography variant="caption" color="text.secondary">{count ? `${count} berkas` : 'kosong'}</Typography>
      </Stack>
      {hint ? <Typography variant="caption" color="text.secondary" display="block">{hint}</Typography> : null}
    </Box>
  );
}

/** Label kelompok kecil di atas deretan berkas (mis. "Purchase Order · 2"). */
export function groupLabel(label, count) {
  return (
    <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" sx={{ mb: 0.75, letterSpacing: 0.2 }}>
      {label} · {count}
    </Typography>
  );
}

/**
 * Satu berkas: thumbnail 4:3 (gambar atau jenis file), nama, keterangan, dan aksi opsional di bawahnya.
 * Thumbnail selalu membuka berkas di tab baru.
 */
export function fileTile({ key, url, name, meta, datatype, actions = null }) {
  const image = isImageFile({ url, datatype });
  return (
    <Box key={key} sx={{ width: TILE_WIDTH, minWidth: 0 }}>
      <Tooltip title={`${name} — buka di tab baru`}>
        <Box
          component="a"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Buka ${name}`}
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: THUMB_HEIGHT,
            borderRadius: 1,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'grey.50',
            color: 'text.secondary',
            transition: 'border-color .15s ease',
            '&:hover': { borderColor: 'text.secondary' },
          }}
        >
          {image ? (
            <Box component="img" src={url} alt={name} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <Stack alignItems="center" spacing={0.25}>
              <DocumentText size={22} />
              <Typography variant="caption" fontWeight={700}>{fileExt(url)}</Typography>
            </Stack>
          )}
        </Box>
      </Tooltip>
      <Typography variant="caption" fontWeight={600} display="block" noWrap title={name} sx={{ mt: 0.5, lineHeight: 1.4 }}>{name}</Typography>
      {meta ? <Typography variant="caption" color="text.secondary" display="block" noWrap sx={{ lineHeight: 1.3 }}>{meta}</Typography> : null}
      {actions}
    </Box>
  );
}

/** Area kosong bergaris putus-putus dengan satu kalimat penjelasan. */
export function emptyNote(text) {
  return (
    <Box sx={{ px: 1.5, py: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 1, color: 'text.secondary' }}>
      <Typography variant="caption">{text}</Typography>
    </Box>
  );
}

const PREVIOUS_SOURCES = [
  ['faktur', 'Invoice Masukan / faktur'],
  ['purchase_order', 'Purchase Order'],
  ['fund_request', 'Pengajuan Dana'],
];
const fileUrl = (file) => file?.url || file?.file_url || file?.download_url || file?.path || '';

/** "Berkas dari proses sebelumnya": dikelompokkan per sumber; tiap kelompok menampilkan semua lampirannya. */
export function PreviousFilesPanel({ attachments = [] }) {
  const files = attachments.filter((file) => fileUrl(file));
  const known = new Set(PREVIOUS_SOURCES.map(([key]) => key));
  const groups = [
    ...PREVIOUS_SOURCES.map(([key, label]) => [label, files.filter((file) => file.source === key)]),
    ['Lainnya', files.filter((file) => !known.has(file.source))],
  ].filter(([, list]) => list.length);
  return (
    <>
      {sectionHeader({ title: 'Berkas dari proses sebelumnya', count: files.length, hint: 'Lampiran PO (nota sementara, invoice proforma), Pengajuan Dana, dan Invoice Masukan.' })}
      {groups.length ? (
        <Stack spacing={1.75}>
          {groups.map(([label, list]) => (
            <Box key={label}>
              {groupLabel(label, list.length)}
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="flex-start">
                {list.map((file, index) => {
                  const base = file.name || file.filename || file.original_name || label;
                  return fileTile({
                    key: `${fileUrl(file)}-${index}`,
                    url: fileUrl(file),
                    name: list.length > 1 ? `${base} ${index + 1}` : base,
                    datatype: file.datatype,
                    meta: fileExt(fileUrl(file)),
                  });
                })}
              </Stack>
            </Box>
          ))}
        </Stack>
      ) : emptyNote('Tidak ada lampiran dari PO, Pengajuan Dana, maupun Invoice Masukan.')}
    </>
  );
}
