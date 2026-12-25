"use client";

import { useMemo, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Tab, Table, TableBody,
  TableCell, TableHead, TableRow, Tabs, TextField, Tooltip, Typography
} from "@mui/material";
import { DocumentDownload } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import { openSnackbar } from "api/snackbar";
import { useGetBisnisUnit } from "api/bisnis-unit";
import { downloadP2pReport, money, qty, useP2pAccountingAccess, useP2pPoItemLedger, useP2pPoItems, useP2pReport } from "api/p2p";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar" }).format(new Date());
const nowrap = { whiteSpace: "nowrap" };

const TABS = [
  { value: "po-items", label: "Posisi item PO", hint: "Qty & nilai per item PO mode baru (utang diakui saat DO), dengan saldo tiap akun." },
  { value: "accrual-aging", label: "Utang belum ditagih", hint: "Saldo 21022 per item PO: barang sudah dikirim, Invoice Masukan belum ada. Umur sejak DO pertama." },
  { value: "advance-aging", label: "Uang muka", hint: "Saldo 11026 per item PO: sudah dibayar, barang belum dikirim/ditagih. Tanda ⚠ bila belum ada DO melewati batas hari di Pengaturan P2P." },
  { value: "in-transit", label: "Dalam perjalanan", hint: "Saldo 11021: sudah DO, belum diterima gudang dan belum ditutup selisih." },
  { value: "exceptions", label: "Pengecualian", hint: "DO terlambat / tanggal jurnal digeser, selisih harga invoice, dan event akuntansi yang gagal." }
];

const MOVEMENT_LABELS = {
  OPENING: "Saldo awal migrasi", DISPATCH: "DO", DISPATCH_CANCEL: "Batal DO", RECEIPT: "Terima gudang", SHORT_CLOSE: "Tutup selisih",
  INVOICE_MATCH: "Invoice Masukan", INVOICE_MATCH_CANCEL: "Batal Invoice", PAYMENT: "Pembayaran", PAYMENT_REVERSAL: "Batal bayar", PO_CLOSE: "PO close"
};

function useBisnisOptions() {
  const { bisnisUnit } = useGetBisnisUnit();
  return (bisnisUnit?.rows || []).map((b) => ({ id: b.id, label: [b.initial || b.kode, b.name || b.nama].filter(Boolean).join(" — ") }));
}

function BalanceCells({ b }) {
  return (
    <>
      <TableCell align="right">{money(b?.transit)}</TableCell>
      <TableCell align="right">{money(b?.accrual)}</TableCell>
      <TableCell align="right">{money(b?.advance)}</TableCell>
      <TableCell align="right">{money(b?.ap)}</TableCell>
    </>
  );
}

function ItemHead({ extra = [] }) {
  return (
    <TableHead>
      <TableRow>
        <TableCell>PO</TableCell><TableCell>PT</TableCell><TableCell>Pemasok</TableCell><TableCell>Barang / jasa</TableCell>
        {extra.map((e) => <TableCell key={e} align="right">{e}</TableCell>)}
      </TableRow>
    </TableHead>
  );
}

function ItemCells({ r, onOpen }) {
  return (
    <>
      <TableCell sx={nowrap}><Button size="small" onClick={() => onOpen(r.poitem_id)}>{r.kdpo}</Button></TableCell>
      <TableCell>{r.bisnis}</TableCell>
      <TableCell>{r.pemasok}</TableCell>
      <TableCell>
        {r.kode_barang ? `${r.kode_barang} · ` : ""}{r.barang}
        {r.invariant_issues?.length ? <Tooltip title={r.invariant_issues.join("; ")}><Chip size="small" color="error" label="!" sx={{ ml: 1 }} /></Tooltip> : null}
      </TableCell>
    </>
  );
}

function LedgerDialog({ poitemId, onClose }) {
  const { rows, loading, error } = useP2pPoItemLedger(poitemId);
  const item = rows?.item;
  return (
    <Dialog open={Boolean(poitemId)} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Mutasi item PO {item ? `${item.kdpo} · ${item.barang || ""}` : ""}</DialogTitle>
      <DialogContent dividers>
        {loading ? <Box py={4} display="flex" justifyContent="center"><CircularProgress size={24} /></Box> : null}
        {error ? <Alert severity="error">{error.message}</Alert> : null}
        {item ? (
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
              <Typography variant="body2">Qty PO {qty(item.qty.po)} · DO {qty(item.qty.dispatched)} · terima {qty(item.qty.received)} · tutup {qty(item.qty.short_closed)} · ditagih {qty(item.qty.invoiced)}</Typography>
              <Typography variant="body2">Dibayar Rp {money(item.paid_amount)} · metode {item.metode}</Typography>
            </Stack>
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Tanggal</TableCell><TableCell>Jurnal</TableCell><TableCell>Kejadian</TableCell><TableCell align="right">Qty</TableCell>
                    <TableCell align="right">DPP</TableCell><TableCell align="right">Δ Perjalanan</TableCell><TableCell align="right">Δ Belum ditagih</TableCell>
                    <TableCell align="right">Δ Uang muka</TableCell><TableCell align="right">Δ Utang</TableCell><TableCell>Event</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(rows.movements || []).map((m) => (
                    <TableRow key={m.id}>
                      <TableCell sx={nowrap}>{m.event_date}</TableCell>
                      <TableCell sx={nowrap}>{m.posting_date}</TableCell>
                      <TableCell>{MOVEMENT_LABELS[m.movement_type] || m.movement_type}{m.settlement_kind ? ` (${m.settlement_kind})` : ""}{Number(m.is_migration) ? " · migrasi" : ""}</TableCell>
                      <TableCell align="right">{qty(m.qty)}</TableCell>
                      <TableCell align="right">{money(m.dpp_amount)}</TableCell>
                      <TableCell align="right">{money(m.transit_delta)}</TableCell>
                      <TableCell align="right">{money(m.accrual_delta)}</TableCell>
                      <TableCell align="right">{money(m.advance_delta)}</TableCell>
                      <TableCell align="right">{money(m.ap_delta)}</TableCell>
                      <TableCell sx={nowrap}>{m.outbox_event_type || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Stack>
        ) : null}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Tutup</Button></DialogActions>
    </Dialog>
  );
}

function PoItemsTab({ filters, onOpen }) {
  const [page, setPage] = useState(1);
  const params = { ...filters, page, perPage: 50 };
  const { rows, meta, totals, loading, error } = useP2pPoItems(params);
  const list = Array.isArray(rows) ? rows : [];
  return (
    <Stack spacing={1.5}>
      {error ? <Alert severity="error">{error.message}</Alert> : null}
      {totals ? (
        <Typography variant="body2">
          Total perjalanan Rp {money(totals.transit)} · belum ditagih Rp {money(totals.accrual)} · uang muka Rp {money(totals.advance)} · utang Rp {money(totals.ap)}
        </Typography>
      ) : null}
      <Box sx={{ overflowX: "auto" }}>
        <Table size="small">
          <ItemHead extra={["Qty PO", "DO", "Terima", "Ditagih", "Perjalanan", "Belum ditagih", "Uang muka", "Utang"]} />
          <TableBody>
            {loading && !list.length ? <TableRow><TableCell colSpan={12} align="center"><CircularProgress size={22} /></TableCell></TableRow> : null}
            {!loading && !list.length ? <TableRow><TableCell colSpan={12} align="center"><Typography color="text.secondary">Tidak ada data</Typography></TableCell></TableRow> : null}
            {list.map((r) => (
              <TableRow key={r.poitem_id} hover>
                <ItemCells r={r} onOpen={onOpen} />
                <TableCell align="right">{qty(r.qty.po)}</TableCell>
                <TableCell align="right">{qty(r.qty.dispatched)}</TableCell>
                <TableCell align="right">{qty(r.qty.received)}</TableCell>
                <TableCell align="right">{qty(r.qty.invoiced)}</TableCell>
                <BalanceCells b={r.balances} />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      {meta?.total > 50 ? <Paginate page={page} total={meta.total} lastPage={Math.ceil(meta.total / 50)} onPageChange={setPage} /> : null}
    </Stack>
  );
}

function AgingTab({ name, filters, onOpen }) {
  const { rows, loading, error } = useP2pReport(name, filters);
  const data = rows?.data || [];
  const totals = rows?.totals || {};
  return (
    <Stack spacing={1.5}>
      {error ? <Alert severity="error">{error.message}</Alert> : null}
      <Stack direction="row" spacing={1} flexWrap="wrap">
        {Object.entries(totals).map(([k, v]) => <Chip key={k} variant="outlined" label={k === "alerts" ? `${v} perlu perhatian` : `${k === "amount" ? "Total" : `${k} hari`}: Rp ${money(v)}`} />)}
      </Stack>
      <Box sx={{ overflowX: "auto" }}>
        <Table size="small">
          <ItemHead extra={name === "in-transit" ? ["Qty perjalanan", "Nilai"] : ["Sejak", "Umur (hari)", "Saldo"]} />
          <TableBody>
            {loading ? <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={22} /></TableCell></TableRow> : null}
            {!loading && !data.length ? <TableRow><TableCell colSpan={8} align="center"><Typography color="text.secondary">Tidak ada saldo</Typography></TableCell></TableRow> : null}
            {data.map((r) => (
              <TableRow key={r.poitem_id} hover>
                <ItemCells r={r} onOpen={onOpen} />
                {name === "in-transit" ? (
                  <>
                    <TableCell align="right">{qty(r.qty_in_transit)}</TableCell>
                    <TableCell align="right">{money(r.balances?.transit)}</TableCell>
                  </>
                ) : (
                  <>
                    <TableCell align="right" sx={nowrap}>{r.since || "—"}</TableCell>
                    <TableCell align="right">{r.age_days ?? "—"}{r.no_do_alert ? " ⚠" : ""}</TableCell>
                    <TableCell align="right">{money(r.amount)}</TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Stack>
  );
}

function ExceptionsTab({ filters }) {
  const { rows, loading, error } = useP2pReport("exceptions", filters);
  if (loading) return <Box py={4} display="flex" justifyContent="center"><CircularProgress size={24} /></Box>;
  if (error) return <Alert severity="error">{error.message}</Alert>;
  const r = rows || {};
  return (
    <Stack spacing={2}>
      <Typography variant="subtitle1">DO terlambat dicatat / tanggal jurnal digeser ({(r.late_or_shifted_do || []).length})</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>DO</TableCell><TableCell>Pemasok</TableCell><TableCell>Tgl serah</TableCell><TableCell>Tgl jurnal</TableCell><TableCell>Alasan</TableCell></TableRow></TableHead>
        <TableBody>
          {(r.late_or_shifted_do || []).map((d) => (
            <TableRow key={d.id}><TableCell>{d.kode}</TableCell><TableCell>{d.pemasok}</TableCell><TableCell>{d.delivered_at}</TableCell><TableCell>{d.posting_date}{d.posting_date_shifted ? " (digeser)" : ""}</TableCell><TableCell>{d.backdate_reason || "—"}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="subtitle1">Selisih harga invoice ({(r.price_variances || []).length})</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Tanggal</TableCell><TableCell>PO</TableCell><TableCell>Faktur</TableCell><TableCell align="right">Selisih</TableCell></TableRow></TableHead>
        <TableBody>
          {(r.price_variances || []).map((v, i) => (
            <TableRow key={`${v.poitem_id}-${i}`}><TableCell>{v.event_date}</TableCell><TableCell>{v.kdpo}</TableCell><TableCell>{v.faktur_id}</TableCell><TableCell align="right">{money(v.price_variance)}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="subtitle1">Event akuntansi gagal ({(r.failed_events || []).length})</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Event</TableCell><TableCell>Dokumen</TableCell><TableCell>Status</TableCell><TableCell align="right">Coba</TableCell><TableCell>Pesan</TableCell></TableRow></TableHead>
        <TableBody>
          {(r.failed_events || []).map((e) => (
            <TableRow key={e.id}><TableCell sx={nowrap}>{e.event_type}</TableCell><TableCell>{e.aggregate_type} {e.aggregate_id}</TableCell><TableCell>{e.status}</TableCell><TableCell align="right">{e.attempt_count}</TableCell><TableCell sx={{ maxWidth: 420 }}>{e.last_error}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
    </Stack>
  );
}

/** PRD-P2PAP-001 FR-2.11 — Rekonsiliasi Pembelian (sub-ledger operasional trx_p2p_*). */
export default function RekonsiliasiPembelianScreen() {
  const { permissions, loading: accessLoading, error: accessError } = useP2pAccountingAccess();
  const bisnis = useBisnisOptions();
  const [tab, setTab] = useState("po-items");
  const [filters, setFilters] = useState({ bisnis_id: "", search: "", as_of: today(), date_start: "", date_end: "" });
  const [search, setSearch] = useState("");
  const [ledgerId, setLedgerId] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const hint = useMemo(() => TABS.find((t) => t.value === tab)?.hint, [tab]);
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const reportFilters = tab === "exceptions"
    ? { bisnis_id: filters.bisnis_id, date_start: filters.date_start, date_end: filters.date_end }
    : { bisnis_id: filters.bisnis_id, search: filters.search, ...(tab.endsWith("aging") ? { as_of: filters.as_of } : {}) };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadP2pReport(tab, reportFilters);
    } catch (e) {
      openSnackbar({ open: true, message: e.message, variant: "alert", alert: { color: "error" }, close: true });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <Breadcrumbs custom heading="Rekonsiliasi Pembelian" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Akuntansi" }, { title: "Rekonsiliasi Pembelian" }]} />
      <MainCard
        title={<Typography variant="h5">Barang dalam perjalanan, utang belum ditagih, dan uang muka</Typography>}
        secondary={permissions.can_read ? <Button startIcon={<DocumentDownload />} disabled={downloading} onClick={download}>Excel</Button> : null}
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : accessError ? (
          <Alert severity="error">{accessError.message}</Alert>
        ) : !permissions.can_read ? (
          <Alert severity="warning">Anda tidak memiliki akses Rekonsiliasi Pembelian.</Alert>
        ) : (
          <Stack spacing={2}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable">
              {TABS.map((t) => <Tab key={t.value} value={t.value} label={t.label} />)}
            </Tabs>
            <Typography variant="body2" color="text.secondary">{hint}</Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap">
              <TextField select size="small" label="PT" value={filters.bisnis_id} onChange={(e) => set({ bisnis_id: e.target.value })} sx={{ minWidth: 200 }}>
                <MenuItem value="">Semua PT</MenuItem>
                {bisnis.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.label}</MenuItem>)}
              </TextField>
              {tab === "exceptions" ? (
                <>
                  <TextField size="small" type="date" label="Dari" InputLabelProps={{ shrink: true }} value={filters.date_start} onChange={(e) => set({ date_start: e.target.value })} />
                  <TextField size="small" type="date" label="Sampai" InputLabelProps={{ shrink: true }} value={filters.date_end} onChange={(e) => set({ date_end: e.target.value })} />
                </>
              ) : (
                <TextField size="small" label="Cari PO / pemasok / barang" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && set({ search })} onBlur={() => search !== filters.search && set({ search })} sx={{ minWidth: 260 }} />
              )}
              {tab.endsWith("aging") ? <TextField size="small" type="date" label="Per tanggal" InputLabelProps={{ shrink: true }} value={filters.as_of} onChange={(e) => set({ as_of: e.target.value })} /> : null}
            </Stack>
            {tab === "po-items" ? <PoItemsTab filters={{ bisnis_id: filters.bisnis_id, search: filters.search }} onOpen={setLedgerId} /> : null}
            {["accrual-aging", "advance-aging", "in-transit"].includes(tab) ? <AgingTab key={tab} name={tab} filters={reportFilters} onOpen={setLedgerId} /> : null}
            {tab === "exceptions" ? <ExceptionsTab filters={reportFilters} /> : null}
          </Stack>
        )}
      </MainCard>
      <LedgerDialog poitemId={ledgerId} onClose={() => setLedgerId(null)} />
    </>
  );
}
