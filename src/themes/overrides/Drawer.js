// ==============================|| OVERRIDES - DRAWER ||============================== //

import { hideClosedAriaHidden } from './Modal';

export default function Drawer() {
  return {
    MuiDrawer: {
      styleOverrides: {
        // Lihat Modal.js: hanya drawer tertutup yang disembunyikan, agar drawer filter tidak
        // hilang saat menu Select di dalamnya dibuka.
        root: hideClosedAriaHidden,
        paper: {
          backgroundImage: 'none'
        }
      }
    }
  };
}
