"use client";

import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Typography, FormControlLabel
} from "@mui/material";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";
import { openSnackbar } from "api/snackbar";
import { money, updateP2pSettings, useP2pAccountingAccess, useP2pSettings, useP2pSettingsHistories } from "api/p2p";

const MODE_LABELS = { LEGACY_PO_CLOSE: "Cara lama (utang saat PO close)", ACCRUAL_DO: "Utang diakui saat DO" };
const CREDIT_LABELS = { ALLOW: "Boleh", WARN: "Boleh dengan peringatan", BLOCK: "Ditolak" };
const FIELDS = [
  { key: "recognition_mode", label: "Mode pengakuan utang", select: MODE_LABELS },
  { key: "cutover_date", label: "Berlaku untuk PO close mulai", type: "date", help: "Harus tanggal 1. PO yang di-close sebelum tanggal ini tetap cara lama." },
  { key: "do_backdate_max_days", label: "Batas DO mundur (hari)", type: "number", help: "DO yang dicatat lebih lambat dari ini wajib diberi alasan." },
  { key: "price_tolerance_pct", label: "Toleransi selisih harga (%)", type: "number" },
  { key: "price_tolerance_amount", label: "Toleransi selisih harga (Rp)", type: "number" },
  { key: "credit_payment_before_invoice", label: "Bayar kredit sebelum Invoice Masukan", select: CREDIT_LABELS },
  { key: "advance_aging_alert_days", label: "Peringatan uang muka tanpa DO (hari)", type: "number" }
];

const notify = (message, color = "success") => openSnackbar({ open: true, message, variant: "alert", alert: { color }, close: true });

function EditDialog({ row, onClose, onSaved }) {
  const [form, setForm] = useState({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [needForce, setNeedForce] = useState(false);
  const [force, setForce] = useState(false);
  useEffect(() => {
    if (row) {
      setNeedForce(false);
      setForce(false);
      setForm(Object.fromEntries(FIELDS.map((f) => [f.key, row[f.key] ?? ""])));
      setReason("");
      setError(null);
    }
  }, [row]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const changed = Object.fromEntries(FIELDS.filter((f) => String(form[f.key] ?? "") !== String(row[f.key] ?? "")).map((f) => [f.key, form[f.key] === "" ? null : form[f.key]]));
      const res = await updateP2pSettings(row.bisnis_id, { ...changed, reason, ...(force ? { force: true } : {}) });
      notify(res?.changed?.length ? `Tersimpan: ${res.changed.join(", ")}` : "Tidak ada perubahan");
      onSaved();
    } catch (e) {
      if (e.details?.open_items) setNeedForce(true);
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(row)} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Ubah pengaturan P2P — {row?.bisnis?.kode}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {form.recognition_mode === "ACCRUAL_DO" && row?.recognition_mode !== "ACCRUAL_DO" ? (
            <Alert severity="warning">Mengaktifkan mode baru untuk PT yang sudah berjalan harus lewat migrasi cut-over (p2p:migrate). Lihat runbook Tahap 2 di PRD.</Alert>
          ) : null}
          {FIELDS.map((f) => (
            <TextField key={f.key} size="small" label={f.label} helperText={f.help} type={f.type || "text"} select={Boolean(f.select)}
              InputLabelProps={f.type === "date" ? { shrink: true } : undefined} value={form[f.key] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}>
              {f.select ? Object.entries(f.select).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>) : null}
            </TextField>
          ))}
          <TextField size="small" label="Alasan perubahan" multiline minRows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          {error ? <Alert severity="error">{error}</Alert> : null}
          {needForce ? <FormControlLabel control={<Checkbox checked={force} onChange={(e) => setForce(e.target.checked)} />} label="Tetap turunkan mode (PO yang sudah mode baru diselesaikan dengan aturan baru)" /> : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Batal</Button>
        <Button variant="contained" onClick={save} disabled={saving || reason.trim().length < 5}>{saving ? "Menyimpan…" : "Simpan"}</Button>
      </DialogActions>
    </Dialog>
  );
}

function HistoryDialog({ bisnisId, onClose }) {
  const { rows, loading } = useP2pSettingsHistories(bisnisId);
  const list = Array.isArray(rows) ? rows : [];
  return (
    <Dialog open={Boolean(bisnisId)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Riwayat perubahan</DialogTitle>
      <DialogContent dividers>
        {loading ? <Box py={3} display="flex" justifyContent="center"><CircularProgress size={22} /></Box> : null}
        {!loading && !list.length ? <Typography color="text.secondary">Belum ada perubahan.</Typography> : null}
        <Stack spacing={1.5}>
          {list.map((h) => {
            const before = h.before_json || {};
            const after = h.after_json || {};
            const keys = FIELDS.map((f) => f.key).concat("migration_lock").filter((k) => String(before[k] ?? "") !== String(after[k] ?? ""));
            return (
              <Box key={h.id}>
                <Typography variant="subtitle2">{String(h.changed_at || "").slice(0, 16).replace("T", " ")} · {h.changed_by_name || "—"}</Typography>
                {keys.map((k) => <Typography key={k} variant="body2">{FIELDS.find((f) => f.key === k)?.label || k}: {String(before[k] ?? "—")} → {String(after[k] ?? "—")}</Typography>)}
                {h.reason ? <Typography variant="body2" color="text.secondary">Alasan: {h.reason}</Typography> : null}
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Tutup</Button></DialogActions>
    </Dialog>
  );
}

/** PRD-P2PAP-001 FR-2.1 — Pengaturan P2P per PT. Ubah hanya developer/administrator (D-17). */
export default function PengaturanP2pScreen() {
  const { permissions, loading: accessLoading, error: accessError } = useP2pAccountingAccess();
  const { rows: data, loading, error, refresh } = useP2pSettings(Boolean(permissions.can_read));
  const [editing, setEditing] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const feature = data?.feature || {};
  const list = data?.rows || [];

  return (
    <>
      <Breadcrumbs custom heading="Pengaturan P2P" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Akuntansi" }, { title: "Pengaturan P2P" }]} />
      <MainCard title={<Typography variant="h5">Pengakuan utang pembelian per PT</Typography>}>
        {accessLoading || (loading && !data) ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : accessError ? (
          <Alert severity="error">{accessError.message}</Alert>
        ) : !permissions.can_read ? (
          <Alert severity="warning">Anda tidak memiliki akses Pengaturan P2P.</Alert>
        ) : (
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error.message}</Alert> : null}
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={`Flag server ACCOUNTING_P2P_ACCRUAL_ENABLED: ${feature.flag_enabled ? "nyala" : "mati"}`} color={feature.flag_enabled ? "success" : "default"} variant="outlined" />
              <Chip label={`Skema Tahap 2: ${feature.schema_ready ? "siap" : "belum"}`} color={feature.schema_ready ? "success" : "warning"} variant="outlined" />
              <Chip label={feature.active ? "Fitur aktif" : "Fitur belum aktif — semua PT memakai cara lama"} color={feature.active ? "success" : "default"} />
            </Stack>
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>PT</TableCell><TableCell>Mode</TableCell><TableCell>Berlaku mulai</TableCell><TableCell align="right">DO mundur</TableCell>
                    <TableCell align="right">Toleransi harga</TableCell><TableCell>Bayar kredit sebelum invoice</TableCell><TableCell align="right">Alarm uang muka</TableCell>
                    <TableCell>Migrasi</TableCell><TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {list.map((r) => (
                    <TableRow key={r.bisnis_id} hover>
                      <TableCell>{r.bisnis?.kode} — {r.bisnis?.nama}</TableCell>
                      <TableCell><Chip size="small" color={r.recognition_mode === "ACCRUAL_DO" ? "primary" : "default"} label={MODE_LABELS[r.recognition_mode] || r.recognition_mode} /></TableCell>
                      <TableCell>{r.cutover_date || "—"}</TableCell>
                      <TableCell align="right">{r.do_backdate_max_days} hari</TableCell>
                      <TableCell align="right">{r.price_tolerance_pct}% / Rp {money(r.price_tolerance_amount)}</TableCell>
                      <TableCell>{CREDIT_LABELS[r.credit_payment_before_invoice] || r.credit_payment_before_invoice}</TableCell>
                      <TableCell align="right">{r.advance_aging_alert_days} hari</TableCell>
                      <TableCell>{Number(r.migration_lock) ? <Chip size="small" color="warning" label="Terkunci" /> : "—"}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Button size="small" onClick={() => setHistoryId(r.bisnis_id)}>Riwayat</Button>
                        {data?.can_edit ? <Button size="small" onClick={() => setEditing(r)}>Ubah</Button> : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            {!data?.can_edit ? <Typography variant="body2" color="text.secondary">Hanya usertype developer/administrator yang dapat mengubah pengaturan.</Typography> : null}
          </Stack>
        )}
      </MainCard>
      <EditDialog row={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
      <HistoryDialog bisnisId={historyId} onClose={() => setHistoryId(null)} />
    </>
  );
}
