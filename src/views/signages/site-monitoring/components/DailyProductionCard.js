'use client';

// SITEMON-001 (3.2): kartu Daily — gaya combo chart Production Monitoring slide 3/4.
// REUSE PENUH: normalizeSummary/SLIDE_INTERVAL_SECONDS (prodmonTransform.js, fungsi murni),
// HourlySlide (components/Slides.js) — TIDAK ada logic baru/duplikat di sini, hanya
// auto-toggle kind ore<->ob setiap 15 detik (AC-03).
// SITEMON-001 FIX (DEFECT-2): panel ini publik (lihat src/middleware.js publicRoutes), jadi
// endpoint produksi HARUS yang publik (tanpa JWT) — useProductionMonitoring (ber-auth, 401
// tanpa token) diganti useGetSiteMonitoringProductionSummary (BE commit 58da5044, response
// struktur identik sehingga normalizeSummary tidak berubah).

import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

import { useGetSiteMonitoringProductionSummary } from 'api/site-monitoring';
import { SLIDE_INTERVAL_SECONDS, normalizeSummary } from '../../production-monitoring/prodmonTransform';
import { HourlySlide } from '../../production-monitoring/components/Slides';

export default function DailyProductionCard({ filters, ui, surfaceColor }) {
  const params = useMemo(
    () => ({ date_ops: filters.date_ops, area: filters.area || 'all', penyewa_id: filters.penyewa_id || 'all' }),
    [filters]
  );
  const summary = useGetSiteMonitoringProductionSummary(params, Boolean(filters.date_ops));
  const data = useMemo(() => normalizeSummary(summary.raw), [summary.raw]);
  const [kind, setKind] = useState('ore');

  useEffect(() => {
    const timer = window.setInterval(() => setKind((prev) => (prev === 'ore' ? 'ob' : 'ore')), SLIDE_INTERVAL_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!data) {
    return (
      <Paper variant="outlined" sx={{ height: '100%', display: 'grid', placeItems: 'center', bgcolor: surfaceColor, backgroundImage: 'none' }}>
        <Typography color="text.secondary" sx={{ fontSize: 11 }}>
          {summary.error ? 'Gagal memuat data production.' : 'Memuat data production...'}
        </Typography>
      </Paper>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <HourlySlide data={data} ui={ui} fit kind={kind} compactKpi />
    </Box>
  );
}
