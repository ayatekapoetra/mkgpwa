'use client';

// SITEMON-001 (3.3): Equipment & Spare Part — gabung 4 donut (HE Status, DT Status,
// Standby HE Detail, Standby DT Detail) → angka total di tengah + legend vertikal kanan.
// Pure SVG donut, NO reuse dari chart library (simpler, bukan scope reuse lain).

import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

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

function DonutSVG({ data, label, size = 60, centerText }) {
  const radius = size / 2 - 4;
  const circumference = 2 * Math.PI * radius;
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
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
      <Box sx={{ position: 'relative', width: `${size}px`, height: `${size}px` }}>
        <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', height: '100%' }}>
          {slices.map((s, i) => (
            <circle
              key={`${s.key}-${i}`}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={3.5}
              strokeDasharray={`${s.sliceLen} ${circumference}`}
              strokeDashoffset={-s.offset}
              strokeLinecap="round"
              opacity={0.9}
            />
          ))}
        </svg>
        {centerText && (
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
            <Typography sx={{ fontSize: 11, fontWeight: 900, color: '#fff' }}>{centerText}</Typography>
          </Box>
        )}
      </Box>
      <Typography sx={{ fontSize: 9, fontWeight: 700, textAlign: 'center', lineHeight: 1.1 }}>{label}</Typography>
    </Box>
  );
}

function LegendRow({ label, value, color }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.75 }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '2px', bgcolor: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 8, fontWeight: 600, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {LABEL_MAP[label] || label}
      </Typography>
      <Typography sx={{ fontSize: 9, fontWeight: 900, color: color, flexShrink: 0 }}>{value}</Typography>
    </Stack>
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
    <Stack direction="row" spacing={1.5} sx={{ height: '100%', p: 1 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, minWidth: 0 }}>
        <DonutSVG data={totals.heData} label="HE Status" size={70} centerText={totals.heTotal} />
        <DonutSVG data={totals.dtData} label="DT Status" size={70} centerText={totals.dtTotal} />
        <DonutSVG data={totals.shdData} label="Standby HE" size={70} centerText={totals.shdTotal} />
        <DonutSVG data={totals.sddData} label="Standby DT" size={70} centerText={totals.sddTotal} />
      </Box>

      <Stack direction="column" sx={{ flex: '0 0 120px', pl: 1, borderLeft: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontSize: 10, fontWeight: 900, mb: 1, color: '#fff' }}>RINGKASAN</Typography>

        {totals.heTotal > 0 && (
          <Box>
            <Typography sx={{ fontSize: 8, fontWeight: 700, mb: 0.5, opacity: 0.7 }}>HE STATUS ({totals.heTotal})</Typography>
            {Object.entries(totals.heData)
              .filter(([, v]) => v > 0)
              .map(([k, v]) => (
                <LegendRow key={k} label={k} value={v} color={COLORS[k]} />
              ))}
          </Box>
        )}

        {totals.dtTotal > 0 && (
          <Box sx={{ mt: totals.heTotal > 0 ? 1.5 : 0 }}>
            <Typography sx={{ fontSize: 8, fontWeight: 700, mb: 0.5, opacity: 0.7 }}>DT STATUS ({totals.dtTotal})</Typography>
            {Object.entries(totals.dtData)
              .filter(([, v]) => v > 0)
              .map(([k, v]) => (
                <LegendRow key={k} label={k} value={v} color={COLORS[k]} />
              ))}
          </Box>
        )}

        {(totals.shdTotal > 0 || totals.sddTotal > 0) && (
          <Box sx={{ mt: totals.heTotal > 0 || totals.dtTotal > 0 ? 1.5 : 0 }}>
            <Typography sx={{ fontSize: 8, fontWeight: 700, mb: 0.5, opacity: 0.7 }}>SPARE PART ({totals.shdTotal + totals.sddTotal})</Typography>
            {Object.entries(totals.shdData)
              .filter(([, v]) => v > 0)
              .map(([k, v]) => (
                <LegendRow key={`shd-${k}`} label={k} value={v} color={COLORS[k]} />
              ))}
            {Object.entries(totals.sddData)
              .filter(([, v]) => v > 0)
              .map(([k, v]) => (
                <LegendRow key={`sdd-${k}`} label={k} value={v} color={COLORS[k]} />
              ))}
          </Box>
        )}

        <Box sx={{ flex: 1 }} />
        <Box sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ fontSize: 9, fontWeight: 900, textAlign: 'center', color: '#27e879' }}>
            TOTAL<br />
            {totals.grandTotal}
          </Typography>
        </Box>
      </Stack>
    </Stack>
  );
}
