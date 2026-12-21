'use client';

// SIGNAGE-VIEWMODE-001: segmented control TV/Desktop/Mobile dipasang di header
// filter bar tiap panel signage. Styling mengikuti pola filter button existing
// (compact, dark-theme), bukan desain baru. Tidak bentrok dengan toggle mode
// presentasi existing (Start/Stop) — state terpisah via useViewMode().

import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';

import { VALID_VIEW_MODES, useViewMode } from 'contexts/ViewModeContext';

const LABELS = {
  tv: 'TV',
  desktop: 'Desktop',
  mobile: 'Mobile'
};

const TOOLTIPS = {
  tv: 'Paksa tampilan layar TV (1920px) — abaikan ukuran browser asli',
  desktop: 'Paksa tampilan layar Desktop (1440px)',
  mobile: 'Paksa tampilan layar Mobile (390px)'
};

// ==============================|| VIEW MODE SWITCHER ||============================== //

export default function ViewModeSwitcher({ size = 'small', sx }) {
  const { viewMode, setViewMode } = useViewMode();

  const handleChange = (event, nextMode) => {
    if (nextMode) setViewMode(nextMode);
  };

  return (
    <ToggleButtonGroup
      value={viewMode}
      exclusive
      onChange={handleChange}
      size={size}
      aria-label="Mode tampilan panel signage"
      sx={{
        '& .MuiToggleButton-root': {
          px: 1,
          py: 0.25,
          fontSize: 10,
          fontWeight: 700,
          lineHeight: 1.4,
          textTransform: 'none'
        },
        ...sx
      }}
    >
      {VALID_VIEW_MODES.map((mode) => (
        <ToggleButton key={mode} value={mode} aria-label={`Mode ${LABELS[mode]}`}>
          <Tooltip title={TOOLTIPS[mode]}>
            <span>{LABELS[mode]}</span>
          </Tooltip>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
