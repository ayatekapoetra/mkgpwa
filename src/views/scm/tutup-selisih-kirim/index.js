"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Link as MuiLink,
  MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from "@mui/material";
import { Add, DocumentUpload } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import { openSnackbar } from "api/snackbar";
import { useGetBisnisUnit } from "api/bisnis-unit";
import {
  DISPOSITION_LABELS, SHORT_CLOSE_STATUS, STAGE_LABELS, money, qty, saveShortClose, shortCloseAction, uploadShortCloseAttachments,
  useShortCloseAccess, useShortCloseCandidates, useShortCloseDetail, useShortCloseList
} from "api/p2p";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar" }).format(new Date());
const notify = (message, color = "success") => openSnackbar({ open: true, message, variant: "alert", alert: { color }, close: true });
const cellSx = { whiteSpace: "nowrap" };

function StatusChip({ status }) {
  const meta = SHORT_CLOSE_STATUS[status] || { label: status, color: "default" };
  return <Chip size="small" label={meta.label} color={meta.color} variant={meta.color === "default" ? "outlined" : "filled"} />;
}

function useBisnisOptions() {
  const { bisnisUnit } = useGetBisnisUnit();
  return (bisnisUnit?.rows || []).map((b) => ({ id: b.id, label: [b.initial || b.kode, b.name || b.nama].filter(Boolean).join(" — ") }));
}

/* ------------------------------------------------------------------ buat ------------------------------------------------------------------ */

function CreateDialog({ open, onClose, onCreated }) {
  const bisnis = useBisnisOptions();
  const [form, setForm] = useState({ bisnis_id: "", stage: "SJ_BELUM_DITERIMA", disposition: "KLAIM_EKSPEDISI", event_date: today(), reason: "" });
  const [picked, setPicked] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { rows, loading } = useShortCloseCandidates({ bisnis_id: form.bisnis_id, stage: form.stage }, open && Boolean(form.bisnis_id));
  const key = form.stage === "DO_BELUM_DIKIRIM" ? "doitem_id" : "sjitem_id";
  const candidates = Array.isArray(rows) ? rows : [];
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); if (patch.bisnis_id !== undefined || patch.stage !== undefined) setPicked({}); };
  const selected = candidates.filter((c) => picked[c[key]] !== undefined);
  const pemasok = new Set(selected.map((c) => c.pemasok_id));
  const total = selected.reduce((s, c) => s + Number(picked[c[key]] || 0) * Number(c.dpp_unit || 0), 0);

  useEffect(() => { if (!open) { setPicked({}); setError(null); } }, [open]);

  const submit = async () => {
    setError(null);
    if (pemasok.size > 1) return setError("Item harus dari satu pemasok.");
    setSaving(true);
    try {
      const doc = await saveShortClose(null, { ...form, items: selected.map((c) => ({ [key]: c[key], qty: picked[c[key]] })) });
      notify(`Draft ${doc?.kode || ""} dibuat. Lampirkan berita acara lalu ajukan.`);
      onCreated(doc);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Buat Tutup Selisih Kirim</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Alert severity="info">
            Menutup sisa barang yang tidak akan pernah datang. Barang di PO mode baru (utang diakui saat DO) dijurnal
            <b> Dr {form.disposition === "BEBAN" ? "beban selisih" : "piutang klaim"} / Cr barang dalam perjalanan</b> setelah disetujui.
          </Alert>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
            <TextField select size="small" label="PT" value={form.bisnis_id} onChange={(e) => set({ bisnis_id: e.target.value })} sx={{ minWidth: 220 }}>
              {bisnis.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.label}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Tahap" value={form.stage} onChange={(e) => set({ stage: e.target.value })} sx={{ minWidth: 280 }}>
              {Object.entries(STAGE_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Disposisi" value={form.disposition} onChange={(e) => set({ disposition: e.target.value })} sx={{ minWidth: 220 }}>
              {Object.entries(DISPOSITION_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
            <TextField size="small" type="date" label="Tanggal" InputLabelProps={{ shrink: true }} value={form.event_date} inputProps={{ max: today() }} onChange={(e) => set({ event_date: e.target.value })} />
          </Stack>
          <TextField size="small" label="Alasan (min. 10 karakter)" multiline minRows={2} value={form.reason} onChange={(e) => set({ reason: e.target.value })} inputProps={{ maxLength: 500 }} />
          {!form.bisnis_id ? (
            <Typography color="text.secondary">Pilih PT untuk memuat item yang masih bisa ditutup.</Typography>
          ) : loading ? (
            <Box py={3} display="flex" justifyContent="center"><CircularProgress size={24} /></Box>
          ) : !candidates.length ? (
            <Alert severity="success">Tidak ada sisa {form.stage === "DO_BELUM_DIKIRIM" ? "DO" : "surat jalan"} yang terbuka untuk PT ini.</Alert>
          ) : (
            <Box sx={{ overflowX: "auto", maxHeight: 380 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>{form.stage === "DO_BELUM_DIKIRIM" ? "DO" : "Surat jalan"}</TableCell>
                    <TableCell>PO</TableCell>
                    <TableCell>Barang</TableCell>
                    <TableCell align="right">Kirim</TableCell>
                    <TableCell align="right">Terima</TableCell>
                    <TableCell align="right">Bisa ditutup</TableCell>
                    <TableCell align="right">Qty tutup</TableCell>
                    <TableCell align="right">DPP</TableCell>
                    <TableCell>Mode</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {candidates.map((c) => {
                    const id = c[key];
                    const on = picked[id] !== undefined;
                    return (
                      <TableRow key={id} hover>
                        <TableCell padding="checkbox">
                          <Checkbox size="small" checked={on} onChange={(e) => setPicked((p) => { const n = { ...p }; if (e.target.checked) n[id] = c.qty_closable; else delete n[id]; return n; })} />
                        </TableCell>
                        <TableCell sx={cellSx}>{c.kode_do || c.kode_sj}</TableCell>
                        <TableCell sx={cellSx}>{c.kdpo}</TableCell>
                        <TableCell>{c.kode_barang ? `${c.kode_barang} · ` : ""}{c.barang}</TableCell>
                        <TableCell align="right">{qty(c.qty_sent)}</TableCell>
                        <TableCell align="right">{qty(c.qty_received)}</TableCell>
                        <TableCell align="right">{qty(c.qty_closable)}</TableCell>
                        <TableCell align="right" sx={{ minWidth: 110 }}>
                          <TextField size="small" type="number" disabled={!on} value={on ? picked[id] : ""} inputProps={{ min: 0, max: Number(c.qty_closable), step: "any" }}
                            onChange={(e) => setPicked((p) => ({ ...p, [id]: e.target.value }))} />
                        </TableCell>
                        <TableCell align="right">{on ? money(Number(picked[id] || 0) * Number(c.dpp_unit || 0)) : "—"}</TableCell>
                        <TableCell><Chip size="small" variant="outlined" label={c.recognition_mode === "ACCRUAL_DO" ? "Utang saat DO" : "Cara lama"} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          )}
          {selected.length ? <Typography variant="body2">{selected.length} item · perkiraan DPP Rp {money(total)}{pemasok.size > 1 ? " · item dari lebih dari satu pemasok" : ""}</Typography> : null}
          {error ? <Alert severity="error">{error}</Alert> : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Batal</Button>
        <Button variant="contained" onClick={submit} disabled={saving || !selected.length || form.reason.trim().length < 10}>{saving ? "Menyimpan…" : "Simpan draft"}</Button>
      </DialogActions>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ detail ------------------------------------------------------------------ */

function ReasonDialog({ open, title, onClose, onSubmit, busy }) {
  const [reason, setReason] = useState("");
  useEffect(() => { if (open) setReason(""); }, [open]);
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <TextField autoFocus fullWidth multiline minRows={2} label="Alasan (min. 5 karakter)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>Batal</Button>
        <Button variant="contained" color="error" disabled={busy || reason.trim().length < 5} onClick={() => onSubmit(reason.trim())}>Kirim</Button>
      </DialogActions>
    </Dialog>
  );
}

function DetailDialog({ id, onClose, onChanged }) {
  const { rows: doc, loading, error, refresh } = useShortCloseDetail(id);
  const [busy, setBusy] = useState(false);
  const [reasonFor, setReasonFor] = useState(null);
  const actions = doc?.actions || {};

  const run = async (action, body = {}) => {
    setBusy(true);
    try {
      await shortCloseAction(id, action, { expected_revision: doc?.revision, ...body });
      notify({ submit: "Diajukan", approve: "Disetujui — jurnal dikirim ke akunting", reject: "Ditolak", cancel: "Dibatalkan" }[action] || "Berhasil");
      setReasonFor(null);
      await refresh();
      onChanged();
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (files) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      await uploadShortCloseAttachments(id, files);
      notify("Lampiran diunggah");
      await refresh();
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(id)} onClose={busy ? undefined : onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <span>Tutup Selisih Kirim {doc?.kode || ""}</span>
          {doc ? <StatusChip status={doc.status} /> : null}
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {loading && !doc ? <Box py={4} display="flex" justifyContent="center"><CircularProgress size={24} /></Box> : null}
        {error ? <Alert severity="error">{error.message}</Alert> : null}
        {doc ? (
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
              <Box><Typography variant="caption" color="text.secondary">PT</Typography><Typography>{doc.bisnis_kode} {doc.bisnis_nama ? `— ${doc.bisnis_nama}` : ""}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Pemasok</Typography><Typography>{doc.pemasok || "—"}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Tahap</Typography><Typography>{STAGE_LABELS[doc.stage] || doc.stage}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Disposisi</Typography><Typography>{DISPOSITION_LABELS[doc.disposition] || doc.disposition}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Tanggal</Typography><Typography>{doc.event_date}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Total DPP</Typography><Typography>Rp {money(doc.total_dpp)}</Typography></Box>
            </Stack>
            <Typography variant="body2"><b>Alasan:</b> {doc.reason}</Typography>
            {doc.last_reason && doc.last_reason !== doc.reason ? <Typography variant="body2" color="text.secondary"><b>Catatan terakhir:</b> {doc.last_reason}</Typography> : null}
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>DO / Surat jalan</TableCell><TableCell>PO</TableCell><TableCell>Barang</TableCell>
                  <TableCell align="right">Qty</TableCell><TableCell align="right">DPP</TableCell><TableCell>Mode</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(doc.items || []).map((it) => (
                  <TableRow key={it.id}>
                    <TableCell sx={cellSx}>{it.kode_do || it.kode_sj || "—"}</TableCell>
                    <TableCell sx={cellSx}>{it.kdpo}</TableCell>
                    <TableCell>{it.kode_barang ? `${it.kode_barang} · ` : ""}{it.barang}</TableCell>
                    <TableCell align="right">{qty(it.qty)}</TableCell>
                    <TableCell align="right">{money(it.dpp_amount)}</TableCell>
                    <TableCell>{it.recognition_mode === "ACCRUAL_DO" ? "Utang saat DO" : "Cara lama"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Divider />
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="subtitle2">Lampiran (berita acara)</Typography>
              {(doc.attachments || []).map((f) => <MuiLink key={f.id} href={f.url} target="_blank" rel="noopener">{f.kategori || "berkas"} #{f.id}</MuiLink>)}
              {!(doc.attachments || []).length ? <Typography variant="body2" color="text.secondary">belum ada</Typography> : null}
              {["DRAFT", "DIAJUKAN"].includes(doc.status) && actions.can_cancel ? (
                <Button size="small" component="label" startIcon={<DocumentUpload size={16} />} disabled={busy}>
                  Unggah
                  <input hidden multiple type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => upload(e.target.files)} />
                </Button>
              ) : null}
            </Stack>
            <Divider />
            <Typography variant="subtitle2">Riwayat</Typography>
            {(doc.histories || []).map((h) => (
              <Typography key={h.id} variant="body2" color="text.secondary">{String(h.created_at || "").slice(0, 16).replace("T", " ")} · {h.action} · {h.actor || "—"}{h.reason ? ` · ${h.reason}` : ""}</Typography>
            ))}
          </Stack>
        ) : null}
      </DialogContent>
      <DialogActions>
        {actions.can_cancel ? <Button color="error" disabled={busy} onClick={() => setReasonFor("cancel")}>Batalkan</Button> : null}
        {actions.can_approve ? <Button color="error" disabled={busy} onClick={() => setReasonFor("reject")}>Tolak</Button> : null}
        <Box flex={1} />
        <Button onClick={onClose} disabled={busy}>Tutup</Button>
        {actions.can_submit ? <Button variant="contained" disabled={busy} onClick={() => run("submit")}>Ajukan</Button> : null}
        {actions.can_approve ? <Button variant="contained" color="success" disabled={busy} onClick={() => run("approve")}>Setujui</Button> : null}
      </DialogActions>
      <ReasonDialog open={Boolean(reasonFor)} busy={busy} title={reasonFor === "reject" ? "Tolak tutup selisih" : "Batalkan tutup selisih"} onClose={() => setReasonFor(null)} onSubmit={(reason) => run(reasonFor, { reason })} />
    </Dialog>
  );
}

/* ------------------------------------------------------------------ daftar ------------------------------------------------------------------ */

const defaultParams = { page: 1, perPage: 25, status: "", bisnis_id: "", search: "", date_start: "", date_end: "" };

/** PRD-P2PAP-001 FR-2.6 — Tutup Selisih Kirim. */
export default function TutupSelisihKirimScreen() {
  const { permissions, loading: accessLoading, error: accessError } = useShortCloseAccess();
  const [params, setParams] = useState(defaultParams);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);
  const bisnis = useBisnisOptions();
  const { rows, meta, loading, error, refresh } = useShortCloseList(params, Boolean(permissions.can_read));
  const list = useMemo(() => (Array.isArray(rows) ? rows : []), [rows]);
  const set = (patch) => setParams((p) => ({ ...p, ...patch, page: patch.page || 1 }));

  return (
    <>
      <Breadcrumbs custom heading="Tutup Selisih Kirim" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "SCM" }, { title: "Tutup Selisih Kirim" }]} />
      <MainCard
        title={<Typography variant="h5">Sisa DO / surat jalan yang tidak akan datang</Typography>}
        secondary={permissions.can_create ? <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)}>Buat</Button> : null}
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : accessError ? (
          <Alert severity="error">{accessError.message}</Alert>
        ) : !permissions.can_read ? (
          <Alert severity="warning">Anda tidak memiliki akses Tutup Selisih Kirim.</Alert>
        ) : (
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap">
              <TextField size="small" label="Cari kode / alasan" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && set({ search })} onBlur={() => search !== params.search && set({ search })} sx={{ minWidth: 240 }} />
              <TextField select size="small" label="Status" value={params.status} onChange={(e) => set({ status: e.target.value })} sx={{ minWidth: 160 }}>
                <MenuItem value="">Semua</MenuItem>
                {Object.entries(SHORT_CLOSE_STATUS).map(([v, m]) => <MenuItem key={v} value={v}>{m.label}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="PT" value={params.bisnis_id} onChange={(e) => set({ bisnis_id: e.target.value })} sx={{ minWidth: 200 }}>
                <MenuItem value="">Semua PT</MenuItem>
                {bisnis.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.label}</MenuItem>)}
              </TextField>
              <TextField size="small" type="date" label="Dari" InputLabelProps={{ shrink: true }} value={params.date_start} onChange={(e) => set({ date_start: e.target.value })} />
              <TextField size="small" type="date" label="Sampai" InputLabelProps={{ shrink: true }} value={params.date_end} onChange={(e) => set({ date_end: e.target.value })} />
              <Button onClick={() => { setParams(defaultParams); setSearch(""); }}>Reset</Button>
            </Stack>
            {error ? <Alert severity="error">{error.message}</Alert> : null}
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Kode</TableCell><TableCell>Tanggal</TableCell><TableCell>PT</TableCell><TableCell>Pemasok</TableCell>
                    <TableCell>Tahap</TableCell><TableCell>Disposisi</TableCell><TableCell align="right">Item</TableCell>
                    <TableCell align="right">DPP</TableCell><TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && !list.length ? (
                    <TableRow><TableCell colSpan={9} align="center"><CircularProgress size={22} /></TableCell></TableRow>
                  ) : !list.length ? (
                    <TableRow><TableCell colSpan={9} align="center"><Typography color="text.secondary">Belum ada data</Typography></TableCell></TableRow>
                  ) : list.map((r) => (
                    <TableRow key={r.id} hover sx={{ cursor: "pointer" }} onClick={() => setOpenId(r.id)}>
                      <TableCell sx={cellSx}>{r.kode}</TableCell>
                      <TableCell sx={cellSx}>{r.event_date}</TableCell>
                      <TableCell>{r.bisnis_kode}</TableCell>
                      <TableCell>{r.pemasok || "—"}</TableCell>
                      <TableCell>{r.stage === "DO_BELUM_DIKIRIM" ? "DO" : "Surat jalan"}</TableCell>
                      <TableCell>{DISPOSITION_LABELS[r.disposition] || r.disposition}</TableCell>
                      <TableCell align="right">{r.item_count}</TableCell>
                      <TableCell align="right">{money(r.total_dpp)}</TableCell>
                      <TableCell><StatusChip status={r.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            {meta?.total > params.perPage ? (
              <Paginate page={params.page} total={meta.total} lastPage={Math.ceil(meta.total / params.perPage)} onPageChange={(page) => set({ page })} />
            ) : null}
          </Stack>
        )}
      </MainCard>
      <CreateDialog open={creating} onClose={() => setCreating(false)} onCreated={(doc) => { setCreating(false); refresh(); if (doc?.id) setOpenId(doc.id); }} />
      <DetailDialog id={openId} onClose={() => setOpenId(null)} onChanged={refresh} />
    </>
  );
}
