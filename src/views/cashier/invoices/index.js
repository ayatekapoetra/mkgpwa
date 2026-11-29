"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, CircularProgress, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { Add, Filter as FilterIcon, Hashtag, Refresh as RefreshIcon } from "iconsax-react";

import { useInvoiceAccess, useInvoices, useInvoiceSummary } from "api/ar-invoices";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";

import InvoiceFilter from "./filter";
import InvoiceList, { SummaryStack } from "./list";
import SequenceDialog from "./SequenceDialog";
import { buildDefaultFilters, money } from "./utils";

const FILTER_KEY = "mkg_filter_cashier_invoices";

function SummaryCard({ label, value, hint, color, onClick, active }) {
  return (
    <MainCard
      contentSX={{ py: 2, px: 2.5 }}
      sx={{ flex: 1, cursor: onClick ? "pointer" : "default", borderColor: active ? "primary.main" : undefined }}
      onClick={onClick}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" color={color}>
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>
        {hint}
      </Typography>
    </MainCard>
  );
}

export default function InvoicesPage() {
  const [params, setParams, resetParams] = useFilterStorage(FILTER_KEY, buildDefaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sequenceOpen, setSequenceOpen] = useState(false);
  const { permissions, loading: accessLoading, error: accessError, usertype, source, refresh: refreshAccess } = useInvoiceAccess();
  const canRead = Boolean(permissions?.can_read);

  const { rows, page, total, lastPage, loading, error, refresh } = useInvoices(params, canRead);
  const { summary, refresh: refreshSummary } = useInvoiceSummary({ bisnis_id: params.bisnis_id, pelanggan_id: params.pelanggan_id }, canRead);

  const activeFilters = useMemo(
    () => Object.entries(params).filter(([key, value]) => !["page", "perPage"].includes(key) && value !== "" && value !== null && value !== undefined).length,
    [params],
  );

  const quickFilter = (patch) => setParams((current) => ({ ...buildDefaultFilters(), perPage: current.perPage, bisnis_id: current.bisnis_id, ...patch, page: 1 }));

  return (
    <>
      <Breadcrumbs
        custom
        heading="Invoices"
        links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Invoices", to: "/invoices" }]}
      />

      {canRead ? (
        <SummaryStack>
          <SummaryCard
            label="Perlu Tindakan"
            value={summary?.need_action ?? "—"}
            hint={`${summary?.counts?.SUBMITTED ?? 0} menunggu persetujuan`}
            color="warning.main"
            active={params.status === "NEED_ACTION"}
            onClick={() => quickFilter({ status: "NEED_ACTION" })}
          />
          <SummaryCard
            label="Piutang Terbuka"
            value={money(summary?.outstanding)}
            hint={`${summary?.open_count ?? 0} invoice belum lunas`}
            color="primary.main"
            active={params.status === "OPEN"}
            onClick={() => quickFilter({ status: "OPEN" })}
          />
          <SummaryCard
            label="Lewat Jatuh Tempo"
            value={summary?.overdue_count ?? 0}
            hint={`Rp ${money(summary?.overdue_amount)}`}
            color="error.main"
            active={params.overdue_only === "Y"}
            onClick={() => quickFilter({ overdue_only: "Y" })}
          />
          <SummaryCard
            label="Dokumen Pajak Belum Lengkap"
            value={summary?.tax_pending_count ?? 0}
            hint="faktur pajak / bukti potong"
            color="info.main"
            active={params.tax_pending === "Y"}
            onClick={() => quickFilter({ tax_pending: "Y" })}
          />
        </SummaryStack>
      ) : null}

      <MainCard
        title={<Typography variant="h5">Invoice Pendapatan</Typography>}
        secondary={
          canRead ? (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Tooltip title="Muat ulang">
                <IconButton
                  color="secondary"
                  onClick={() => {
                    refresh();
                    refreshSummary();
                  }}
                  sx={{ border: "1px solid", borderColor: "divider" }}
                >
                  <RefreshIcon size={20} />
                </IconButton>
              </Tooltip>
              {permissions.can_manage_sequence ? (
                <Tooltip title="Pengaturan nomor invoice">
                  <IconButton color="secondary" onClick={() => setSequenceOpen(true)} sx={{ border: "1px solid", borderColor: "divider" }}>
                    <Hashtag size={20} />
                  </IconButton>
                </Tooltip>
              ) : null}
              <Button variant={activeFilters ? "contained" : "outlined"} startIcon={<FilterIcon />} onClick={() => setFilterOpen(true)}>
                {activeFilters ? ` (${activeFilters})` : ""}
              </Button>
              {permissions.can_create ? (
                <Button variant="contained" startIcon={<Add />} component={Link} href="/invoices/create">
                  Buat Invoice
                </Button>
              ) : null}
            </Stack>
          ) : null
        }
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center">
            <CircularProgress size={28} />
          </Box>
        ) : accessError ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => refreshAccess()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat hak akses Invoices. {accessError?.message || accessError?.diagnostic?.error || "Periksa koneksi / restart backend."}
          </Alert>
        ) : !canRead ? (
          <Alert severity="warning">
            Anda tidak memiliki akses untuk melihat Invoices.
            {usertype ? ` (usertype: ${usertype}, source: ${source || "—"})` : ""}
          </Alert>
        ) : loading ? (
          <Box py={6} display="flex" justifyContent="center">
            <CircularProgress size={28} />
          </Box>
        ) : error ? (
          <Alert severity="error">Gagal memuat invoice: {error?.message || error?.diagnostic?.error || "Unknown error"}</Alert>
        ) : (
          <>
            <InvoiceList rows={rows} />
            {total > 0 ? (
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2} mt={2}>
                <Typography variant="body2" color="text.secondary">
                  Total {total} invoice · halaman {page} dari {lastPage}
                </Typography>
                <Paginate
                  page={page}
                  total={total}
                  perPage={params.perPage}
                  lastPage={lastPage}
                  onPageChange={(next) => setParams((current) => ({ ...current, page: next }))}
                />
              </Stack>
            ) : null}
          </>
        )}
      </MainCard>

      <InvoiceFilter
        open={filterOpen}
        params={params}
        onClose={() => setFilterOpen(false)}
        onApply={(draft) => {
          setParams((current) => ({ ...current, ...draft, page: 1, perPage: Number(draft.perPage) || current.perPage || 25 }));
          setFilterOpen(false);
        }}
        onReset={() => {
          resetParams(buildDefaultFilters());
          setFilterOpen(false);
        }}
      />
      <SequenceDialog open={sequenceOpen} onClose={() => setSequenceOpen(false)} />
    </>
  );
}
