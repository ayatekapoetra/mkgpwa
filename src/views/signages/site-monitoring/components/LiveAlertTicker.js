'use client';

// SITEMON-001 FIX R43 (24 Des 2026, instruksi owner + koreksi scope PM — "konten di running text
// ... berlaku untuk semua mode view" & "ingat yah team hanya kontennya"): ticker diubah HANYA pada
// (a) ISI teks yang diputar — dari segmen alert breakdown (buildLiveAlertSegments) menjadi 6 SLIDE
// NARATIF bergantian (lihat runningTextNarrative.js, buildRunningTextSlides() — fungsi murni
// dipakai BERSAMA oleh TV/Desktop index.js & Mobile MobileSiteMonitoringView.js) dan (b) WARNA
// BORDER — dari merah alert (#ff1744, R24) menjadi BIRU NEON GLOWING (instruksi owner persis).
// TIDAK ADA perubahan lain: posisi render TETAP di pemanggil masing-masing (TV/Desktop dekat
// judul, Mobile di bawah sesuai R40), font-size/padding/radius/durasi marquee scroll (22s) TETAP
// SAMA PERSIS seperti versi lama supaya minimal invasive sesuai instruksi owner.
// Auto-rotate antar slide pakai SLIDE_INTERVAL_SECONDS (15s, sama dgn pola auto-rotate Fleet
// Status Board) — judgment durasi baca ringkasan pendek, sudah terbukti cukup di komponen lain.

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

import { SLIDE_INTERVAL_SECONDS } from '../../production-monitoring/prodmonTransform';

const tickerScroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(-100%); }
`;

// Glow "bernapas" (pulse) supaya border biru neon terlihat benar2 glowing, bukan border statis.
const neonPulse = keyframes`
  0%, 100% { box-shadow: 0 0 10px rgba(41,224,255,0.55), 0 0 22px rgba(41,224,255,0.35), inset 0 0 14px rgba(41,224,255,0.1); }
  50% { box-shadow: 0 0 18px rgba(41,224,255,0.9), 0 0 36px rgba(41,224,255,0.6), inset 0 0 20px rgba(41,224,255,0.2); }
`;

const NEON_BLUE = '#29e0ff';

export default function LiveAlertTicker({ slides }) {
  const list = Array.isArray(slides) && slides.length ? slides : ['Memuat ringkasan Site Monitoring...'];
  const [index, setIndex] = useState(0);

  // Clamp index kalau jumlah slide berubah (mis. sebagian masih "Memuat..." lalu bertambah).
  useEffect(() => {
    setIndex((prev) => (prev >= list.length ? 0 : prev));
  }, [list.length]);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((prev) => (prev + 1) % list.length), SLIDE_INTERVAL_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [list.length]);

  const text = list[index] || '';

  return (
    <Box
      sx={{
        minWidth: 0,
        borderRadius: '0.6vw',
        border: `2px solid ${NEON_BLUE}`,
        bgcolor: '#000',
        overflow: 'hidden',
        py: '0.45vw',
        px: '0.8vw',
        animation: `${neonPulse} 2.6s ease-in-out infinite`
      }}
    >
      <Box sx={{ overflow: 'hidden', whiteSpace: 'nowrap', width: '100%' }}>
        <Box
          key={index}
          sx={{
            display: 'inline-block',
            whiteSpace: 'nowrap',
            paddingLeft: '100%',
            animation: `${tickerScroll} 22s linear infinite`,
            fontSize: '14px',
            fontWeight: 900,
            fontStyle: 'italic',
            color: '#eaf6ff'
          }}
        >
          {text}
        </Box>
      </Box>
    </Box>
  );
}
