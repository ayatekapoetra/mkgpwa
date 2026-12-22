// ==============================|| OVERRIDES - MODAL ||============================== //

/**
 * Modal yang TERTUTUP (keepMounted) dan ditandai aria-hidden tidak boleh menahan klik.
 *
 * Hanya berlaku saat `open` false: MUI juga memberi aria-hidden="true" pada modal yang
 * sedang TERBUKA ketika modal lain (menu Select, Dialog) dibuka di atasnya. Jika aturan ini
 * berlaku tanpa syarat, drawer filter/dialog ikut hilang saat user membuka pilihan Select.
 */
export const hideClosedAriaHidden = ({ ownerState }) =>
  ownerState?.open
    ? {}
    : {
        '&[aria-hidden="true"]': {
          pointerEvents: 'none !important',
          visibility: 'hidden !important'
        }
      };

export default function Modal() {
  return {
    MuiModal: {
      styleOverrides: {
        root: hideClosedAriaHidden
      }
    }
  };
}
