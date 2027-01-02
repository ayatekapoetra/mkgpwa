'use client';

import Link from 'next/link';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';

/** PRD-KSB-001 §4.9: uraian yang biasanya berarti kasbon karyawan, bukan belanja. */
const KASBON_WORDS = /\b(kas\s?bon|cash\s?bon|panjar|pinjaman\s+karyawan)\b/i;
export const mentionsKasbon = (text) => KASBON_WORDS.test(String(text || ''));

/** Nomor item yang uraiannya menyebut kasbon; 0 = narasi dokumen. */
export const kasbonHits = (values) => [
  ...(mentionsKasbon(values?.narasi) ? [0] : []),
  ...(values?.items || []).map((item, i) => (mentionsKasbon(item?.narasi) ? i + 1 : null)).filter(Boolean)
];
const hitLabel = (hits) => hits.map((n) => (n ? `item ${n}` : 'narasi dokumen')).join(', ');

export function KasbonWarning({ hits }) {
  if (!hits.length) return null;
  return (
    <Alert severity="warning" data-testid="pd-kasbon-warning">
      Uraian {hitLabel(hits)} menyebut kasbon atau panjar. Kasbon karyawan diajukan lewat HRD, bukan di sini.
    </Alert>
  );
}

export function KasbonConfirmDialog({ open, hits, onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Ini bukan kasbon karyawan?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" mb={1.5}>
          Uraian {hitLabel(hits)} menyebut kasbon atau panjar. Kasbon karyawan diajukan HRD di hrisapp, lalu dicairkan di menu <Link href="/pinjaman-karyawan">Pinjaman Karyawan</Link>. Bila dicatat di sini, utangnya menjadi beban perusahaan dan tidak dipotong dari gaji.
        </Typography>
        <Typography variant="body2">Lanjutkan hanya bila ini panjar kerja yang nanti dipertanggungjawabkan dengan nota.</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} data-testid="pd-kasbon-back">Periksa lagi</Button>
        <Button variant="contained" onClick={onConfirm} data-testid="pd-kasbon-confirm">Ya, ini panjar kerja</Button>
      </DialogActions>
    </Dialog>
  );
}
