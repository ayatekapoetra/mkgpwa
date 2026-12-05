'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

import { resolveScan } from './utils';

const SCAN_INTERVAL_MS = 250;
const MANUAL_HINT = 'Gunakan pencarian manual untuk memilih unit.';

// Pesan kegagalan kamera → teks Indonesia (selalu mengarahkan ke pencarian manual).
export const cameraErrorMessage = (err) => {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return `Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau gunakan pencarian manual.`;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return `Kamera tidak ditemukan di perangkat ini. ${MANUAL_HINT}`;
  if (name === 'NotReadableError') return `Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, atau gunakan pencarian manual.`;
  return `Kamera tidak dapat dibuka. ${MANUAL_HINT}`;
};

export const scannerSupport = () => {
  if (typeof window === 'undefined') return { ok: false, reason: '' };
  if (!window.isSecureContext) return { ok: false, reason: `Kamera memerlukan HTTPS. ${MANUAL_HINT}` };
  if (!navigator?.mediaDevices?.getUserMedia) return { ok: false, reason: `Browser ini tidak mendukung kamera. ${MANUAL_HINT}` };
  if (typeof window.BarcodeDetector === 'undefined') return { ok: false, reason: `Browser ini belum mendukung pemindai QR bawaan (mis. iPhone Safari) — gunakan pencarian manual.` };
  return { ok: true, reason: '' };
};

// Dialog pemindai QR Unit: kamera belakang + BarcodeDetector (tanpa dependensi baru).
// onResult(code) dipanggil dengan teks "MKG-EQ:<id>:<kode>" yang valid; selain itu pesan error ditampilkan dan pemindaian lanjut.
export default function QrScannerDialog({ open, onClose, onResult }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const doneRef = useRef(false);
  const [error, setError] = useState('');
  const [scanError, setScanError] = useState('');
  const [starting, setStarting] = useState(false);

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    doneRef.current = false;
    setError('');
    setScanError('');
    const support = scannerSupport();
    if (!support.ok) {
      setError(support.reason);
      return undefined;
    }
    let cancelled = false;
    setStarting(true);
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        timerRef.current = setInterval(async () => {
          if (doneRef.current || !videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const found = await detector.detect(videoRef.current);
            const text = found?.[0]?.rawValue;
            if (!text || doneRef.current) return;
            const res = resolveScan(text);
            if (res.error) {
              setScanError(res.error);
              return;
            }
            doneRef.current = true;
            stop();
            onResult(res.code);
          } catch {
            /* frame gagal dibaca — coba lagi */
          }
        }, SCAN_INTERVAL_MS);
      } catch (err) {
        if (!cancelled) setError(cameraErrorMessage(err));
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, [open, onResult, stop]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="qr-scan-title">
      <DialogTitle id="qr-scan-title">Scan QR Unit</DialogTitle>
      <DialogContent>
        {error ? (
          <Alert severity="warning">{error}</Alert>
        ) : (
          <>
            <Box sx={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', bgcolor: 'common.black', borderRadius: 1.5, overflow: 'hidden' }}>
              <video ref={videoRef} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} aria-label="Pratinjau kamera" />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {starting ? 'Membuka kamera…' : 'Arahkan kamera ke QR pada label unit.'}
            </Typography>
            {scanError && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {scanError}
              </Alert>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} size="large">
          {error ? 'Tutup — cari manual' : 'Batal'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
