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
import { useInvoiceEksternalAccess, useInvoiceEksternalList, useInvoiceEksternalOptions, useInvoiceEksternalSummary } from "api/invoice-eksternal";
import { JENIS_LABELS, STATUS_META, STATUS_TABS, formatDate, money } from "./utils";

const defaultParams = { page: 1, perPage: 25, status: "all", jenis: "", bisnis_id: "", q: "", date_from: "", date_to: "" };
const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", borderBottom: "1px solid", borderColor: "divider", verticalAlign: "middle" };

function SummaryCard({ label, value, hint, color, onClick }) {
  return (
    <MainCard contentSX={{ py: 2, px: 2.5 }} sx={{ flex: 1, cursor: onClick ? "pointer" : "default" }} onClick={onClick}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="h4" color={color}>{value}</Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>{hint}</Typography>
    </MainCard>
  );
}

/** Daftar Invoice Eksternal (APEXT-001 FR-I09). */
export default function InvoiceEksternalScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_invoice_eksternal", defaultParams);
  const [q, setQ] = useState(params.q || "");
  const { permissions, loading: accessLoading, usertype, source } = useInvoiceEksternalAccess();
  const canRead = permissions.can_read;
  const { rows, meta, loading, error } = useInvoiceEksternalList(params, canRead);
  const { summary } = useInvoiceEksternalSummary({ bisnis_id: params.bisnis_id, jenis: params.jenis }, canRead);
  const { options } = useInvoiceEksternalOptions("", canRead);
  const set = (patch) => setParams((prev) => ({ ...prev, ...patch, page: 1 }));

  return (
    <>
      <Breadcrumbs custom heading="Invoice Eksternal" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Chasier" }, { title: "Invoice Eksternal" }]} />

      {canRead ? (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} mb={2}>
          <SummaryCard label="Menunggu persetujuan" value={summary?.diajukan?.count ?? "—"} hint={`Rp ${money(summary?.diajukan?.netto)}`} color="warning.main" onClick={() => set({ status: "DIAJUKAN" })} />
          <SummaryCard label="Draft" value={summary?.draft?.count ?? "—"} hint={`Rp ${money(summary?.draft?.netto)}`} onClick={() => set({ status: "DRAFT" })} />
          <SummaryCard label="Disetujui bulan ini" value={summary?.disetujui_bulan_ini?.count ?? "—"} hint={`Rp ${money(summary?.disetujui_bulan_ini?.netto)}`} color="success.main" onClick={() => set({ status: "DISETUJUI" })} />
          <SummaryCard label="Hutang belum lunas" value={`Rp ${money(summary?.belum_lunas?.sisa)}`} hint={`${summary?.belum_lunas?.count ?? 0} faktur`} color="primary.main" />
        </Stack>
      ) : null}

      <MainCard
        title={<Typography variant="h5">Invoice hutang mitra eksternal</Typography>}
        secondary={permissions.can_create ? <Button variant="contained" startIcon={<Add />} component={Link} href="/invoice-eksternal/create">Buat Invoice</Button> : null}
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : !canRead ? (
          <Alert severity="warning">Anda tidak memiliki akses Invoice Eksternal.{usertype ? ` (usertype: ${usertype}, source: ${source || "—"})` : ""}</Alert>
        ) : (
          <Stack spacing={2}>
            <Tabs value={params.status} onChange={(_, v) => set({ status: v })} variant="scrollable">
              {STATUS_TABS.map((t) => <Tab key={t.value} value={t.value} label={t.label} />)}
            </Tabs>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap">
              <TextField size="small" label="Cari kode / no invoice / mitra" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && set({ q })} onBlur={() => q !== params.q && set({ q })} sx={{ minWidth: 260 }} />
              <TextField select size="small" label="PT" value={params.bisnis_id} onChange={(e) => set({ bisnis_id: e.target.value })} sx={{ minWidth: 160 }}>
                <MenuItem value="">Semua PT</MenuItem>
                {(options?.bisnis || []).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.kode} — {b.nama}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Jenis" value={params.jenis} onChange={(e) => set({ jenis: e.target.value })} sx={{ minWidth: 180 }}>
                <MenuItem value="">Semua jenis</MenuItem>
                {Object.entries(JENIS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
              </TextField>
              <TextField size="small" type="date" label="Dari" InputLabelProps={{ shrink: true }} value={params.date_from} onChange={(e) => set({ date_from: e.target.value })} />
              <TextField size="small" type="date" label="Sampai" InputLabelProps={{ shrink: true }} value={params.date_to} onChange={(e) => set({ date_to: e.target.value })} />
              <Button variant="text" onClick={() => { resetParams(defaultParams); setQ(""); }}>Reset</Button>
            </Stack>

            {error ? <Alert severity="error">Gagal memuat invoice: {error?.message || "Unknown error"}</Alert> : null}
            {loading ? (
              <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
            ) : !rows.length ? (
              <Box py={6} textAlign="center"><Typography color="text.secondary">Tidak ada invoice sesuai filter.</Typography></Box>
            ) : (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& th": { ...cellSx, textAlign: "left", fontWeight: 700, bgcolor: "action.hover" } }}>
                  <Box component="thead">
                    <Box component="tr">
                      {["Aksi", "Kode", "Mitra / Pemasok", "No invoice", "Jenis", "Tgl invoice", "Jatuh tempo", "Total", "PPh", "Netto", "Sisa", "Status"].map((h) => (
                        <Box component="th" key={h} sx={["Total", "PPh", "Netto", "Sisa"].includes(h) ? { textAlign: "right !important" } : undefined}>{h}</Box>
                      ))}
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {rows.map((r) => (
                      <Box component="tr" key={r.id}>
                        <Box component="td" sx={cellSx}><Button size="small" variant="outlined" startIcon={<Eye size={15} />} component={Link} href={`/invoice-eksternal/${r.id}`}>Detail</Button></Box>
                        <Box component="td" sx={cellSx}><Typography variant="body2" fontWeight={700}>{r.kode}</Typography></Box>
                        <Box component="td" sx={cellSx}>{(r.counterparty || r.partner)?.nama}<Typography variant="caption" color="text.secondary" display="block">{(r.counterparty || r.partner)?.kode}{r.counterparty?.type === "PEMASOK" ? " · pemasok" : ""}</Typography></Box>
                        <Box component="td" sx={cellSx}>{r.no_invoice_vendor}</Box>
                        <Box component="td" sx={cellSx}>{r.jenis_label}</Box>
                        <Box component="td" sx={cellSx}>{formatDate(r.tgl_invoice)}</Box>
                        <Box component="td" sx={cellSx}>{formatDate(r.due_date)}</Box>
                        <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>{money(r.grandtotal)}</Box>
                        <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>{money(r.pph_rp)}</Box>
                        <Box component="td" sx={{ ...cellSx, textAlign: "right" }}><Typography variant="body2" fontWeight={700}>{money(r.netto_bayar)}</Typography></Box>
                        <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>{r.sisa == null ? "—" : money(r.sisa)}</Box>
                        <Box component="td" sx={cellSx}><Chip size="small" color={STATUS_META[r.status]?.color || "default"} label={STATUS_META[r.status]?.label || r.status} /></Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            )}
            {meta.total > 0 ? (
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary">Total {meta.total} invoice</Typography>
                <Paginate page={meta.page} total={meta.total} perPage={meta.perPage} lastPage={meta.total_pages} onPageChange={(page) => setParams((prev) => ({ ...prev, page }))} />
              </Stack>
            ) : null}
          </Stack>
        )}
      </MainCard>
    </>
  );
}
