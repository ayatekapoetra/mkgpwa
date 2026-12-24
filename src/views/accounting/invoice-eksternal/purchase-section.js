"use client";

import { useMemo, useState } from "react";
import {
  Alert, Autocomplete, Box, Checkbox, Grid, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from "@mui/material";

import { usePurchaseOrderPemasok } from "api/purchase-orders";
import { useInvoiceMasukanPoCandidates } from "api/invoice-eksternal";
import { money, PRICE_TOLERANCE, purchaseHeaderFromCandidate } from "./utils";

/**
 * PRD-P2PAP-001 Tahap 1 — bagian form Invoice Masukan jenis PEMBELIAN_PO: pemasok, PO (faktur PO yang belum punya
 * Invoice Masukan aktif), dan baris dari item PO (qty & harga ditagih). Nilai & selisih dihitung server (preview).
 */
export default function PurchaseSection({ values, setValues, preview, fieldError, lineError, editing }) {
  const [search, setSearch] = useState("");
  const { rows: pemasokRows = [] } = usePurchaseOrderPemasok({}, true);
  const pemasok = useMemo(() => pemasokRows.find((p) => String(p.id) === String(values.pemasok_id)) || null, [pemasokRows, values.pemasok_id]);
  const { rows: candidates, loading: candidatesLoading, error: candidatesError } = useInvoiceMasukanPoCandidates(
    { bisnis_id: values.bisnis_id, pemasok_id: values.pemasok_id, search: search || undefined },
    !editing,
  );
  const candidate = useMemo(() => candidates.find((c) => String(c.po_id) === String(values.po_id)) || null, [candidates, values.po_id]);
  const lines = values.purchase_lines || [];
  const previewLine = (poitemId) => (preview?.lines || []).find((l) => String(l.poitem_id) === String(poitemId)) || null;
  const setLine = (index, patch) => setValues((prev) => ({ ...prev, purchase_lines: prev.purchase_lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) }));
  const variance = Number(preview?.price_variance || 0);
  const needReason = preview && preview.variance_within_tolerance === false;

  const pickPemasok = (p) => setValues((prev) => ({
    ...prev,
    pemasok_id: p ? String(p.id) : "",
    top_hari: p && p.duedate != null ? String(p.duedate) : prev.top_hari,
    po_id: "",
    faktur_id: "",
    purchase_lines: [],
  }));

  return (
    <>
      <Grid container spacing={2} sx={{ mt: 0 }}>
        <Grid item xs={12} md={4}>
          <Autocomplete
            size="small"
            options={pemasokRows}
            value={pemasok}
            disabled={editing}
            getOptionLabel={(p) => `${p.kode || ""} ${p.nama || ""}`.trim()}
            isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
            onChange={(_, p) => pickPemasok(p)}
            renderInput={(p) => <TextField {...p} label="Pemasok *" error={Boolean(fieldError("pemasok_id"))} helperText={fieldError("pemasok_id") || (pemasok ? `TOP default ${pemasok.duedate ?? 0} hari` : "")} />}
          />
        </Grid>
        <Grid item xs={12} md={8}>
          {editing ? (
            <TextField fullWidth size="small" label="PO" value={values.po_label || `PO id ${values.po_id}`} disabled />
          ) : (
            <Autocomplete
              size="small"
              options={candidates}
              value={candidate}
              loading={candidatesLoading}
              disabled={!values.bisnis_id || !values.pemasok_id}
              filterOptions={(x) => x}
              onInputChange={(_, text, reason) => { if (reason === "input") setSearch(text); }}
              getOptionLabel={(c) => `${c.kdpo} · close ${c.close_date} · faktur ${c.kdfb} · ${c.metode || "-"} · Rp ${money(c.faktur_grandtotal)}`}
              isOptionEqualToValue={(a, b) => String(a.po_id) === String(b.po_id)}
              noOptionsText={candidatesError ? (candidatesError?.response?.data?.diagnostic?.error || "Gagal memuat PO") : "Tidak ada PO close yang fakturnya belum punya Invoice Masukan"}
              onChange={(_, c) => setValues((prev) => purchaseHeaderFromCandidate(prev, c))}
              renderInput={(p) => <TextField {...p} label="PO (close, belum ada Invoice Masukan) *" placeholder={!values.pemasok_id ? "Pilih PT & pemasok dulu" : "Cari no PO / faktur"} error={Boolean(fieldError("po_id") || fieldError("faktur_id"))} helperText={fieldError("po_id") || fieldError("faktur_id")} />}
            />
          )}
        </Grid>
      </Grid>
      {candidate?.duplicate_fakturs ? (
        <Alert severity="warning" sx={{ mt: 1 }}>PO ini punya {candidate.duplicate_fakturs + 1} faktur aktif (data ganda). Invoice ditautkan ke faktur {candidate.kdfb}.</Alert>
      ) : null}

      <Box sx={{ mt: 2, overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" />
              <TableCell>Barang</TableCell>
              <TableCell align="right">Qty PO</TableCell>
              <TableCell align="right" sx={{ minWidth: 110 }}>Qty ditagih *</TableCell>
              <TableCell align="right">Harga PO (DPP)</TableCell>
              <TableCell align="right" sx={{ minWidth: 140 }}>Harga ditagih *</TableCell>
              <TableCell align="right">Subtotal</TableCell>
              <TableCell align="right">Selisih</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!lines.length ? (
              <TableRow><TableCell colSpan={8}><Typography variant="body2" color="text.secondary">Pilih PO untuk memuat item.</Typography></TableCell></TableRow>
            ) : lines.map((line, i) => {
              const pv = line.selected ? previewLine(line.poitem_id) : null;
              const lineNo = lines.slice(0, i + 1).filter((l) => l.selected).length;
              const err = line.selected ? lineError(lineNo) : "";
              const diff = Number(pv?.price_variance || 0);
              return (
                <TableRow key={line.poitem_id} sx={{ opacity: line.selected ? 1 : 0.5 }}>
                  <TableCell padding="checkbox"><Checkbox size="small" checked={Boolean(line.selected)} onChange={(e) => setLine(i, { selected: e.target.checked })} /></TableCell>
                  <TableCell>
                    <Typography variant="body2">{line.nama}</Typography>
                    <Typography variant="caption" color="text.secondary">{line.kode_barang} {line.satuan ? `· ${line.satuan}` : ""}</Typography>
                    {err ? <Typography variant="caption" color="error" display="block">{err}</Typography> : null}
                  </TableCell>
                  <TableCell align="right">{line.qty_po != null ? money(line.qty_po) : "—"}</TableCell>
                  <TableCell align="right">
                    <TextField size="small" value={line.qty} disabled={!line.selected} onChange={(e) => setLine(i, { qty: e.target.value })}
                      helperText={line.qty_invoiceable != null ? `maks ${money(pv?.max_qty ?? line.qty_invoiceable)}` : (pv?.max_qty ? `maks ${money(pv.max_qty)}` : "")} inputProps={{ style: { textAlign: "right" } }} />
                  </TableCell>
                  <TableCell align="right">{money(line.harga_po)}</TableCell>
                  <TableCell align="right">
                    <TextField size="small" value={line.harga} disabled={!line.selected} onChange={(e) => setLine(i, { harga: e.target.value })} inputProps={{ style: { textAlign: "right" } }} />
                  </TableCell>
                  <TableCell align="right">{pv ? money(pv.subtotal) : "—"}</TableCell>
                  <TableCell align="right" sx={{ color: diff ? "warning.main" : undefined }}>{pv ? money(pv.price_variance) : "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>

      {preview?.dpp_po_matched != null ? (
        <Grid container spacing={2} sx={{ mt: 1 }} alignItems="flex-start">
          <Grid item xs={12} md={5}>
            <Typography variant="body2">DPP PO untuk qty ditagih: <b>Rp {money(preview.dpp_po_matched)}</b></Typography>
            <Typography variant="body2" color={needReason ? "error" : variance ? "warning.main" : "text.secondary"}>
              Selisih invoice vs PO: <b>Rp {money(preview.price_variance)}</b> ({preview.variance_pct}%) — toleransi Rp {money(preview.price_tolerance ?? PRICE_TOLERANCE)}
            </Typography>
            <Typography variant="caption" color="text.secondary">Tahap ini selisih hanya dicatat; nilai faktur PO & jurnal tidak berubah. Selisih yang harus dibayar diproses lewat Koreksi Faktur.</Typography>
          </Grid>
          {needReason || values.variance_reason ? (
            <Grid item xs={12} md={7}>
              <TextField fullWidth size="small" multiline minRows={2} label={`Alasan selisih harga${needReason ? " *" : ""}`} value={values.variance_reason}
                onChange={(e) => setValues((prev) => ({ ...prev, variance_reason: e.target.value }))}
                error={Boolean(fieldError("variance_reason"))} helperText={fieldError("variance_reason") || "Minimal 10 karakter"} />
            </Grid>
          ) : null}
        </Grid>
      ) : null}
    </>
  );
}
