"use client";

import { useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, IconButton, Stack, Typography } from "@mui/material";
import { Add as AddIcon, Filter as FilterIcon, Refresh as RefreshIcon } from "iconsax-react";
import moment from "moment";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";
import { usePettyCashAccess, usePettyCashList, usePettyCashSummary } from "api/petty-cash";
import PettyCashFilter, { EMPTY_FILTERS, defaultDateEnd, defaultDateStart } from "./filter";
import PettyCashList from "./list";
import { money } from "./utils";

const buildDefaultFilters = () => ({ ...EMPTY_FILTERS, page: 1, date_start: defaultDateStart(), date_end: defaultDateEnd() });

function SummaryCard({ label, value, hint, color }) {
  return (
    <MainCard contentSX={{ py: 2, px: 2.5 }} sx={{ flex: 1 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="h4" color={color}>{value}</Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>{hint}</Typography>
    </MainCard>
  );
}

/** PRD-KEU-ENT-001 §18 — daftar Petty Cash Expenses (layout & filter drawer mengikuti Orders Payments). */
export default function PettyCashExpensesScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_petty_cash", buildDefaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const { permissions, loading: accessLoading, error: accessError } = usePettyCashAccess();
  const canRead = permissions.can_read;

  const filterParams = useMemo(
    () => ({ q: params.q, bisnis_id: params.bisnis_id, cabang_id: params.cabang_id, kas_id: params.kas_id, date_start: params.date_start, date_end: params.date_end }),
    [params]
  );
  const listParams = useMemo(() => ({ ...filterParams, page: params.page, limit: params.limit, status: params.status }), [filterParams, params.page, params.limit, params.status]);
  const { rows, meta, loading, error, refresh } = usePettyCashList(listParams, canRead);
  const { summary, refresh: refreshSummary } = usePettyCashSummary(filterParams, canRead);

  const dateLabel = useMemo(() => {
    const fmt = (v) => (v ? moment(v).format("DD MMM YYYY") : "—");
    return `${fmt(params.date_start)} – ${fmt(params.date_end)}`;
  }, [params.date_start, params.date_end]);

  const activeFilters = Object.entries(params).filter(([key, value]) => {
    if (["page", "limit"].includes(key)) return false;
    if (value === "" || value === null || value === undefined) return false;
    if (key === "status" && value === "all") return false;
    if (key === "date_start" && value === defaultDateStart()) return false;
    if (key === "date_end" && value === defaultDateEnd()) return false;
    return true;
  }).length;

  const handleApplyFilter = (draft) => {
    setParams((current) => ({
      ...current,
      ...draft,
      page: 1,
      limit: Number(draft.limit) || current.limit || 25,
      date_start: draft.date_start || defaultDateStart(),
      date_end: draft.date_end || defaultDateEnd()
    }));
    setFilterOpen(false);
  };

  const handleResetFilter = (resetValues) => {
    resetParams({ ...resetValues, page: 1 });
    setFilterOpen(false);
  };

  const s = summary || {};
  return (
    <>
      <Breadcrumbs custom heading="Petty Cash Expenses" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Petty Cash Expenses", to: "/petty-cash-expenses" }]} />

      <Typography variant="caption" color="text.secondary" display="block" mb={1}>Periode: {dateLabel}</Typography>

      {canRead ? (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} mb={2}>
          <SummaryCard label="Draft (belum diajukan)" value={s.draft?.count ?? 0} hint={money(s.draft?.amount)} color="warning.main" />
          <SummaryCard label="Diajukan ke akuntansi" value={s.diajukan?.count ?? 0} hint={dateLabel} color="success.main" />
          <SummaryCard label="Total pengeluaran diajukan" value={money(s.diajukan?.amount)} hint={`${s.diajukan?.count ?? 0} transaksi · ${s.dibatalkan?.count ?? 0} dibatalkan`} color="primary.main" />
        </Stack>
      ) : null}

      <MainCard
        title={<Typography variant="h5">Petty Cash Expenses</Typography>}
        secondary={
          canRead ? (
            <Stack direction="row" spacing={1.5} alignItems="center">
              {permissions.can_create ? (
                <Button variant="contained" startIcon={<AddIcon />} href="/petty-cash-expenses/create">Add Pengeluaran</Button>
              ) : null}
              <IconButton color="secondary" onClick={() => { refresh(); refreshSummary(); }} sx={{ border: "1px solid", borderColor: "divider" }} aria-label="Muat ulang">
                <RefreshIcon size={20} />
              </IconButton>
              <Button variant={activeFilters ? "contained" : "outlined"} startIcon={<FilterIcon />} onClick={() => setFilterOpen(true)} data-testid="pcx-filter-button">
                {activeFilters ? ` (${activeFilters})` : ""}
              </Button>
            </Stack>
          ) : null
        }
      >
        {accessLoading || loading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : accessError ? (
          <Alert severity="error">Gagal memuat hak akses Petty Cash Expenses. {accessError?.message || "Periksa koneksi / restart backend."}</Alert>
        ) : !canRead ? (
          <Alert severity="warning">Anda tidak memiliki akses untuk melihat Petty Cash Expenses.</Alert>
        ) : error ? (
          <Alert severity="error">Gagal memuat data. {error?.message || "Unknown error"}</Alert>
        ) : (
          <>
            <PettyCashList rows={rows} />
            <Box mt={2}>
              <Paginate page={meta.page} lastPage={meta.total_pages} total={meta.total} onPageChange={(next) => setParams((p) => ({ ...p, page: next }))} />
            </Box>
          </>
        )}
      </MainCard>

      <PettyCashFilter open={filterOpen} params={params} onClose={() => setFilterOpen(false)} onApply={handleApplyFilter} onReset={handleResetFilter} />
    </>
  );
}
