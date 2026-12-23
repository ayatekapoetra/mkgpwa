'use client';

// SITEMON-001 FIX R30 (Mobile): split EquipmentCard (4 sub-kartu donut HE/DT status+standby
// digabung dalam 1 grid 2x2 di TV/Desktop) jadi 4 halaman mobile terpisah — Page 4 HE Status,
// Page 5 Standby HE, Page 6 DT Status, Page 7 Standby DT — satu donut penuh per halaman, sesuai
// instruksi owner. TIDAK memodifikasi EquipmentCard.js (dipakai TV & Desktop, NOL PERUBAHAN):
// DonutSVG/LegendRow/COLORS/LABEL_MAP/totals memo DIDUPLIKASI PERSIS dari EquipmentCard.js
// (pola duplikasi sama seperti groupFleetBoardByCategory.js, R28), hanya ukuran donut & layout
// disesuaikan supaya mengisi 1 halaman penuh mobile (bukan 1 dari 4 kuadran kecil).

import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// Duplikat PERSIS dari EquipmentCard.js.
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

// Duplikat totals memo dari EquipmentCard.js (DEFECT-4: field nyata .summary.{operasi,breakdown,
// standby} utk HE/DT status; .summary.{no_operator_driver,no_job,fuel,hujan,jalan_licin,public,
// arahan,commissioning} utk standby detail).
export function useMobileEquipmentTotals(heStatus, dtStatus, standbyHeDetail, standbyDtDetail) {
  return useMemo(() => {
    const he = heStatus?.summary || {};
    const dt = dtStatus?.summary || {};
    const shd = standbyHeDetail?.summary || {};
    const sdd = standbyDtDetail?.summary || {};

    const heData = { beroperasi: Number(he.operasi || 0), standby: Number(he.standby || 0), breakdown: Number(he.breakdown || 0) };
    const dtData = { beroperasi: Number(dt.operasi || 0), standby: Number(dt.standby || 0), breakdown: Number(dt.breakdown || 0) };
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

    return { heData, dtData, shdData, sddData, heTotal, dtTotal, shdTotal, sddTotal };
  }, [heStatus, dtStatus, standbyHeDetail, standbyDtDetail]);
}

// Duplikat DonutSVG dari EquipmentCard.js — ukuran default lebih besar (full-page mobile,
// bukan 1 dari 4 kuadran kecil).
function DonutSVG({ data, size = 170, centerText }) {
  const strokeWidth = Math.max(5, Math.min(26, size * 0.11));
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const centerFontSize = Math.max(9, Math.min(34, size * 0.18));
  let offset = 0;
  const slices = [];
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;

  Object.entries(data).forEach(([key, value]) => {
    const percent = value / total;
    const sliceLen = circumference * percent;
    slices.push({ key, sliceLen, offset, color: COLORS[key] || '#ccc' });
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
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <Typography sx={{ fontSize: centerFontSize, fontWeight: 900, color: '#fff' }}>{centerText}</Typography>
        </Box>
      )}
    </Box>
  );
}

function LegendRow({ label, value, color }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75, minWidth: 0 }}>
      <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 12, fontWeight: 700, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {LABEL_MAP[label] || label}
      </Typography>
      <Typography sx={{ fontSize: 13, fontWeight: 900, color, flexShrink: 0 }}>{value}</Typography>
    </Stack>
  );
}

// Page 4/5/6/7 mobile — satu donut penuh 1 halaman.
export default function MobileEquipmentDonutPage({ title, data, total, loading, error }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0);

  if (total === 0 && (loading || error)) {
    return (
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <Typography color="text.secondary" sx={{ fontSize: 12 }}>
          {error ? 'Gagal memuat data equipment.' : 'Memuat data equipment...'}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2.5, minHeight: 0, p: 1.5 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 900, letterSpacing: 0.8, textAlign: 'center' }}>
        {title.toUpperCase()} ({total})
      </Typography>
      <DonutSVG data={data} size={170} centerText={total} />
      <Stack sx={{ width: '100%', maxWidth: 300 }}>
        {entries.length > 0 ? (
          entries.map(([k, v]) => <LegendRow key={k} label={k} value={v} color={COLORS[k]} />)
        ) : (
          <Typography sx={{ fontSize: 11, opacity: 0.5, textAlign: 'center' }}>Tidak ada data</Typography>
        )}
      </Stack>
    </Box>
  );
}
