'use client';

// SIGNAGE-VIEWMODE-001: context yang memaksa <meta name="viewport"> sesuai mode
// pilihan user (TV/Desktop/Mobile), supaya breakpoint MUI (useMediaQuery) existing
// di seluruh panel signage menghitung berdasarkan viewport yang DIKLAIM, bukan
// resolusi fisik yang kadang salah dilaporkan browser TV (TV Bro di Google TV).
// Tidak mengubah logic breakpoint/komponen existing manapun — pure additive.

import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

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

function applyViewportMeta(mode) {
  if (typeof document === 'undefined') return;
  const width = VIEW_MODE_WIDTH[mode] || VIEW_MODE_WIDTH[DEFAULT_VIEW_MODE];
  let meta = document.querySelector('meta[name="viewport"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'viewport');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', `width=${width}, initial-scale=1`);
}

// ==============================|| VIEW MODE PROVIDER ||============================== //

export function ViewModeProvider({ children }) {
  const [viewMode, setViewModeState] = useState(DEFAULT_VIEW_MODE);

  // Baca localStorage sekali saat mount (client-only; SSR tetap default 'tv').
  useEffect(() => {
    setViewModeState(readStoredMode());
  }, []);

  // Pasang/perbarui <meta name="viewport"> setiap kali mode berubah (termasuk saat mount).
  useEffect(() => {
    applyViewportMeta(viewMode);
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

  const value = useMemo(() => ({ viewMode, setViewMode }), [viewMode, setViewMode]);

  return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>;
}

ViewModeProvider.propTypes = {
  children: PropTypes.node
};

// ==============================|| HOOK ||============================== //

export function useViewMode() {
  return useContext(ViewModeContext);
}

export default ViewModeContext;
