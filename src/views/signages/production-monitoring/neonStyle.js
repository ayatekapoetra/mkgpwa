// PRODMON-001 REV-1: gaya neon glowing kartu ringkasan (meniru fleet-monitoring/unitCardStyle.js).
// Fungsi murni; warna glow = warna aksen kartu (hex / rgb() dari tema).

export function toRgb(color) {
  const s = String(color || '').trim();
  let m = s.match(/^#([0-9a-f]{3})$/i);
  if (m) return m[1].split('').map((c) => parseInt(c + c, 16)).join(',');
  m = s.match(/^#([0-9a-f]{6})/i);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(',');
  m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  if (m) return `${m[1]},${m[2]},${m[3]}`;
  return '127,147,168';
}

// Nilai kosong / nol ("0", "0%", "-") => kartu dibuat lebih redup (tetap berwarna).
export function isZeroValue(value) {
  const s = String(value ?? '').trim();
  if (s === '' || s === '-' || s === '—') return true;
  return /\d/.test(s) && Number(s.replace(/[^0-9.-]/g, '')) === 0;
}

// intensity: pengali tambahan utk kekuatan glow (default 1 = PERSIS perilaku lama,
// backward-compat; panel breakdown pakai nilai lebih tinggi, mis. 2.5 — lihat
// BRKDWN-REFRESH-001 t_2ee8d6a4). Opacity di-clamp max 1 agar tidak invalid CSS.
export function getNeonCardVisual(accent, darkMode, dim = false, intensity = 1) {
  const rgb = toRgb(accent);
  const k = (dim ? 0.55 : 1) * intensity;
  const a = (n) => Math.min(1, Math.round(n * k * 100) / 100);
  // Background gradient (beda dari boxShadow/glow) SENGAJA TIDAK ikut diredupkan oleh
  // `dim` di kode lama — hanya `intensity` yang boleh mengubahnya, agar default
  // intensity=1 tetap byte-identical dgn perilaku lama utk dim=true (zero-value card).
  const bg = (n) => Math.min(1, Math.round(n * intensity * 100) / 100);
  return {
    rgb,
    main: accent,
    background: darkMode
      ? `linear-gradient(145deg, rgba(${rgb},${bg(0.05)}) 0%, rgba(8,24,38,0.96) 52%, rgba(${rgb},${bg(0.12)}) 100%)`
      : `linear-gradient(145deg, #ffffff 0%, rgba(${rgb},${bg(0.08)}) 100%)`,
    boxShadow: darkMode
      ? `inset 0 0 18px rgba(${rgb},${a(0.12)}), 0 0 7px rgba(${rgb},${a(0.7)}), 0 0 18px rgba(${rgb},${a(0.28)}), 0 8px 18px rgba(0,0,0,0.28)`
      : `inset 0 0 14px rgba(${rgb},${a(0.08)}), 0 0 6px rgba(${rgb},${a(0.42)}), 0 7px 15px rgba(24,39,52,0.12)`,
    glowOpacity: a(darkMode ? 0.75 : 0.38),
    innerRing: `inset 0 0 0 1px rgba(${rgb},${a(0.2)})`,
    labelShadow: darkMode ? `0 0 8px rgba(${rgb},${a(0.7)})` : 'none',
    valueColor: darkMode ? '#f5f9fc' : 'text.primary',
    valueShadow: darkMode ? '0 1px 4px rgba(0,0,0,0.8)' : 'none'
  };
}

// sx kartu (tanpa ukuran/padding): latar, border penuh neon, glow, pseudo-element.
export function getNeonCardSx(accent, darkMode, dim = false, intensity = 1) {
  const v = getNeonCardVisual(accent, darkMode, dim, intensity);
  return {
    position: 'relative',
    overflow: 'hidden',
    border: '1px solid',
    borderColor: v.main,
    background: v.background,
    boxShadow: v.boxShadow,
    '&::before': {
      content: '""', position: 'absolute', left: '18%', right: '18%', bottom: -2, height: 5,
      borderRadius: '50%', backgroundColor: v.main, filter: 'blur(5px)', opacity: v.glowOpacity, pointerEvents: 'none'
    },
    '&::after': {
      content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit',
      boxShadow: v.innerRing, pointerEvents: 'none'
    }
  };
}
