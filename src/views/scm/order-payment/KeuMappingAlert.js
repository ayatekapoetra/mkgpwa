"use client";

import NextLink from "next/link";
import { Alert, Link } from "@mui/material";

/**
 * Peringatan bila rekening/kas pembayar belum terpetakan ke akun KEU.
 * Data: `wallet.keu_mapping` dari GET /scm/order-payments/wallets (AccountingWalletMappingStatusService).
 * Hanya memperingatkan; posting tetap boleh — event akan tertahan lalu terkirim otomatis setelah mapping disetujui.
 */
export default function KeuMappingAlert({ wallet, sx }) {
  const mapping = wallet?.keu_mapping;
  if (!mapping?.warning) return null;

  const masterPath = wallet.type === "kas" ? "/akun-kas" : "/akun-bank";
  const severity = mapping.status === "PENDING_APPROVAL" ? "info" : "warning";

  return (
    <Alert severity={severity} sx={sx}>
      {mapping.warning}
      {mapping.status === "NO_CODE" ? (
        <>
          {" "}
          <Link component={NextLink} href={`${masterPath}/${wallet.id}`} underline="hover">
            Buka master {wallet.type === "kas" ? "Akun Kas" : "Akun Bank"}
          </Link>
        </>
      ) : null}
    </Alert>
  );
}
