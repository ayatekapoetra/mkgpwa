'use client';

import { Tooltip, Typography } from '@mui/material';
import { useWalletBalances, walletSourceKey } from 'api/wallet-balance';

const rupiah = (v) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);

/** Saldo buku dompet dari mkgkeu (POSTED); jurnal Disetujui yang belum di-post ditampilkan di tooltip. */
export default function WalletSaldoCell({ type, row }) {
  const { walletBalanceOf, walletBalancesAvailable, walletBalancesLoading } = useWalletBalances(row?.bisnis_id);
  if (walletBalancesLoading) return <Typography variant="caption" color="text.secondary">…</Typography>;
  if (!walletBalancesAvailable) {
    return (
      <Tooltip title="Saldo dari mkgkeu tidak tersedia saat ini">
        <Typography variant="caption" color="text.secondary">-</Typography>
      </Tooltip>
    );
  }
  const w = walletBalanceOf(walletSourceKey(type, row?.id));
  if (!w) {
    return (
      <Tooltip title="Dompet belum dipetakan di mkgkeu (Wallet Mapping)">
        <Typography variant="caption" color="text.secondary">-</Typography>
      </Tooltip>
    );
  }
  const pending = Number(w.pending_in) || Number(w.pending_out);
  return (
    <Tooltip
      title={pending ? `Menunggu posting: +${rupiah(w.pending_in)} / −${rupiah(w.pending_out)} → proyeksi ${rupiah(w.projected)}` : 'Saldo buku mkgkeu (jurnal sudah di-post)'}
    >
      <Typography variant="body2" sx={{ fontFamily: 'monospace', color: Number(w.balance) < 0 ? 'error.main' : undefined }} data-testid="wallet-saldo">
        {rupiah(w.balance)}
        {pending ? '*' : ''}
      </Typography>
    </Tooltip>
  );
}
