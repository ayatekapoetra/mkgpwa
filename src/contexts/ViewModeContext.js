'use client';

// SIGNAGE-VIEWMODE-001 HOTFIX: ganti mekanisme dari <meta name="viewport">
// dinamis (TIDAK BEKERJA di browser desktop — Chrome/Firefox/Edge mengabaikan
// total tag viewport meta untuk layout, hanya mobile browser yang menghormatinya)
// ke CSS transform-scale ala "device emulation" DevTools: konten signage
// dirender di dalam container lebar TETAP (1920/1440/390px sesuai mode),
// lalu discale visual mengikuti window.innerWidth ASLI (resize listener,
// bukan media query) supaya breakpoint internal (useMediaQuery dll di
// komponen-komponen panel) tetap mengira dirinya render di lebar target —
// identik dengan cara kerja device emulation, independen dari lebar window
// fisik. <meta name="viewport"> dibiarkan default (width=device-width) di
// src/app/layout.js, tidak disentuh lagi dari sini.

import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export const VIEW_MODE_STORAGE_KEY = 'signageViewMode';
export const DEFAULT_VIEW_MODE = 'tv';
export const VALID_VIEW_MODES = ['tv', 'desktop', 'mobile'];

export const VIEW_MODE_WIDTH = {
  tv: 1920,
  desktop: 1440,
  mobile: 390
};

const initialState = {
  viewMode: DEFAULT_VIEW_MODE,
  setViewMode: () => {},
  scale: 1,
  targetWidth: VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE]
};

const ViewModeContext = createContext(initialState);

function readStoredMode() {
  if (typeof window === 'undefined') return DEFAULT_VIEW_MODE;
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return VALID_VIEW_MODES.includes(stored) ? stored : DEFAULT_VIEW_MODE;
  } catch {
    return DEFAULT_VIEW_MODE;
  }
}

// SITEMON-001 FIX R20: Android TV / Smart TV browser (TV Bro dkk di Sharp
// Aquos dsb) melaporkan window.innerWidth JAUH lebih kecil dari resolusi
// fisik TV (density scaling layer bawaan Android TV) — akibatnya mode 'tv'
// jadi mengecil total (scale << 1). Untuk viewMode === 'tv' SAJA, basis
// scale dipindah ke window.screen.width (resolusi layar fisik, tidak
// dipengaruhi density layer tsb di kebanyakan TV browser), fallback ke
// window.innerWidth kalau screen.width tidak tersedia/0. Mode desktop/mobile
// TETAP pakai window.innerWidth seperti sebelumnya (tidak disentuh).
function readQueryParam(name) {
  if (typeof window === 'undefined') return null;
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

// Fallback manual utk operator lapangan kalau deteksi otomatis screen.width
// ternyata tidak reliable juga di device TV tertentu: ?tvWidth=1920 override
// basis lebar mode TV secara eksplisit (hanya berlaku saat viewMode==='tv').
function readForcedTvWidth() {
  const raw = readQueryParam('tvWidth');
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

function isVmDebugEnabled() {
  return readQueryParam('__vmdebug') === '1';
}

// SITEMON-001 FIX R22: REVERT R21. ViewModeScaleStage bekerja murni dalam
// ruang CSS pixel (transform: scale() + overflow: hidden, parent width 100%
// mengikuti viewport CSS px sebenarnya) — devicePixelRatio TIDAK relevan utk
// perhitungan ini (itu rasio piksel FISIK per piksel CSS utk ketajaman
// render, BUKAN ukuran visual/tata-letak). window.screen.width/innerWidth
// SUDAH merepresentasikan lebar viewport CSS px yang benar; mengalikannya
// dgn devicePixelRatio (R21) membuat basisWidth lebih besar dari viewport
// CSS sebenarnya sehingga scale=1 membuat konten OVERFLOW dan terpotong
// (bukti lapangan: foto TV Sharp Aquos, KPI "Jam Tertinggi" terpotong).
// Basis TV kembali SAMA PERSIS seperti R20: screen.width SAJA (fallback ke
// innerWidth kalau screen.width tidak tersedia/0). ?tvWidth= override tetap
// berlaku sebagai override basisWidth HASIL AKHIR, dicek PALING TERAKHIR.
function computeTvRawBasisWidth() {
  if (typeof window === 'undefined') return VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE];
  const screenWidth = window.screen && window.screen.width;
  if (screenWidth && screenWidth > 0) {
    return screenWidth;
  }
  return window.innerWidth;
}

// Basis lebar yang dipakai utk menghitung scale, tergantung viewMode.
function measureBasisWidth(viewMode) {
  if (typeof window === 'undefined') return VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE];
  if (viewMode === 'tv') {
    const raw = computeTvRawBasisWidth();
    const forced = readForcedTvWidth();
    return forced || raw;
  }
  // desktop/mobile: TIDAK diubah, tetap window.innerWidth seperti semula.
  return window.innerWidth;
}

// ==============================|| VIEW MODE DEBUG OVERLAY ||============================== //
// Aktif HANYA via ?__vmdebug=1 di URL (default TIDAK tampil). Overlay kecil
// pojok kanan-bawah, menampilkan metrik viewport/screen mentah supaya
// QA/owner bisa membuka URL ini langsung di TV fisik (mis. Sharp Aquos via
// TV Bro) dan mengirimkan screenshot angka-angka ini utk verifikasi lapangan
// sebelum & sesudah fix — kita tidak punya akses fisik ke TV tsb.
function ViewModeDebugOverlay({ viewMode, basisWidth, targetWidth, scale }) {
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    function readMetrics() {
      if (typeof window === 'undefined') return;
      setMetrics({
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        outerWidth: window.outerWidth,
        outerHeight: window.outerHeight,
        screenWidth: window.screen ? window.screen.width : null,
        screenHeight: window.screen ? window.screen.height : null,
        devicePixelRatio: window.devicePixelRatio,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
      });
    }
    readMetrics();
    window.addEventListener('resize', readMetrics);
    return () => window.removeEventListener('resize', readMetrics);
  }, []);

  if (!metrics) return null;

  const row = { margin: 0 };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 8,
        right: 8,
        zIndex: 999999,
        background: 'rgba(0,0,0,0.85)',
        color: '#0f0',
        fontFamily: 'monospace',
        fontSize: 12,
        lineHeight: 1.4,
        padding: '8px 10px',
        borderRadius: 6,
        maxWidth: '46vw',
        wordBreak: 'break-all',
        pointerEvents: 'none'
      }}
    >
      <p style={row}>[__vmdebug] viewMode={viewMode}</p>
      <p style={row}>innerWidth x innerHeight = {metrics.innerWidth} x {metrics.innerHeight}</p>
      <p style={row}>outerWidth x outerHeight = {metrics.outerWidth} x {metrics.outerHeight}</p>
      <p style={row}>screen.width x screen.height = {metrics.screenWidth} x {metrics.screenHeight}</p>
      <p style={row}>devicePixelRatio = {metrics.devicePixelRatio} (info saja, TIDAK dipakai di formula basisWidth)</p>
      {viewMode === 'tv' && (
        <p style={row}>
          basisWidth = screen.width({metrics.screenWidth}) ATAU innerWidth({metrics.innerWidth}) jika screen.width tidak tersedia
        </p>
      )}
      <p style={row}>basisWidth(used) = {basisWidth} | targetWidth = {targetWidth}</p>
      <p style={row}>scale = {Number.isFinite(scale) ? scale.toFixed(4) : scale}</p>
      <p style={row}>UA: {metrics.userAgent}</p>
    </div>
  );
}

ViewModeDebugOverlay.propTypes = {
  viewMode: PropTypes.oneOf(VALID_VIEW_MODES).isRequired,
  basisWidth: PropTypes.number,
  targetWidth: PropTypes.number,
  scale: PropTypes.number
};

// ==============================|| VIEW MODE SCALE STAGE ||============================== //
// Membungkus children dalam container lebar tetap sesuai `viewMode`, lalu
// menerapkan transform: scale(window.innerWidth / targetWidth) supaya hasil
// VISUAL selalu identik dengan desain target (1920/1440/390), berapa pun
// lebar window browser sungguhan — bekerja di desktop MAUPUN mobile browser,
// tidak bergantung pada dukungan <meta viewport>.
function ViewModeScaleStage({ viewMode, basisWidth, children }) {
  const contentRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [debugEnabled, setDebugEnabled] = useState(false);

  useEffect(() => {
    setDebugEnabled(isVmDebugEnabled());
  }, []);

  // Ukur tinggi konten natural (dirender pada lebar target tetap) supaya
  // container pembungkus luar bisa diset tingginya persis = tinggi hasil
  // scale, tidak ada area kosong/scroll aneh akibat transform.
  useEffect(() => {
    const node = contentRef.current;
    if (!node) return undefined;

    const measure = () => setContentHeight(node.scrollHeight || node.offsetHeight || 0);
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewMode]);

  const targetWidth = VIEW_MODE_WIDTH[viewMode] || VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE];
  const scale = basisWidth > 0 ? basisWidth / targetWidth : 1;
  const scaledHeight = contentHeight > 0 ? contentHeight * scale : undefined;

  return (
    <div style={{ width: '100%', height: scaledHeight, overflow: 'hidden' }}>
      <div
        ref={contentRef}
        style={{
          width: targetWidth,
          transform: `scale(${scale})`,
          transformOrigin: 'top left'
        }}
      >
        {children}
      </div>
      {debugEnabled && (
        <ViewModeDebugOverlay viewMode={viewMode} basisWidth={basisWidth} targetWidth={targetWidth} scale={scale} />
      )}
    </div>
  );
}

ViewModeScaleStage.propTypes = {
  viewMode: PropTypes.oneOf(VALID_VIEW_MODES).isRequired,
  basisWidth: PropTypes.number,
  children: PropTypes.node
};

// ==============================|| VIEW MODE PROVIDER ||============================== //

export function ViewModeProvider({ children }) {
  const [viewMode, setViewModeState] = useState(DEFAULT_VIEW_MODE);
  // SITEMON-001 FIX R23: basisWidth dipindah ke Provider (sebelumnya hidup di
  // dalam ViewModeScaleStage) supaya `scale` hasil turunannya bisa diexpose
  // lewat useViewMode() ke komponen halaman manapun (mis. site-monitoring
  // index.js) — dipakai utk menghitung tinggi halaman TANPA satuan vh (vh
  // selalu merujuk viewport FISIK, bukan ruang virtual 1920/1440/390px ini).
  // Formula scale ITU SENDIRI (measureBasisWidth/computeTvRawBasisWidth,
  // R20-R22) TIDAK diubah sama sekali, hanya dipindah lokasi state-nya.
  const [basisWidth, setBasisWidth] = useState(() => measureBasisWidth(DEFAULT_VIEW_MODE));

  // Baca localStorage sekali saat mount (client-only; SSR tetap default 'tv').
  useEffect(() => {
    setViewModeState(readStoredMode());
  }, []);

  // Basis lebar ASLI via resize listener — bukan CSS media query/breakpoint,
  // supaya scale mengikuti ukuran window fisik secara real-time. Untuk mode
  // 'tv' basisnya window.screen.width (lihat measureBasisWidth), mode
  // desktop/mobile tetap window.innerWidth seperti semula.
  useEffect(() => {
    function handleResize() {
      setBasisWidth(measureBasisWidth(viewMode));
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [viewMode]);

  const setViewMode = useCallback((mode) => {
    const next = VALID_VIEW_MODES.includes(mode) ? mode : DEFAULT_VIEW_MODE;
    setViewModeState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
      } catch {
        // ignore (private browsing / quota penuh) — mode tetap aktif di memori
      }
    }
  }, []);

  const targetWidth = VIEW_MODE_WIDTH[viewMode] || VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE];
  const scale = basisWidth > 0 ? basisWidth / targetWidth : 1;

  // value.scale: dipakai halaman (mis. site-monitoring/index.js) utk menghitung
  // tinggi page = window.innerHeight / scale — dalam ruang koordinat virtual
  // targetWidth, SELALU identik dgn 100vh lama saat scale===1 (kondisi normal
  // desktop/mobile sekarang, TIDAK regresi), tapi benar menyesuaikan ruang
  // virtual saat scale!==1 (mode TV, basisWidth fisik < targetWidth virtual).
  const value = useMemo(() => ({ viewMode, setViewMode, scale, targetWidth }), [viewMode, setViewMode, scale, targetWidth]);

  return (
    <ViewModeContext.Provider value={value}>
      <ViewModeScaleStage viewMode={viewMode} basisWidth={basisWidth}>
        {children}
      </ViewModeScaleStage>
    </ViewModeContext.Provider>
  );
}

ViewModeProvider.propTypes = {
  children: PropTypes.node
};

// ==============================|| HOOK ||============================== //

export function useViewMode() {
  return useContext(ViewModeContext);
}

export default ViewModeContext;
