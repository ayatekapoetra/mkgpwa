'use client';

// SITEMON-001 (3.6) + FIX R24: kartu Live Alert disederhanakan atas instruksi owner —
// running text/marquee dipindah ke header (lihat components/LiveAlertTicker.js, dipakai
// di index.js header), kartu ini sekarang HANYA berisi Solar Keluar + Stock Tersisa,
// ditumpuk vertikal (lihat SolarCard.js direction="column").

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import SolarCard from './SolarCard';

export default function LiveAlertCard({ updatedLabel, fuelSummary, loadingFuel, errorFuel, surfaceColor, tones }) {
  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, gap: 1 }}>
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
