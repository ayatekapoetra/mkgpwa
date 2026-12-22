'use client';

// SITEMON-001 (3.4): kartu Solar Keluar & Stock. v1 TIDAK ikut filter Area/Penyewa
// (keputusan PM pasca-audit BA, lihat PRD §3.7 & komentar kartu t_f8428fd4) — angka
// selalu agregat semua cabang Fuel aktif.
// FIX R24: instruksi owner — "Live alert hanya akan berisi solar keluar dan stock dan
// ditumpuk. Solar keluar diatas dan stock di bawah." direction="row" (sisi-sampingan)
// diubah jadi "column" (ditumpuk vertikal), Solar Keluar DI ATAS, Stock Tersisa DI BAWAH.

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

const numberFormatter = new Intl.NumberFormat('id-ID');

export default function SolarCard({ fuelSummary, loading, error, surfaceColor, tones }) {
  if (!fuelSummary) {
    return (
      <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <Typography color="text.secondary" sx={{ fontSize: 11 }}>
          {error ? 'Gagal memuat data solar.' : loading ? 'Memuat data solar...' : 'Belum ada data solar.'}
        </Typography>
      </Box>
    );
  }

  const dispensing = fuelSummary.dispensingTodayLiter || 0;
  const stock = fuelSummary.stockTotalLiter || 0;
  // Tidak ada field kapasitas tangki di kontrak v1 (fuel-summary) -> bar visual proporsi
  // stock terhadap total fuel bergerak hari ini (stock + dispensing), BUKAN persentase
  // kapasitas tangki riil. Murni indikator relatif, bukan klaim kapasitas.
  const movedTotal = stock + dispensing;
  const stockPercent = movedTotal > 0 ? Math.min(100, Math.round((stock / movedTotal) * 100)) : 0;

  return (
    <Stack direction="column" spacing={1.25} sx={{ height: '100%' }}>
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          p: 1.25,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: surfaceColor,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}
      >
        <Typography color="text.secondary" sx={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          Solar Keluar Hari Ini
        </Typography>
        <Typography sx={{ fontSize: 24, fontWeight: 900, mt: 0.3, color: tones.success }}>
          {numberFormatter.format(dispensing)} <Box component="span" sx={{ fontSize: 12, color: 'text.secondary' }}>L</Box>
        </Typography>
      </Box>

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          p: 1.25,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: surfaceColor,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}
      >
        <Typography color="text.secondary" sx={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          Stock Tersisa (semua tangki)
        </Typography>
        <Typography sx={{ fontSize: 24, fontWeight: 900, mt: 0.3, color: tones.info }}>
          {numberFormatter.format(stock)} <Box component="span" sx={{ fontSize: 12, color: 'text.secondary' }}>L</Box>
        </Typography>
        <Box sx={{ height: 8, borderRadius: 1, bgcolor: alpha(tones.divider, 0.5), overflow: 'hidden', mt: 1 }}>
          <Box sx={{ width: `${stockPercent}%`, height: '100%', bgcolor: tones.info }} />
        </Box>
      </Box>
    </Stack>
  );
}
