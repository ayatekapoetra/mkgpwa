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
import { useTransferKasBankAccess, useTransferKasBankList, useTransferKasBankSummary } from "api/transfer-kasbank";
import TransferKasBankFilter, { EMPTY_FILTERS, defaultDateEnd, defaultDateStart } from "./filter";
import TransferKasBankList from "./list";
import { BASE, money } from "./utils";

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

/** KBT-001 — daftar Transfer Bank-Kas (pindahan dari mkgkeu; layout & filter mengikuti Petty Cash Expenses). */
export default function TransferKasBankScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_transfer_kasbank", buildDefaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const { permissions, loading: accessLoading, error: accessError } = useTransferKasBankAccess();
  const canRead = permissions.can_read;

  const filterParams = useMemo(
    () => ({ q: params.q, bisnis_id: params.bisnis_id, cabang_id: params.cabang_id, bank_id: params.bank_id, kas_id: params.kas_id, direction: params.direction, date_start: params.date_start, date_end: params.date_end }),
    [params]
  );
  const listParams = useMemo(() => ({ ...filterParams, page: params.page, limit: params.limit, status: params.status }), [filterParams, params.page, params.limit, params.status]);
  const { rows, meta, loading, error, refresh } = useTransferKasBankList(listParams, canRead);
  const { summary, refresh: refreshSummary } = useTransferKasBankSummary(filterParams, canRead);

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
      <Breadcrumbs custom heading="Transfer Bank-Kas" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Transfer Bank-Kas", to: BASE }]} />

      <Typography variant="caption" color="text.secondary" display="block" mb={1}>Periode: {dateLabel}</Typography>

      {canRead ? (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} mb={2}>
          <SummaryCard label="Draft (belum diajukan)" value={s.draft?.count ?? 0} hint={money(s.draft?.amount)} color="text.primary" />
          <SummaryCard label="Dana dalam perjalanan" value={s.dalam_perjalanan?.count ?? 0} hint={`${money(s.dalam_perjalanan?.amount)} · menunggu konfirmasi diterima`} color="warning.main" />
          <SummaryCard label="Transfer selesai" value={money(s.selesai?.amount)} hint={`${s.selesai?.count ?? 0} transaksi · ${s.dibatalkan?.count ?? 0} dibatalkan`} color="success.main" />
        </Stack>
      ) : null}

      <MainCard
        title={<Typography variant="h5">Transfer Bank-Kas</Typography>}
        secondary={
          canRead ? (
            <Stack direction="row" spacing={1.5} alignItems="center">
              {permissions.can_create ? (
                <Button variant="contained" startIcon={<AddIcon />} href={`${BASE}/create`}>Add Transfer</Button>
              ) : null}
              <IconButton color="secondary" onClick={() => { refresh(); refreshSummary(); }} sx={{ border: "1px solid", borderColor: "divider" }} aria-label="Muat ulang">
                <RefreshIcon size={20} />
              </IconButton>
              <Button variant={activeFilters ? "contained" : "outlined"} startIcon={<FilterIcon />} onClick={() => setFilterOpen(true)} data-testid="trf-filter-button">
                {activeFilters ? ` (${activeFilters})` : ""}
              </Button>
            </Stack>
          ) : null
        }
      >
        {accessLoading || loading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : accessError ? (
          <Alert severity="error">Gagal memuat hak akses Transfer Bank-Kas. {accessError?.message || "Periksa koneksi / restart backend."}</Alert>
        ) : !canRead ? (
          <Alert severity="warning">Anda tidak memiliki akses untuk melihat Transfer Bank-Kas.</Alert>
        ) : error ? (
          <Alert severity="error">Gagal memuat data. {error?.message || "Unknown error"}</Alert>
        ) : (
          <>
            <TransferKasBankList rows={rows} />
            <Box mt={2}>
              <Paginate page={meta.page} lastPage={meta.total_pages} total={meta.total} onPageChange={(next) => setParams((p) => ({ ...p, page: next }))} />
            </Box>
          </>
        )}
      </MainCard>

      <TransferKasBankFilter open={filterOpen} params={params} onClose={() => setFilterOpen(false)} onApply={handleApplyFilter} onReset={handleResetFilter} />
    </>
  );
}
