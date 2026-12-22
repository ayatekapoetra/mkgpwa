'use client';

// SITEMON-001 (3.6): kartu Live Alert — marquee 1 baris, konten dihitung otomatis dari
// data Fleet Status Board (liveAlert.js, fungsi murni) — BUKAN teks hardcoded (AC-10).

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { keyframes } from '@mui/material/styles';

import { buildLiveAlertSegments } from '../liveAlert';
import SolarCard from './SolarCard';

const tickerScroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(-100%); }
`;

const TONE_COLOR = { red: '#ff8a9b', yellow: '#ffe484', grey: '#c7d2db' };
const TONE_DOT = { red: '🔴', yellow: '🟡', grey: '⚪' };

export default function LiveAlertCard({ rows, updatedLabel, fuelSummary, loadingFuel, errorFuel, surfaceColor, tones }) {
  const segments = buildLiveAlertSegments(rows);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, gap: 1 }}>
      <Box
        sx={{
          flexShrink: 0,
          borderRadius: '0.6vw',
          border: '2px solid #ff1744',
          boxShadow: '0 0 16px rgba(255,23,68,0.5), inset 0 0 14px rgba(255,23,68,0.08)',
          bgcolor: '#000',
          overflow: 'hidden',
          py: '0.9vw',
          px: '1vw'
        }}
      >
        <Box sx={{ overflow: 'hidden', whiteSpace: 'nowrap', width: '100%' }}>
          <Box
            sx={{
              display: 'inline-block',
              whiteSpace: 'nowrap',
              paddingLeft: '100%',
              animation: `${tickerScroll} 22s linear infinite`,
              fontSize: '17px',
              fontWeight: 900,
              fontStyle: 'italic'
            }}
          >
            {segments.map((segment, i) => (
              <Box key={`${segment.tone}-${i}`} component="span" sx={{ color: TONE_COLOR[segment.tone] || '#fff' }}>
                {TONE_DOT[segment.tone] || ''}&nbsp;{segment.text}
                {i < segments.length - 1 && (
                  <Box component="span" sx={{ color: '#4a6075', fontStyle: 'normal', mx: '16px' }}>
                    •
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        <SolarCard fuelSummary={fuelSummary} loading={loadingFuel} error={errorFuel} surfaceColor={surfaceColor} tones={tones} />
      </Box>

      <Stack direction="row" justifyContent="center" sx={{ flexShrink: 0 }}>
        <Typography sx={{ fontSize: '0.6vw', color: 'text.secondary' }}>
          Update terakhir {updatedLabel} · sumber: Fleet Status Board
        </Typography>
      </Stack>
    </Box>
  );
}
