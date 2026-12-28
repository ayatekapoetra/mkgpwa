'use client';

// EVALMINING-001: kartu #3 "Perhitungan Stripping Ratio (SR) per Lokasi" — border tipis abu-abu
// DATAR (tanpa glow), tabel per pit (OB, Ore High, Ore Low, Limonit, Ore V.Low, SR, %Saprolit,
// %Limonit) + baris Total (R7/R8, PRD §5.3 & §9 AC-06).

import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { fmtNum, fmtRatio, fmtPct } from '../transform';

const COLUMNS = [
  { key: 'pit', label: 'Lokasi', align: 'left' },
  { key: 'ob', label: 'OB (MT)' },
  { key: 'ore_high', label: 'Ore High' },
  { key: 'ore_low', label: 'Ore Low' },
  { key: 'limonit', label: 'Limonit' },
  { key: 'ore_vlow', label: 'Ore V.Low' },
  { key: 'sr', label: 'SR' },
  { key: 'saprolit_pct', label: '%Saprolit' },
  { key: 'limonit_pct', label: '%Limonit' }
];

function cellValue(key, row) {
  if (key === 'pit') return row.pit;
  if (key === 'sr') return fmtRatio(row.sr);
  if (key === 'saprolit_pct') return fmtPct(row.saprolit_pct);
  if (key === 'limonit_pct') return fmtPct(row.limonit_pct);
  return fmtNum(row[key]);
}

export default function StrippingRatioTable({ rows, total }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const headerColor = theme.palette.warning.main || '#ffab00';

  return (
    <Paper
      variant="outlined"
      sx={{ borderColor: gridColor, boxShadow: 'none', bgcolor: dark ? '#0c1a29' : theme.palette.background.paper, borderRadius: 1.5, p: 1.25, height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, mb: 0.75, flexShrink: 0 }}>Perhitungan Stripping Ratio (SR) per Lokasi</Typography>
      <TableContainer sx={{ flex: 1, minHeight: 0 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {COLUMNS.map((c) => (
                <TableCell
                  key={c.key}
                  align={c.align || 'right'}
                  sx={{ fontWeight: 800, fontSize: 11.5, color: headerColor, bgcolor: dark ? '#0c1a29' : theme.palette.background.paper, borderColor: gridColor, whiteSpace: 'nowrap' }}
                >
                  {c.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {(rows || []).map((row) => (
              <TableRow key={row.pit}>
                {COLUMNS.map((c) => (
                  <TableCell key={c.key} align={c.align || 'right'} sx={{ fontSize: 12.5, borderColor: gridColor, fontWeight: c.key === 'pit' ? 700 : 400 }}>
                    {cellValue(c.key, row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {total && (
              <TableRow sx={{ bgcolor: dark ? alpha(theme.palette.common.white, 0.06) : alpha(theme.palette.common.black, 0.04) }}>
                {COLUMNS.map((c) => (
                  <TableCell key={c.key} align={c.align || 'right'} sx={{ fontSize: 12.5, borderColor: gridColor, fontWeight: 800 }}>
                    {c.key === 'pit' ? 'TOTAL' : cellValue(c.key, total)}
                  </TableCell>
                ))}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
