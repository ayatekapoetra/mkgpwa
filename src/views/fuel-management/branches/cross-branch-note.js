'use client';

import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';

import { tankBranchInfo } from './utils';

// FUEL-008: di pilihan tangki TUJUAN Transfer, tampilkan nama cabang tangki terpilih + label kecil "Lintas cabang".
export default function CrossBranchNote({ selected }) {
  const { nama, lintas } = tankBranchInfo(selected);
  if (!selected || (!nama && !lintas)) return null;
  return (
    <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }} data-testid="transfer-dest-branch">
      {nama ? `Cabang ${nama}` : ''}
      {lintas && <Chip size="small" color="warning" variant="light" label="Lintas cabang" sx={{ height: 20 }} />}
    </Typography>
  );
}
