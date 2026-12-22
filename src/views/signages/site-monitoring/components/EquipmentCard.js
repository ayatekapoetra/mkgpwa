'use client';

// SITEMON-001 (3.3): Equipment & Spare Part — 4 SUB-KARTU mandiri (HE Status,
// DT Status, Standby HE Detail, Standby DT Detail) disusun grid 2x2 memenuhi
// seluruh kartu. Tiap sub-kartu: donut kiri + legend kanan, border sendiri.
// Pure SVG donut, NO reuse dari chart library (simpler, bukan scope reuse lain).
//
// R6 FIX (koreksi arah PM, 22-Dec-2026): struktur SEBELUMNYA (1 grid 4-donut +
// 1 sidebar legend "RINGKASAN" gabungan) diganti total sesuai mockup owner —
// 4 sub-kartu TERPISAH (masing2 punya border, donut+legend sendiri), BUKAN lagi
// grid donut + sidebar terpisah. Ukuran donut RESPONSIVE per sub-kartu (ResizeObserver,
// pola sama dgn capacityRows measurement di FleetStatusBoardCard.js), bukan fixed 70px.

import { useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// DEFECT-4 FIX: field names SAMA PERSIS dgn response nyata endpoint signage site-monitoring
// (dicek via curl 21-Dec-2026). HE/DT status -> rows.summary.{operasi,breakdown,standby}
// (TIDAK ADA beroperasi/nostatus). Standby HE/DT detail -> rows.summary.{no_operator_driver,
// no_job,fuel,hujan,jalan_licin,public,arahan,commissioning} (TIDAK ADA dikirim/disewakan).
const COLORS = {
  beroperasi: '#27e879',
  standby: '#ffc928',
  breakdown: '#ff4664',
  no_operator_driver: '#ff4664',
  no_job: '#ffc928',
  fuel: '#27e879',
  hujan: '#4fc3f7',
  jalan_licin: '#9c6ade',
  public: '#64b5f6',
  arahan: '#ff9e58',
  commissioning: '#7f93a8'
};

const LABEL_MAP = {
  beroperasi: 'Beroperasi',
  standby: 'Standby',
  breakdown: 'Breakdown',
  no_operator_driver: 'No Opr/Driver',
  no_job: 'No Job',
  fuel: 'Fuel',
  hujan: 'Hujan',
  jalan_licin: 'Jalan Licin',
  public: 'Public',
  arahan: 'Arahan',
  commissioning: 'Commissioning'
};

function DonutSVG({ data, size = 60, centerText }) {
  // R15 FIX (pertebal donut, instruksi owner): stroke dinaikkan dari 0.07*size (max 8px) ke
  // 0.11*size (max 13px) agar donut besar (100-120px) terlihat jelas tebal; batas min dinaikkan
  // 3->5 supaya donut terkecil (36px) juga ikut lebih tebal tanpa menutup radius (radius tetap
  // >= size*0.25 di seluruh rentang 36-120px, diverifikasi visual di browser).
  const strokeWidth = Math.max(5, Math.min(13, size * 0.11));
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const centerFontSize = Math.max(9, Math.min(20, size * 0.18));
  let offset = 0;
  const slices = [];

  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;

  Object.entries(data).forEach(([key, value]) => {
    const percent = value / total;
    const sliceLen = circumference * percent;
    slices.push({
      key,
      sliceLen,
      offset,
      color: COLORS[key] || '#ccc',
      percent: Math.round(percent * 100)
    });
    offset += sliceLen;
  });

  return (
    <Box sx={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', height: '100%' }}>
        {slices.map((s, i) => (
          <circle
            key={`${s.key}-${i}`}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${s.sliceLen} ${circumference}`}
            strokeDashoffset={-s.offset}
            strokeLinecap="round"
            opacity={0.9}
          />
        ))}
      </svg>
      {centerText != null && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none'
          }}
        >
          <Typography sx={{ fontSize: centerFontSize, fontWeight: 900, color: '#fff' }}>{centerText}</Typography>
        </Box>
      )}
    </Box>
  );
}

function LegendRow({ label, value, color }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.5, minWidth: 0 }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '2px', bgcolor: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 8, fontWeight: 600, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {LABEL_MAP[label] || label}
      </Typography>
      <Typography sx={{ fontSize: 9, fontWeight: 900, color: color, flexShrink: 0 }}>{value}</Typography>
    </Stack>
  );
}

// R6 FIX: sub-kartu mandiri — border sendiri, donut kiri (responsive via
// ResizeObserver) + legend kanan. Mengisi penuh kuadrannya sendiri (100%x100%).
function EquipSubCard({ title, data, total }) {
  const boxRef = useRef(null);
  const [donutSize, setDonutSize] = useState(56);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      // Donut mengisi kolom kiri sub-kartu (~38% lebar), dibatasi juga oleh tinggi.
      const avail = Math.min(w * 0.4, h - 16);
      const next = Math.floor(Math.max(36, Math.min(120, avail)));
      setDonutSize((prev) => (Math.abs(prev - next) >= 2 ? next : prev));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, []);

  const entries = Object.entries(data).filter(([, v]) => v > 0);

  return (
    <Paper
      ref={boxRef}
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
        p: 1,
        height: '100%',
        width: '100%',
        minWidth: 0,
        minHeight: 0,
        bgcolor: 'transparent',
        backgroundImage: 'none',
        overflow: 'hidden'
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <DonutSVG data={data} size={donutSize} centerText={total} />
      </Box>

      <Stack direction="column" sx={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
        <Typography sx={{ fontSize: 9, fontWeight: 800, mb: 0.5, opacity: 0.75, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title.toUpperCase()} ({total})
        </Typography>
        {entries.length > 0 ? (
          entries.map(([k, v]) => <LegendRow key={k} label={k} value={v} color={COLORS[k]} />)
        ) : (
          <Typography sx={{ fontSize: 8, opacity: 0.5 }}>Tidak ada data</Typography>
        )}
      </Stack>
    </Paper>
  );
}

export default function EquipmentCard({ heStatus, dtStatus, standbyHeDetail, standbyDtDetail, loading, error, surfaceColor }) {
  const totals = useMemo(() => {
    // DEFECT-4 FIX: heStatus/dtStatus/standbyHeDetail/standbyDtDetail adalah OBJECT
    // (rows dari useGetSiteMonitoring*), BUKAN array -> baca langsung .summary (field
    // nyata, cek via curl), jangan Array.isArray() yg selalu false utk object.
    const he = heStatus?.summary || {};
    const dt = dtStatus?.summary || {};
    const shd = standbyHeDetail?.summary || {};
    const sdd = standbyDtDetail?.summary || {};

    const heData = {
      beroperasi: Number(he.operasi || 0),
      standby: Number(he.standby || 0),
      breakdown: Number(he.breakdown || 0)
    };
    const dtData = {
      beroperasi: Number(dt.operasi || 0),
      standby: Number(dt.standby || 0),
      breakdown: Number(dt.breakdown || 0)
    };
    const shdData = {
      no_operator_driver: Number(shd.no_operator_driver || 0),
      no_job: Number(shd.no_job || 0),
      fuel: Number(shd.fuel || 0),
      hujan: Number(shd.hujan || 0),
      jalan_licin: Number(shd.jalan_licin || 0),
      public: Number(shd.public || 0),
      arahan: Number(shd.arahan || 0),
      commissioning: Number(shd.commissioning || 0)
    };
    const sddData = {
      no_operator_driver: Number(sdd.no_operator_driver || 0),
      no_job: Number(sdd.no_job || 0),
      fuel: Number(sdd.fuel || 0),
      hujan: Number(sdd.hujan || 0),
      jalan_licin: Number(sdd.jalan_licin || 0),
      public: Number(sdd.public || 0),
      arahan: Number(sdd.arahan || 0),
      commissioning: Number(sdd.commissioning || 0)
    };

    const heTotal = Object.values(heData).reduce((a, b) => a + b, 0);
    const dtTotal = Object.values(dtData).reduce((a, b) => a + b, 0);
    const shdTotal = Object.values(shdData).reduce((a, b) => a + b, 0);
    const sddTotal = Object.values(sddData).reduce((a, b) => a + b, 0);
    const grandTotal = heTotal + dtTotal + shdTotal + sddTotal;

    return {
      heData,
      dtData,
      shdData,
      sddData,
      heTotal,
      dtTotal,
      shdTotal,
      sddTotal,
      grandTotal
    };
  }, [heStatus, dtStatus, standbyHeDetail, standbyDtDetail]);

  if (!heStatus && !dtStatus && !standbyHeDetail && !standbyDtDetail) {
    return (
      <Paper variant="outlined" sx={{ height: '100%', display: 'grid', placeItems: 'center', bgcolor: surfaceColor, backgroundImage: 'none' }}>
        <Typography color="text.secondary" sx={{ fontSize: 11 }}>
          {error ? 'Gagal memuat data equipment.' : loading ? 'Memuat data equipment...' : 'Belum ada data equipment.'}
        </Typography>
      </Paper>
    );
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 1, height: '100%', width: '100%', p: 1, minHeight: 0 }}>
      <EquipSubCard title="HE Status" data={totals.heData} total={totals.heTotal} />
      <EquipSubCard title="DT Status" data={totals.dtData} total={totals.dtTotal} />
      <EquipSubCard title="Standby HE" data={totals.shdData} total={totals.shdTotal} />
      <EquipSubCard title="Standby DT" data={totals.sddData} total={totals.sddTotal} />
    </Box>
  );
}
