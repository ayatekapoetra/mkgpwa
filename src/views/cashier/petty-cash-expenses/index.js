"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Stack, Tab, Tabs, TextField, Typography } from "@mui/material";
import { Add, Eye } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";
import { usePublicBisnis } from "api/bisnis-unit";
import { usePettyCashAccess, usePettyCashList } from "api/petty-cash";
import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import { STATUS_META, STATUS_TABS, formatDate, money } from "./utils";

const defaultParams = { page: 1, limit: 25, status: "all", bisnis_id: "", q: "", date_from: "", date_to: "" };
const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", borderBottom: "1px solid", borderColor: "divider", verticalAlign: "middle" };

/** PRD-KEU-ENT-001 §18 — daftar Petty Cash Expenses (pengeluaran tunai kas kecil cabang). */
export default function PettyCashExpensesScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_petty_cash", defaultParams);
  const [q, setQ] = useState(params.q || "");
  const { permissions, loading: accessLoading } = usePettyCashAccess();
  const canRead = permissions.can_read;
  const { rows, meta, loading, error } = usePettyCashList(params, canRead);
  const { bisnisUnit } = usePublicBisnis();
  const units = Array.isArray(bisnisUnit) ? bisnisUnit : bisnisUnit?.rows || [];
  const set = (patch) => setParams((prev) => ({ ...prev, ...patch, page: 1 }));

  return (
    <>
      <Breadcrumbs custom heading="Petty Cash Expenses" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Petty Cash Expenses" }]} />
      <MainCard
        title={<Typography variant="h5">Pengeluaran kas kecil</Typography>}
        secondary={permissions.can_create ? <Button variant="contained" startIcon={<Add />} component={Link} href="/petty-cash-expenses/create">Catat Pengeluaran</Button> : null}
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : !canRead ? (
          <Alert severity="warning">Anda tidak memiliki akses Petty Cash Expenses.</Alert>
        ) : (
          <Stack spacing={2}>
            <Alert severity="info" variant="outlined">
              Pengeluaran yang <b>diajukan</b> langsung dikirim ke akuntansi (mkgkeu) sebagai jurnal <b>Disetujui</b>; persetujuan akhir dan posting dilakukan akunting.
            </Alert>
            <Tabs value={params.status} onChange={(_, v) => set({ status: v })} variant="scrollable">
              {STATUS_TABS.map((t) => <Tab key={t.value} value={t.value} label={t.label} />)}
            </Tabs>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap">
              <TextField size="small" label="Cari kode / uraian / penerima" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && set({ q })} onBlur={() => q !== params.q && set({ q })} sx={{ minWidth: 260 }} />
              <TextField select size="small" label="Bisnis unit" value={params.bisnis_id} onChange={(e) => set({ bisnis_id: e.target.value })} sx={{ minWidth: 180 }}>
                <MenuItem value="">Semua</MenuItem>
                {units.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.initial || b.kode} — {b.name}</MenuItem>)}
              </TextField>
              <TextField size="small" type="date" label="Dari" InputLabelProps={{ shrink: true }} value={params.date_from} onChange={(e) => set({ date_from: e.target.value })} />
              <TextField size="small" type="date" label="Sampai" InputLabelProps={{ shrink: true }} value={params.date_to} onChange={(e) => set({ date_to: e.target.value })} />
              <Button variant="text" onClick={() => { resetParams(defaultParams); setQ(""); }}>Reset</Button>
            </Stack>

            {error ? <Alert severity="error">Gagal memuat data: {error?.message || "Unknown error"}</Alert> : null}
            {loading ? (
              <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
            ) : !rows.length ? (
              <Box py={6} textAlign="center"><Typography color="text.secondary">Belum ada pengeluaran kas kecil sesuai filter.</Typography></Box>
            ) : (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                <Box component="table" data-testid="pcx-table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& th": { ...cellSx, textAlign: "left", fontWeight: 700, bgcolor: "action.hover" } }}>
                  <Box component="thead">
                    <Box component="tr">
                      {["Aksi", "Kode", "Tanggal", "Bisnis", "Kas kecil", "Divisi", "Uraian", "Penerima", "Total", "Status"].map((h) => (
                        <Box component="th" key={h} sx={h === "Total" ? { textAlign: "right !important" } : undefined}>{h}</Box>
                      ))}
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {rows.map((r) => (
                      <Box component="tr" key={r.id}>
                        <Box component="td" sx={cellSx}><Button size="small" variant="outlined" startIcon={<Eye size={15} />} component={Link} href={`/petty-cash-expenses/${r.id}`}>Detail</Button></Box>
                        <Box component="td" sx={cellSx}><Typography variant="body2" fontWeight={700}>{r.kode}</Typography></Box>
                        <Box component="td" sx={cellSx}>{formatDate(r.trx_date)}</Box>
                        <Box component="td" sx={cellSx}>{r.bisnis_kode || r.bisnis_id}</Box>
                        <Box component="td" sx={cellSx}>{r.kas_name}</Box>
                        <Box component="td" sx={cellSx}>{r.division_code ? pdDivisionLabel(r.division_code) : "—"}</Box>
                        <Box component="td" sx={{ ...cellSx, whiteSpace: "normal", minWidth: 220 }}>{r.uraian}</Box>
                        <Box component="td" sx={cellSx}>{r.penerima || "—"}</Box>
                        <Box component="td" sx={{ ...cellSx, textAlign: "right" }}><Typography variant="body2" fontWeight={700}>{money(r.total)}</Typography></Box>
                        <Box component="td" sx={cellSx}><Chip size="small" color={STATUS_META[r.status]?.color || "default"} label={STATUS_META[r.status]?.label || r.status} /></Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            )}
            {meta.total > 0 ? (
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary">Total {meta.total} pengeluaran</Typography>
                <Paginate page={meta.page} total={meta.total} perPage={meta.limit} lastPage={meta.total_pages} onPageChange={(page) => setParams((prev) => ({ ...prev, page }))} />
              </Stack>
            ) : null}
          </Stack>
        )}
      </MainCard>
    </>
  );
}
