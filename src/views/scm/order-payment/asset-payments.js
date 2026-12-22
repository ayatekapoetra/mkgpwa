"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert, Box, Button, Chip, CircularProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from "@mui/material";

import { useAssetPayments } from "api/asset-purchases";
import { date, humanize, money } from "views/asset-purchases/presentation";
import { StatusChip } from "views/asset-purchases/shared";

/** Filter status tab Pembayaran Aset. "Antrean kasir" = sudah disetujui, menunggu dieksekusi. */
export const ASSET_PAYMENT_VIEWS = [
  { key: "queue", label: "Antrean kasir", status: "APPROVED" },
  { key: "approval", label: "Menunggu persetujuan", status: "DRAFT,SUBMITTED" },
  { key: "paid", label: "Sudah dibayar", status: "EXECUTED,VERIFIED,POSTED" },
  { key: "all", label: "Semua", status: "" },
];

/** Jumlah antrean kasir (badge tab). */
export function useAssetPaymentQueueCount(params, active) {
  const result = useAssetPayments({ status: "APPROVED", business_id: params.bisnis_id || "" }, active);
  return result.error ? 0 : result.rows.length;
}

/**
 * Daftar baca-saja instruksi pembayaran aset (angsuran leasing, DP, biaya perolehan) di /orders-payments.
 * Data dari trx_instruksi_pembayaran_aset, bukan trx_pembayarans. Eksekusi/aksi tetap di halaman instruksi aset.
 */
export default function AssetPaymentList({ params }) {
  const [view, setView] = useState("queue");
  const current = ASSET_PAYMENT_VIEWS.find((row) => row.key === view) || ASSET_PAYMENT_VIEWS[0];
  const query = useMemo(
    () => ({ status: current.status, business_id: params.bisnis_id || "", q: params.q || "" }),
    [current.status, params.bisnis_id, params.q],
  );
  const { rows, loading, error, mutate } = useAssetPayments(query, true);
  const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const forbidden = error?.status === 403 || error?.response?.status === 403;

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Pembayaran angsuran leasing, DP, dan biaya perolehan aset. Dicatat di modul Pembelian Aset (bukan faktur
        pemasok), sehingga jurnalnya memisahkan pokok hutang leasing dan bunga. Klik <b>Buka</b> untuk menyetujui
        atau mengeksekusi; saldo kas/bank berkurang saat dieksekusi.
      </Alert>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1}>
        <Stack direction="row" gap={1} flexWrap="wrap">
          {ASSET_PAYMENT_VIEWS.map((row) => (
            <Chip key={row.key} label={row.label} color={row.key === view ? "primary" : "default"} variant={row.key === view ? "filled" : "outlined"} onClick={() => setView(row.key)} />
          ))}
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {rows.length} instruksi · <b>{money(total)}</b>
        </Typography>
      </Stack>

      {loading ? (
        <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
      ) : forbidden ? (
        <Alert severity="warning">Anda tidak memiliki akses baca Pembelian Aset.</Alert>
      ) : error ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => mutate()}>Coba lagi</Button>}>
          Gagal memuat pembayaran aset. {error?.message || ""}
        </Alert>
      ) : !rows.length ? (
        <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>Tidak ada instruksi pembayaran aset untuk filter ini.</Typography>
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{ "& th, & td": { whiteSpace: "nowrap" } }}>
            <TableHead>
              <TableRow>
                <TableCell>No. instruksi</TableCell>
                <TableCell>Jatuh tempo</TableCell>
                <TableCell>Pengajuan / kontrak</TableCell>
                <TableCell>Penerima</TableCell>
                <TableCell>Tujuan</TableCell>
                <TableCell align="right">Nilai</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow hover key={row.id}>
                  <TableCell>
                    <Typography fontWeight={700}>{row.instruction_number}</Typography>
                    <Typography variant="caption" color="text.secondary">{row.paying_business_name || "-"}</Typography>
                  </TableCell>
                  <TableCell>{date(row.due_date)}</TableCell>
                  <TableCell>
                    <Typography variant="body2">{row.asset_purchase_number || row.purchase_id}</Typography>
                    <Typography variant="caption" color="text.secondary">{row.contract_number ? `Kontrak ${row.contract_number}` : "Tanpa kontrak"}</Typography>
                  </TableCell>
                  <TableCell>{row.payee_name_snapshot}</TableCell>
                  <TableCell>{humanize(row.payment_purpose)} · {humanize(row.payment_channel)}</TableCell>
                  <TableCell align="right">{money(row.amount)}</TableCell>
                  <TableCell><StatusChip status={row.status} /></TableCell>
                  <TableCell align="right">
                    <Button size="small" component={Link} href={`/asset-payment-instructions/${row.id}`}>Buka</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Stack>
  );
}
