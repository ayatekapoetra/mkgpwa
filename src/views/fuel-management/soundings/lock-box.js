'use client';

import NextLink from 'next/link';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

import { lockMessage } from './utils';
import { lockFormLink } from './form-utils';

// Kotak merah kunci sonding (PRD-FUEL-007 R6) untuk form Solar Keluar & Transfer.
// `lock` = hasil parseSondingLock; `tank` = tangki terpilih (untuk label bila BE tidak mengirim kode).
export default function SoundingLockBox({ lock, tank, large = false }) {
  if (!lock) return null;
  const kode = lock.kode || tank?.kode || '';
  return (
    <Alert
      severity="error"
      role="alert"
      data-testid="sounding-lock-box"
      sx={{ my: 1.5, alignItems: 'center' }}
      action={
        <Button component={NextLink} href={lockFormLink(lock)} color="inherit" size={large ? 'large' : 'small'} variant="outlined" sx={{ whiteSpace: 'nowrap', minHeight: large ? 44 : undefined }}>
          Isi sonding {kode} &rarr;
        </Button>
      }
    >
      {lockMessage(lock, tank)} Isi dulu sebelum transaksi hari ini.
    </Alert>
  );
}
