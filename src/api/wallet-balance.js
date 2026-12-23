import useSWR from 'swr';
import { useMemo } from 'react';
import { fetcher } from 'utils/axios';

/**
 * PRD-KEU-ENT-001 §18.6a — saldo kas/bank per dompet dari buku besar mkgkeu (be: /akunting/wallet-balances,
 * cache ±60 detik). Saldo mas_banks/mas_kas lama tidak dipakai lagi untuk tampilan.
 * Respons: { available, wallets: [{ source_key: 'BANK:1'|'KAS:12', balance, pending_in, pending_out, projected }] }.
 */
export const walletSourceKey = (type, id) => `${type === 'kas' || type === 'CASH' || type === 'KAS' ? 'KAS' : 'BANK'}:${id}`;

export const useWalletBalances = (bisnisId) => {
  const key = bisnisId ? `/akunting/wallet-balances?bisnis_id=${encodeURIComponent(bisnisId)}` : null;
  const { data, isLoading, error, mutate } = useSWR(key, fetcher, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 60000
  });
  return useMemo(() => {
    const rows = data?.rows || null;
    const byKey = new Map((rows?.wallets || []).map((w) => [w.source_key, w]));
    return {
      walletBalances: rows,
      walletBalanceOf: (sourceKey) => byKey.get(sourceKey) || null,
      walletBalancesAvailable: Boolean(rows?.available),
      walletBalancesLoading: isLoading,
      walletBalancesError: error,
      walletBalancesMutate: mutate
    };
  }, [data, error, isLoading, mutate]);
};
