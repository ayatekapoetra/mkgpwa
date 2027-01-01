"use client";

import { useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, IconButton, Stack, Typography } from "@mui/material";
import { Filter as FilterIcon, Refresh as RefreshIcon } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";
import { useFuelSettlementAccess, useFuelSettlementList, useFuelSettlementOutstanding } from "api/pelunasan-bbm-afiliasi";
import PelunasanFilter, { EMPTY_FILTERS } from "./filter";
import PelunasanList from "./list";
import OutstandingCards from "./outstanding";
import { BASE, TITLE } from "./utils";

const buildDefaultFilters = () => ({ ...EMPTY_FILTERS, page: 1 });

/** FUEL-ACC-001 §15 — sisa utang solar antar-PT per bulan + riwayat pelunasannya. */
export default function PelunasanScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_pelunasan_bbm_afiliasi", buildDefaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const { permissions, loading: accessLoading, error: accessError } = useFuelSettlementAccess();
  const canRead = permissions.can_read;
  const listParams = useMemo(
    () => ({ q: params.q, status: params.status, method: params.method, period: params.period, date_start: params.date_start, date_end: params.date_end, page: params.page, limit: params.limit }),
    [params]
  );
  const { rows, meta, loading, error, refresh } = useFuelSettlementList(listParams, canRead);
  const { pairs, readiness, loading: outstandingLoading, error: outstandingError, refresh: refreshOutstanding } = useFuelSettlementOutstanding(canRead);

  const activeFilters = Object.entries(params).filter(([key, value]) => !["page", "limit"].includes(key) && value && value !== "all").length;

  const body = () => {
    if (accessLoading) return <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>;
    if (accessError) return <Alert severity="error">Gagal memuat hak akses {TITLE}. {accessError?.message || "Periksa koneksi / restart backend."}</Alert>;
    if (!canRead) return <Alert severity="warning">Anda tidak memiliki akses untuk melihat {TITLE}.</Alert>;
    return (
      <>
        {outstandingLoading ? <Box py={3} display="flex" justifyContent="center"><CircularProgress size={24} /></Box> : <OutstandingCards pairs={pairs} readiness={readiness} canCreate={permissions.can_create} error={outstandingError} />}
        <MainCard
          title={<Typography variant="h5">Riwayat Pelunasan</Typography>}
          secondary={
            <Stack direction="row" spacing={1.5} alignItems="center">
              <IconButton color="secondary" onClick={() => { refresh(); refreshOutstanding(); }} sx={{ border: "1px solid", borderColor: "divider" }} aria-label="Muat ulang"><RefreshIcon size={20} /></IconButton>
              <Button variant={activeFilters ? "contained" : "outlined"} startIcon={<FilterIcon />} onClick={() => setFilterOpen(true)} data-testid="pba-filter-button">Filter{activeFilters ? ` (${activeFilters})` : ""}</Button>
            </Stack>
          }
        >
          {loading ? (
            <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
          ) : error ? (
            <Alert severity="error">Gagal memuat data. {error?.message || "Unknown error"}</Alert>
          ) : (
            <>
              <PelunasanList rows={rows} canApprove={permissions.can_approve} />
              {rows.length ? <Box mt={2}><Paginate page={meta.page} lastPage={meta.total_pages} total={meta.total} onPageChange={(next) => setParams((p) => ({ ...p, page: next }))} /></Box> : null}
            </>
          )}
        </MainCard>
      </>
    );
  };

  return (
    <>
      <Breadcrumbs custom heading={TITLE} links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: TITLE, to: BASE }]} />
      {body()}
      <PelunasanFilter open={filterOpen} params={params} onClose={() => setFilterOpen(false)}
        onApply={(draft) => { setParams((current) => ({ ...current, ...draft, page: 1, limit: Number(draft.limit) || 25 })); setFilterOpen(false); }}
        onReset={(values) => { resetParams({ ...values, page: 1 }); setFilterOpen(false); }} />
    </>
  );
}
