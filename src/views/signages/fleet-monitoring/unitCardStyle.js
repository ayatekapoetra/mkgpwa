// Gaya visual kotak unit (warna latar, border, glow, rivet, teks) yang dipakai bersama
// oleh mode daftar (EquipmentCardReadOnly) dan mode slide (SlideUnitBox). Fungsi murni.

const NEON = {
  beroperasi: { main: '#27e879', rgb: '39,232,121' },
  standby: { main: '#ffc928', rgb: '255,201,40' },
  breakdown: { main: '#ff4664', rgb: '255,70,100' },
  nostatus: { main: '#7f93a8', rgb: '127,147,168' }
};

export const RIVET_KEYS = ['tl', 'tr', 'bl', 'br'];

export function getNeon(status) {
  return NEON[String(status || '').toLowerCase()] || NEON.nostatus;
}

export function getUnitCardVisual(status, darkMode) {
  const neon = getNeon(status);
  const { rgb } = neon;
  return {
    neon,
    background: darkMode
      ? `linear-gradient(145deg, rgba(${rgb},0.05) 0%, rgba(8,24,38,0.96) 52%, rgba(${rgb},0.12) 100%)`
      : `linear-gradient(145deg, #ffffff 0%, rgba(${rgb},0.08) 100%)`,
    boxShadow: darkMode
      ? `inset 0 0 18px rgba(${rgb},0.12), 0 0 7px rgba(${rgb},0.7), 0 0 18px rgba(${rgb},0.28), 0 8px 18px rgba(0,0,0,0.28)`
      : `inset 0 0 14px rgba(${rgb},0.08), 0 0 6px rgba(${rgb},0.42), 0 7px 15px rgba(24,39,52,0.12)`,
    hoverShadow: `inset 0 0 22px rgba(${rgb},0.16), 0 0 10px rgba(${rgb},0.8), 0 0 24px rgba(${rgb},0.38), 0 10px 20px rgba(0,0,0,0.28)`,
    glowOpacity: darkMode ? 0.75 : 0.38,
    innerRing: `inset 0 0 0 1px rgba(${rgb},0.2)`,
    rivetBg: darkMode ? '#07111d' : '#dce3e9',
    rivetBorder: `rgba(${rgb},0.72)`,
    rivetShadow: `inset 0 0 2px rgba(255,255,255,0.55), 0 0 4px rgba(${rgb},0.48)`,
    codeColor: darkMode ? '#f5f9fc' : 'text.primary',
    codeShadow: darkMode ? '0 1px 4px rgba(0,0,0,0.8)' : 'none',
    subColor: neon.main,
    subShadow: `0 0 8px rgba(${rgb},0.7)`
  };
}

// sx kotak (tanpa ukuran): latar, border, glow, pseudo-element glow/ring.
export function getUnitCardSx(status, darkMode) {
  const v = getUnitCardVisual(status, darkMode);
  return {
    position: 'relative',
    overflow: 'hidden',
    border: '1px solid',
    borderColor: v.neon.main,
    background: v.background,
    boxShadow: v.boxShadow,
    '&::before': {
      content: '""', position: 'absolute', left: '18%', right: '18%', bottom: -2, height: 5,
      borderRadius: '50%', bgcolor: v.neon.main, filter: 'blur(5px)', opacity: v.glowOpacity
    },
    '&::after': {
      content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit',
      boxShadow: v.innerRing, pointerEvents: 'none'
    }
  };
}

// sx satu rivet; `offset` & `size` bisa angka (px) atau string (mis. vw).
export function getRivetSx(status, darkMode, key, { offset = 5, size = 5 } = {}) {
  const v = getUnitCardVisual(status, darkMode);
  const pos = {
    tl: { top: offset, left: offset },
    tr: { top: offset, right: offset },
    bl: { bottom: offset, left: offset },
    br: { bottom: offset, right: offset }
  }[key];
  return {
    position: 'absolute', ...pos, width: size, height: size, borderRadius: '50%',
    bgcolor: v.rivetBg, border: '1px solid', borderColor: v.rivetBorder, boxShadow: v.rivetShadow, zIndex: 2
  };
}
