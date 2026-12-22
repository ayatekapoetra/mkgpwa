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
  setViewMode: () => {}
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

// ==============================|| VIEW MODE SCALE STAGE ||============================== //
// Membungkus children dalam container lebar tetap sesuai `viewMode`, lalu
// menerapkan transform: scale(window.innerWidth / targetWidth) supaya hasil
// VISUAL selalu identik dengan desain target (1920/1440/390), berapa pun
// lebar window browser sungguhan — bekerja di desktop MAUPUN mobile browser,
// tidak bergantung pada dukungan <meta viewport>.
function ViewModeScaleStage({ viewMode, children }) {
  const contentRef = useRef(null);
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE]
  );
  const [contentHeight, setContentHeight] = useState(0);

  // Lebar window ASLI via resize listener — bukan CSS media query/breakpoint,
  // supaya scale mengikuti ukuran window fisik secara real-time.
  useEffect(() => {
    function handleResize() {
      setWindowWidth(window.innerWidth);
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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
  const scale = windowWidth > 0 ? windowWidth / targetWidth : 1;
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
    </div>
  );
}

ViewModeScaleStage.propTypes = {
  viewMode: PropTypes.oneOf(VALID_VIEW_MODES).isRequired,
  children: PropTypes.node
};

// ==============================|| VIEW MODE PROVIDER ||============================== //

export function ViewModeProvider({ children }) {
  const [viewMode, setViewModeState] = useState(DEFAULT_VIEW_MODE);

  // Baca localStorage sekali saat mount (client-only; SSR tetap default 'tv').
  useEffect(() => {
    setViewModeState(readStoredMode());
  }, []);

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

  const value = useMemo(() => ({ viewMode, setViewMode }), [viewMode, setViewMode]);

  return (
    <ViewModeContext.Provider value={value}>
      <ViewModeScaleStage viewMode={viewMode}>{children}</ViewModeScaleStage>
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
