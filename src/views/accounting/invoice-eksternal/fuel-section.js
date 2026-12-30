"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Divider, Grid, InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography
} from "@mui/material";
import { Refresh2, SearchNormal1 } from "iconsax-react";

import { useInvoiceMasukanFuelCandidates } from "api/invoice-eksternal";
import NumberField from "views/cashier/invoices/NumberField";
import { PEMASOK_JENIS, formatDate, fuelGroupKey, fuelGroupsForPicker, fuelTotals, money, rupiah } from "./utils";

const numCell = { textAlign: "right", whiteSpace: "nowrap" };

function ReceiptRows({ receipts, selected, onToggle, disabled }) {
  return (
    <TableContainer>
      <Table size="small" sx={{ minWidth: 820 }}>
        <TableHead>
          <TableRow>
            {onToggle ? <TableCell padding="checkbox" /> : null}
            <TableCell>Penerimaan</TableCell>
            <TableCell>Tanggal</TableCell>
            <TableCell>PO</TableCell>
            <TableCell>Tangki</TableCell>
            <TableCell sx={numCell}>Surat jalan (L)</TableCell>
            <TableCell sx={numCell}>Masuk (L)</TableCell>
            <TableCell sx={numCell}>Ditagih (L)</TableCell>
            <TableCell sx={numCell}>Harga/L</TableCell>
            <TableCell sx={numCell}>Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {receipts.map((r) => (
            <TableRow key={r.id} hover={Boolean(onToggle)}>
              {onToggle ? (
                <TableCell padding="checkbox">
                  <Checkbox size="small" checked={selected.has(String(r.id))} disabled={disabled} onChange={() => onToggle(r)} inputProps={{ "aria-label": `Pilih ${r.nomor}` }} />
                </TableCell>
              ) : null}
              <TableCell sx={{ whiteSpace: "nowrap" }}>
                <Link href={`/fuel-management/receipts/${r.id}`} target="_blank">{r.nomor}</Link>
              </TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(r.tanggal)}</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{r.po?.nomor || "—"}</TableCell>
              <TableCell>{r.tank_kode || "—"}</TableCell>
              <TableCell sx={numCell}>{money(r.liter_surat_jalan)}</TableCell>
              <TableCell sx={numCell}>{money(r.liter_masuk)}</TableCell>
              <TableCell sx={numCell}>{money(r.liter_tagih)}</TableCell>
              <TableCell sx={numCell}>{money(r.total_per_liter)}</TableCell>
              <TableCell sx={{ ...numCell, fontWeight: 600 }}>{money(r.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/**
 * FUEL-ACC-001 — langkah pertama Invoice Masukan PEMBELIAN_BBM: pilih penerimaan solar (BAST) yang tertulis di tagihan.
 * Satu invoice hanya untuk satu pemasok dan satu PT; mencentang penerimaan kelompok lain memulai pilihan baru.
 */
export function FuelReceiptPicker({ initial = [], info = null, bisnis = [], disabled, onPick, onCancel }) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const { rows, loading, error } = useInvoiceMasukanFuelCandidates({ search });
  const [groupKey, setGroupKey] = useState(() => (initial.length ? fuelGroupKey(info) : ""));
  const [picked, setPicked] = useState(() => new Map(initial.map((r) => [String(r.id), r])));

  const groups = useMemo(() => fuelGroupsForPicker(rows, initial, info), [rows, initial, info]);
  const totals = fuelTotals([...picked.values()]);
  const bisnisName = (id) => bisnis.find((b) => String(b.id) === String(id))?.nama || "";

  const toggle = (group, receipts, on) => {
    const next = new Map(groupKey === group.key ? picked : []);
    receipts.forEach((r) => (on ? next.set(String(r.id), r) : next.delete(String(r.id))));
    setGroupKey(next.size ? group.key : "");
    setPicked(next);
  };
  const confirm = () => {
    const group = groups.find((g) => g.key === groupKey) || info;
    onPick(group, [...picked.values()].sort((a, b) => `${a.tanggal}${a.nomor}`.localeCompare(`${b.tanggal}${b.nomor}`)), bisnisName(group?.bisnis_id));
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={700}>Pilih penerimaan solar yang ditagih</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Cocokkan dengan nomor PO dan liter di tagihan pemasok. Satu invoice untuk satu pemasok dan satu PT.
      </Typography>
      <Stack direction="row" spacing={1} sx={{ maxWidth: 720 }}>
        <TextField
          fullWidth
          size="small"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setSearch(text.trim()); } }}
          placeholder="No penerimaan, no PO, atau nama pemasok"
          inputProps={{ "aria-label": "Cari penerimaan solar" }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchNormal1 size={18} /></InputAdornment> }}
        />
        <Button variant="outlined" onClick={() => setSearch(text.trim())} disabled={disabled}>Cari</Button>
      </Stack>

      {error ? <Alert severity="error" sx={{ mt: 1.5 }}>{error.message}</Alert> : null}
      {loading && !rows.length ? <Box py={3} display="flex" justifyContent="center"><CircularProgress size={24} /></Box> : null}
      {!loading && !error && !groups.length ? (
        <Alert severity="info" sx={{ mt: 1.5 }}>
          {search ? `Tidak ada penerimaan yang cocok dengan "${search}". ` : "Tidak ada penerimaan yang menunggu tagihan. "}
          Yang tampil hanya penerimaan terverifikasi dan belum punya Invoice Masukan.
        </Alert>
      ) : null}

      <Stack spacing={2} sx={{ mt: 2 }}>
        {groups.map((g) => {
          const mine = groupKey === g.key;
          const count = mine ? g.receipts.filter((r) => picked.has(String(r.id))).length : 0;
          const all = count === g.receipts.length;
          return (
            <Paper key={g.key} variant="outlined" sx={{ borderColor: count ? "primary.main" : "divider" }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ px: 2, py: 1.25 }}>
                <Box>
                  <Typography variant="subtitle2">{g.pemasok?.nama || "Pemasok belum diisi"}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {[bisnisName(g.bisnis_id) || "PT belum diisi", `${g.receipts.length} penerimaan`].join(" · ")}
                  </Typography>
                </Box>
                <Button size="small" onClick={() => toggle(g, g.receipts, !all)} disabled={disabled}>{all ? "Kosongkan" : "Pilih semua"}</Button>
              </Stack>
              <Divider />
              <ReceiptRows receipts={g.receipts} selected={mine ? picked : new Map()} onToggle={(r) => toggle(g, [r], !(mine && picked.has(String(r.id))))} disabled={disabled} />
            </Paper>
          );
        })}
      </Stack>

      {groups.length ? (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }} justifyContent="flex-end" sx={{ mt: 2 }}>
          <Typography variant="body2" sx={{ mr: { sm: 1 } }}>
            {picked.size ? <><b>{picked.size}</b> penerimaan, <b>{money(totals.liter)}</b> L, <b>{rupiah(totals.total)}</b></> : "Belum ada yang dipilih"}
          </Typography>
          {onCancel ? <Button onClick={onCancel}>Kembali</Button> : null}
          <Button variant="contained" onClick={confirm} disabled={disabled || !picked.size}>Lanjutkan</Button>
        </Stack>
      ) : null}
    </Box>
  );
}

/** Penerimaan terpilih (dikunci; diganti lewat "Ubah pilihan"). */
export function FuelReceiptsCard({ info, receipts, onChange, error }) {
  const totals = fuelTotals(receipts);
  return (
    <Paper variant="outlined">
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ px: 2, py: 1.5 }}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" fontWeight={700}>{info?.pemasok?.nama || "Pemasok"}</Typography>
            <Chip size="small" variant="outlined" label={`${receipts.length} penerimaan`} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {[info?.bisnis_label, `${money(totals.liter)} L`, rupiah(totals.total)].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        {onChange ? <Button size="small" variant="outlined" startIcon={<Refresh2 size={16} />} onClick={onChange}>Ubah pilihan</Button> : null}
      </Stack>
      <Divider />
      <ReceiptRows receipts={receipts} selected={new Map()} />
      {error ? <Alert severity="error" sx={{ m: 1.5 }}>{error}</Alert> : null}
    </Paper>
  );
}

/** Isian angka tagihan: kosong = pakai hitungan dari PO. */
export function FuelTaxFields({ values, setValues, preview, fieldError }) {
  const calc = preview?.calculated;
  const set = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));
  const setNumber = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));
  const hint = (value) => (calc ? `Hitungan PO: ${money(value)}` : "");
  const amount = (key, label, value, extra = "") => (
    <Grid item xs={6} md={3}>
      <NumberField fullWidth size="small" label={label} InputLabelProps={{ shrink: true }} placeholder={calc ? money(value) : ""} value={values[key]} onChange={setNumber(key)}
        error={Boolean(fieldError(key))} helperText={fieldError(key) || `${hint(value)}${extra}`} />
    </Grid>
  );
  const needReason = Boolean(values.variance_reason || fieldError("variance_reason"));
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Typography variant="body2" color="text.secondary">
          Isi hanya angka yang tertulis berbeda di tagihan atau faktur pajak. Yang dikosongkan memakai hitungan dari PO.
        </Typography>
      </Grid>
      {amount("tagihan", "Total tagihan", calc?.total, calc && Number(calc.pph23) > 0 ? " (sudah dipotong PPh 23)" : "")}
      {amount("ppn_rp_override", "PPN", calc?.ppn)}
      {amount("pph22_rp_override", "PPh 22", calc?.pph22)}
      {amount("pph_rp_override", "PPh 23 dipotong", calc?.pph23)}
      {needReason ? (
        <Grid item xs={12}>
          <TextField fullWidth size="small" label="Alasan beda dari PO *" value={values.variance_reason} onChange={set("variance_reason")} error={Boolean(fieldError("variance_reason"))} helperText={fieldError("variance_reason")} />
        </Grid>
      ) : null}
      <Grid item xs={6} md={4}><TextField fullWidth size="small" label="No faktur pajak" value={values.no_faktur_pajak} onChange={set("no_faktur_pajak")} error={Boolean(fieldError("no_faktur_pajak"))} helperText={fieldError("no_faktur_pajak") || "Boleh menyusul"} /></Grid>
      <Grid item xs={6} md={4}><TextField fullWidth size="small" type="date" label="Tgl faktur pajak" InputLabelProps={{ shrink: true }} value={values.tgl_faktur_pajak} onChange={set("tgl_faktur_pajak")} error={Boolean(fieldError("tgl_faktur_pajak"))} helperText={fieldError("tgl_faktur_pajak")} /></Grid>
      <Grid item xs={12} md={4} />
      <Grid item xs={6} md={4}>
        <TextField select fullWidth size="small" label="Jenis WP pemasok" value={values.pemasok_jenis || "BADAN"} onChange={set("pemasok_jenis")} error={Boolean(fieldError("pemasok_jenis"))} helperText={fieldError("pemasok_jenis")}>
          {PEMASOK_JENIS.map((j) => <MenuItem key={j.value} value={j.value}>{j.label}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid item xs={6} md={4}><TextField fullWidth size="small" label="NPWP pemasok" value={values.pemasok_npwp} onChange={set("pemasok_npwp")} inputProps={{ inputMode: "numeric", maxLength: 16 }} error={Boolean(fieldError("pemasok_npwp"))} helperText={fieldError("pemasok_npwp") || "15/16 digit angka"} /></Grid>
      {values.pemasok_jenis === "PERSEORANGAN" ? (
        <Grid item xs={6} md={4}><TextField fullWidth size="small" label="NIK pemasok" value={values.pemasok_nik} onChange={set("pemasok_nik")} inputProps={{ inputMode: "numeric", maxLength: 16 }} error={Boolean(fieldError("pemasok_nik"))} helperText={fieldError("pemasok_nik") || "16 digit angka"} /></Grid>
      ) : null}
    </Grid>
  );
}
