'use client';

// SITEMON-001 FIX R43 (24 Des 2026, instruksi owner + koreksi scope PM — "konten di running text
// ... berlaku untuk semua mode view" & "ingat yah team hanya kontennya"): ticker diubah HANYA pada
// (a) ISI teks yang diputar — dari segmen alert breakdown (buildLiveAlertSegments) menjadi 6 SLIDE
// NARATIF bergantian (lihat runningTextNarrative.js, buildRunningTextSlides() — fungsi murni
// dipakai BERSAMA oleh TV/Desktop index.js & Mobile MobileSiteMonitoringView.js) dan (b) WARNA
// BORDER — dari merah alert (#ff1744, R24) menjadi BIRU NEON GLOWING (instruksi owner persis).
// TIDAK ADA perubahan lain: posisi render TETAP di pemanggil masing-masing (TV/Desktop dekat
// judul, Mobile di bawah sesuai R40), font-size/padding/radius TETAP SAMA PERSIS seperti versi
// lama supaya minimal invasive sesuai instruksi owner.
//
// SITEMON-001 FIX R44 (24 Des 2026, instruksi owner persis — lanjutan R43): "Konten untuk narasi
// text baru akan berganti ketika narasi setiap kartu selesai supaya informasinya betul-betul
// selesai ditampilkan dan dibaca baru narasi dari kartu lainnya ditampilkan". Timer tetap
// (SLIDE_INTERVAL_SECONDS, 15s) DIHAPUS — pergantian slide sekarang EVENT-BASED: menunggu event
// `onAnimationEnd` dari animasi marquee (1 siklus penuh scroll kanan->kiri sampai teks benar2
// keluar layar), baru pindah ke slide berikutnya. Durasi 1 siklus dihitung dari lebar aktual
// elemen teks (hasil ukur DOM via useLayoutEffect, bukan nilai fixed) dibagi kecepatan scroll
// konstan (px/detik) -- teks pendek selesai lebih cepat (slide pendek), teks panjang perlu lebih
// lama discroll penuh (slide lebih lama ditampilkan) => durasi otomatis proporsional terhadap
// panjang teks. `cycle` dipakai sebagai bagian dari React key supaya slide ke-N ganda (mis. hanya
// 1 slide tersedia) tetap memicu remount + animationend baru, bukan macet di state akhir.
// animationFillMode 'forwards' + key berganti SETELAH teks lama benar2 di luar layar mencegah
// flash/jeda kosong: teks baru langsung mulai dari kanan begitu elemen lama (sudah invisible,
// translateX -100%) di-unmount.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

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

// R44: kecepatan scroll konstan (px/detik). Durasi 1 siklus = lebar aktual elemen teks (termasuk
// paddingLeft 100% dari container, sudah mencakup jarak "masuk dari kanan") / kecepatan ini --
// JUDGMENT berdasarkan kecepatan baca ringkasan singkat yang sudah terbukti nyaman di R43 (22s
// untuk teks ~1 baris layar TV/Desktop khas).
const SCROLL_SPEED_PX_PER_SEC = 90;
// Batas bawah/atas supaya teks ekstrem pendek/panjang tetap wajar dibaca (bukan nilai fixed yang
// dipakai untuk SEMUA slide -- ini hanya clamp pelindung dari ukuran durasi hasil hitungan).
const MIN_SLIDE_DURATION_SEC = 6;
const MAX_SLIDE_DURATION_SEC = 45;
const FALLBACK_DURATION_SEC = 22;

export default function LiveAlertTicker({ slides }) {
  const list = Array.isArray(slides) && slides.length ? slides : ['Memuat ringkasan Site Monitoring...'];
  const [index, setIndex] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [duration, setDuration] = useState(FALLBACK_DURATION_SEC);
  const trackRef = useRef(null);

  // Clamp index kalau jumlah slide berubah (mis. sebagian masih "Memuat..." lalu bertambah).
  useEffect(() => {
    setIndex((prev) => (prev >= list.length ? 0 : prev));
  }, [list.length]);

  const text = list[index] || '';
  const slideKey = `${index}-${cycle}`;

  // R44: ukur lebar aktual elemen teks SETELAH mount/update, lalu hitung durasi 1 siklus scroll
  // proporsional terhadap panjang teks (bukan durasi fixed yang sama untuk semua slide).
  useLayoutEffect(() => {
    const node = trackRef.current;
    if (!node) return undefined;
    const distance = node.offsetWidth || 0;
    const computed = distance > 0 ? distance / SCROLL_SPEED_PX_PER_SEC : FALLBACK_DURATION_SEC;
    setDuration(Math.min(MAX_SLIDE_DURATION_SEC, Math.max(MIN_SLIDE_DURATION_SEC, computed)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideKey, text]);

  // R44: pindah ke slide berikutnya HANYA setelah animasi marquee current selesai 1 siklus penuh
  // (event `animationend`), bukan timer tetap. `cycle` dinaikkan supaya walau index tidak berubah
  // (mis. hanya 1 slide tersedia) key tetap unik -> remount -> animasi + event berikutnya tetap
  // berjalan, tidak macet di frame terakhir.
  const handleAnimationEnd = () => {
    setIndex((prev) => (prev + 1) % list.length);
    setCycle((prev) => prev + 1);
  };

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
          key={slideKey}
          ref={trackRef}
          onAnimationEnd={handleAnimationEnd}
          sx={{
            display: 'inline-block',
            whiteSpace: 'nowrap',
            paddingLeft: '100%',
            animation: `${tickerScroll} ${duration}s linear 1 forwards`,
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
