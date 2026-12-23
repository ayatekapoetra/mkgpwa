'use client';

// SITEMON-001 FIX R24: ticker Live Alert dipindah dari LiveAlertCard ke header (instruksi
// owner — lihat kartu t_277ff0d7). Logic & styling marquee SAMA PERSIS dengan versi lama di
// LiveAlertCard.js (extract jadi komponen reusable), hanya ukuran py/px/fontSize dikecilkan
// supaya muat sejajar vertikal dengan judul "SITE MONITORING" & filter row di header (yang
// tingginya ~40px, lihat TextField size="small" di index.js) tanpa membuat header jadi tinggi.
// Tetap auto-generate dari buildLiveAlertSegments(rows) — data fleet real, BUKAN hardcode (AC-10).

import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

import { buildLiveAlertSegments } from '../liveAlert';

const tickerScroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(-100%); }
`;

const TONE_COLOR = { red: '#ff8a9b', yellow: '#ffe484', grey: '#c7d2db' };
const TONE_DOT = { red: '🔴', yellow: '🟡', grey: '⚪' };

export default function LiveAlertTicker({ rows }) {
  const segments = buildLiveAlertSegments(rows);

  return (
    <Box
      sx={{
        minWidth: 0,
        borderRadius: '0.6vw',
        border: '2px solid #ff1744',
        boxShadow: '0 0 16px rgba(255,23,68,0.5), inset 0 0 14px rgba(255,23,68,0.08)',
        bgcolor: '#000',
        overflow: 'hidden',
        py: '0.45vw',
        px: '0.8vw'
      }}
    >
      <Box sx={{ overflow: 'hidden', whiteSpace: 'nowrap', width: '100%' }}>
        <Box
          sx={{
            display: 'inline-block',
            whiteSpace: 'nowrap',
            paddingLeft: '100%',
            animation: `${tickerScroll} 22s linear infinite`,
            fontSize: '14px',
            fontWeight: 900,
            fontStyle: 'italic'
          }}
        >
          {segments.map((segment, i) => (
            <Box key={`${segment.tone}-${i}`} component="span" sx={{ color: TONE_COLOR[segment.tone] || '#fff' }}>
              {TONE_DOT[segment.tone] || ''}&nbsp;{segment.text}
              {i < segments.length - 1 && (
                <Box component="span" sx={{ color: '#4a6075', fontStyle: 'normal', mx: '14px' }}>
                  •
                </Box>
              )}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
