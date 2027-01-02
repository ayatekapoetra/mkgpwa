"use client";

import { useMemo, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Stack, Typography } from "@mui/material";

import { useEmployeeLoanAccess, useEmployeeLoanList } from "api/pinjaman-karyawan";
import PinjamanList from "views/cashier/pinjaman-karyawan/list";
import { TABS, companyOfBusiness, money } from "views/cashier/pinjaman-karyawan/utils";

/** Tab Kasbon hanya tampil bagi yang berhak dan setelah skrip database Pinjaman Karyawan dijalankan. */
export function useEmployeeLoanTab(params) {
  const { permissions, readiness } = useEmployeeLoanAccess();
  const company = companyOfBusiness(params.bisnis_id);
  const visible = Boolean(permissions.can_read && readiness?.schema_ready);
  const { meta } = useEmployeeLoanList({ tab: "menunggu", company_code: company, limit: 1 }, visible && company !== null);
  return { visible, queue: company === null ? 0 : meta.tabs?.menunggu || 0 };
}

/** Daftar baca-saja kasbon karyawan di /orders-payments. Mencairkan dan menerima pelunasan tetap di halaman Pinjaman Karyawan. */
export default function EmployeeLoanPaymentList({ params }) {
  const [tab, setTab] = useState("menunggu");
  const company = companyOfBusiness(params.bisnis_id);
  const query = useMemo(() => ({ tab, company_code: company, q: params.q || "", limit: 100 }), [tab, company, params.q]);
  const { rows, meta, loading, error, refresh } = useEmployeeLoanList(query, company !== null);

  return (
    <Stack spacing={2}>
      <Alert severity="info">Kasbon yang dikirim HRD dari hrisapp. Klik <b>Cairkan</b> atau <b>Buka</b> untuk mencatat uangnya di halaman Pinjaman Karyawan, bukan sebagai pembayaran faktur.</Alert>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1}>
        <Stack direction="row" gap={1} flexWrap="wrap">
          {TABS.map((t) => <Chip key={t.key} label={t.label} color={t.key === tab ? "primary" : "default"} variant={t.key === tab ? "filled" : "outlined"} onClick={() => setTab(t.key)} />)}
        </Stack>
        <Typography variant="body2" color="text.secondary">{meta.total} kasbon · <b>Rp {money(meta.total_nilai)}</b></Typography>
      </Stack>
      {company === null ? (
        <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>Kasbon karyawan hanya ada di MKG dan MTK.</Typography>
      ) : loading ? (
        <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
      ) : error ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => refresh()}>Coba lagi</Button>}>Gagal memuat kasbon karyawan. {error.message}</Alert>
      ) : (
        <>
          <PinjamanList rows={rows} emptyText="Tidak ada kasbon untuk filter ini." />
          {meta.total > rows.length ? <Typography variant="caption" color="text.secondary">Menampilkan {rows.length} dari {meta.total}. Selengkapnya di halaman Pinjaman Karyawan.</Typography> : null}
        </>
      )}
    </Stack>
  );
}
