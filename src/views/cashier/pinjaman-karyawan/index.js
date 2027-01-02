"use client";

import { useMemo, useState } from "react";
import { Alert, Badge, Box, Button, CircularProgress, IconButton, Stack, Tab, Tabs, Typography } from "@mui/material";
import { Filter as FilterIcon, Refresh as RefreshIcon } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";
import { useEmployeeLoanAccess, useEmployeeLoanDeductions, useEmployeeLoanList } from "api/pinjaman-karyawan";
import DeductionList from "./deductions";
import PinjamanFilter, { EMPTY_FILTERS } from "./filter";
import PinjamanList from "./list";
import { BASE, PAYROLL_TAB, TABS, TITLE, money } from "./utils";

const buildDefaultFilters = () => ({ ...EMPTY_FILTERS, tab: "menunggu", page: 1 });

/** PRD-KSB-001 — kasbon yang dikirim HRD: dicairkan, ditagih, dan dilunasi kasir; plus potongan gajinya per periode. */
export default function PinjamanScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_pinjaman_karyawan", buildDefaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const { permissions, readiness, loading: accessLoading, error: accessError } = useEmployeeLoanAccess();
  const canRead = permissions.can_read;
  const schemaReady = Boolean(readiness?.schema_ready);
  const payroll = params.tab === PAYROLL_TAB;
  // Di tab Potongan gaji daftar kasbon tetap dibaca satu baris, untuk angka di tab lainnya.
  const listParams = useMemo(
    () => (payroll ? { tab: "menunggu", limit: 1 } : { tab: params.tab, q: params.q, company_code: params.company_code, date_start: params.date_start, date_end: params.date_end, page: params.page, limit: params.limit }),
    [params, payroll]
  );
  const loans = useEmployeeLoanList(listParams, canRead && schemaReady);
  const deductions = useEmployeeLoanDeductions({ company_code: params.company_code, page: params.page, limit: params.limit }, canRead && schemaReady && payroll);
  const { rows, meta, loading, error, refresh } = payroll ? deductions : loans;
  const activeFilters = Object.entries(params).filter(([key, value]) => !["tab", "page", "limit"].includes(key) && value).length;
  const unusedFilters = payroll && Boolean(params.q || params.date_start || params.date_end);

  const body = () => {
    if (accessLoading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
    if (accessError) return <Alert severity="error">Gagal memuat hak akses {TITLE}. {accessError?.message || "Periksa koneksi / restart backend."}</Alert>;
    if (!canRead) return <Alert severity="warning">Anda tidak memiliki akses untuk melihat {TITLE}.</Alert>;
    if (!schemaReady) return <Alert severity="info">{readiness?.message || "Fitur ini belum aktif."}</Alert>;
    return (
      <Stack spacing={2}>
        {readiness?.message ? <Alert severity="warning">{readiness.message}</Alert> : null}
        <MainCard
          title={<Typography variant="h5">{TITLE}</Typography>}
          secondary={
            <Stack direction="row" spacing={1.5} alignItems="center">
              <IconButton color="secondary" onClick={() => refresh()} sx={{ border: "1px solid", borderColor: "divider" }} aria-label="Muat ulang"><RefreshIcon size={20} /></IconButton>
              <Button variant={activeFilters ? "contained" : "outlined"} startIcon={<FilterIcon />} onClick={() => setFilterOpen(true)} data-testid="pkr-filter-button">Filter{activeFilters ? ` (${activeFilters})` : ""}</Button>
            </Stack>
          }
        >
          <Tabs value={params.tab} onChange={(_, tab) => setParams((p) => ({ ...p, tab, page: 1 }))} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}>
            {TABS.map((t) => (
              <Tab key={t.key} value={t.key} data-testid={`pkr-tab-${t.key}`} sx={t.badge && loans.meta.tabs?.[t.key] ? { pr: 4 } : undefined}
                label={t.badge ? <Badge color={t.key === "penagihan" ? "error" : "warning"} badgeContent={loans.meta.tabs?.[t.key] || 0} sx={{ "& .MuiBadge-badge": { right: -12 } }}>{t.label}</Badge> : t.label} />
            ))}
            <Tab value={PAYROLL_TAB} data-testid={`pkr-tab-${PAYROLL_TAB}`} label="Potongan gaji" />
          </Tabs>
          {loading ? (
            <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
          ) : error ? (
            <Alert severity="error">Gagal memuat data. {error?.message || "Unknown error"}</Alert>
          ) : payroll ? (
            <>
              <Typography variant="body2" color="text.secondary" mb={1.5}>Dikirim hrisapp saat periode gaji ditandai dibayar. Tidak ada uang kas atau bank yang bergerak.{unusedFilters ? " Di tab ini hanya filter PT yang berlaku." : ""}</Typography>
              {meta.ready === false ? <Alert severity="info">Potongan gaji menunggu skrip database Tahap 4 dijalankan. Kirimannya tersimpan di hrisapp dan masuk otomatis setelah itu.</Alert> : <DeductionList rows={rows} />}
              {meta.total_pages > 1 ? <Box mt={2}><Paginate page={meta.page} lastPage={meta.total_pages} total={meta.total} onPageChange={(next) => setParams((p) => ({ ...p, page: next }))} /></Box> : null}
            </>
          ) : (
            <>
              {rows.length ? (
                <Typography variant="body2" color="text.secondary" mb={1.5}>
                  {meta.total} kasbon · nilai <b>Rp {money(meta.total_nilai)}</b>{params.tab === "menunggu" ? "" : <> · sisa <b>Rp {money(meta.total_sisa)}</b></>}
                </Typography>
              ) : null}
              <PinjamanList rows={rows} canExecute={permissions.can_execute} emptyText={activeFilters ? "Tidak ada kasbon sesuai filter." : params.tab === "menunggu" ? "Tidak ada kasbon yang menunggu pencairan." : "Belum ada kasbon di tab ini."} />
              {rows.length ? <Box mt={2}><Paginate page={meta.page} lastPage={meta.total_pages} total={meta.total} onPageChange={(next) => setParams((p) => ({ ...p, page: next }))} /></Box> : null}
            </>
          )}
        </MainCard>
      </Stack>
    );
  };

  return (
    <>
      <Breadcrumbs custom heading={TITLE} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: TITLE, to: BASE }]} />
      {body()}
      <PinjamanFilter open={filterOpen} params={params} onClose={() => setFilterOpen(false)}
        onApply={(draft) => { setParams((current) => ({ ...current, ...draft, page: 1, limit: Number(draft.limit) || 25 })); setFilterOpen(false); }}
        onReset={(values) => { resetParams({ ...values, tab: params.tab, page: 1 }); setFilterOpen(false); }} />
    </>
  );
}
