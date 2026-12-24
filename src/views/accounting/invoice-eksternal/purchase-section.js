"use client";

import { useState } from "react";
import { alpha } from "@mui/material/styles";
import {
  Alert, Box, Button, Checkbox, Chip, Divider, Stack, Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow, TextField, Typography
} from "@mui/material";
import { Refresh2 } from "iconsax-react";

import { money, PRICE_TOLERANCE, purchaseLineMatches } from "./utils";
import PoInfoCard from "./po-info-card";
import EditableCell from "./editable-cell";

const qtyText = (value) => (value == null ? "—" : money(value));
/** Ringkasan PO saat mengubah draf (PO tidak bisa diganti). */
function EditSummary({ values }) {
  return (
    <Box sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "action.hover" }}>
      <Typography variant="subtitle2">PO {values.po_label || values.po_id}</Typography>
      <Typography variant="caption" color="text.secondary">
        {[values.bisnis_label, values.cabang_label ? `Cabang ${values.cabang_label}` : "", values.pemasok_label, "Akun hutang sesuai kategori pemasok"].filter(Boolean).join(" · ")}
      </Typography>
    </Box>
  );
}

/**
 * PRD-P2PAP-001 Tahap 1 — bagian form Invoice Masukan PEMBELIAN_PO setelah PO dipilih: kartu ringkasan PO (PT, cabang,
 * pemasok, akun hutang otomatis) dan baris dari item PO (qty & harga ditagih). Nilai & selisih dihitung server (preview).
 */
export default function PurchaseSection({ values, setValues, preview, fieldError, lineError, lineFieldError, candidate, editing, onChangePo, children }) {
  const [itemSearch, setItemSearch] = useState("");
  const lines = values.purchase_lines || [];
  const visible = lines.map((line, index) => ({ line, index })).filter(({ line }) => purchaseLineMatches(line, itemSearch));
  const previewLine = (poitemId) => (preview?.lines || []).find((l) => String(l.poitem_id) === String(poitemId)) || null;
  const setLine = (index, patch) => setValues((prev) => ({ ...prev, purchase_lines: prev.purchase_lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) }));
  const variance = Number(preview?.price_variance || 0);
  const needReason = preview && preview.variance_within_tolerance === false;
  const selectedCount = lines.filter((l) => l.selected).length;
  const allSelected = lines.length > 0 && selectedCount === lines.length;

  return (
    <>
      {candidate ? (
        <PoInfoCard candidate={candidate} action={editing ? null : (
          <Button size="small" variant="outlined" startIcon={<Refresh2 size={16} />} onClick={onChangePo}>Ganti PO</Button>
        )} />
      ) : <EditSummary values={values} />}
      {fieldError("po_id") || fieldError("faktur_id") || fieldError("pemasok_id") ? (
        <Alert severity="error" sx={{ mt: 1 }}>{fieldError("po_id") || fieldError("faktur_id") || fieldError("pemasok_id")}</Alert>
      ) : null}
      {candidate?.pemasok?.aktif === "N" ? <Alert severity="warning" sx={{ mt: 1 }}>Pemasok {candidate.pemasok.nama} nonaktif — invoice tidak bisa disetujui sebelum pemasok diaktifkan.</Alert> : null}
      {candidate?.duplicate_fakturs ? (
        <Alert severity="warning" sx={{ mt: 1 }}>PO ini punya {candidate.duplicate_fakturs + 1} faktur aktif (data ganda). Invoice ditautkan ke faktur {candidate.kdfb}.</Alert>
      ) : null}

      {children}

      <Divider sx={{ my: 3 }} textAlign="left"><Typography variant="subtitle2">Item yang ditagih</Typography></Divider>
      {lines.length ? (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }} justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="body2" color="text.secondary">
            <b>{selectedCount}</b> dari {lines.length} item ditagih{itemSearch ? ` · tampil ${visible.length}` : ""} · klik angka qty / harga untuk mengubah
          </Typography>
          {lines.length > 3 ? (
            <TextField size="small" sx={{ minWidth: 280 }} value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} placeholder="Cari item: nama, kode, part number, keterangan, unit" />
          ) : null}
        </Stack>
      ) : null}

      <TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, maxHeight: 560 }}>
        <Table size="small" stickyHeader sx={{
          "& th": { bgcolor: "background.default", fontWeight: 600, fontSize: "0.75rem", color: "text.secondary", whiteSpace: "nowrap", borderBottom: 1, borderColor: "divider" },
          "& td": { borderColor: "divider", verticalAlign: "top", py: 1 },
          "& td.num, & th.num": { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
          "& td.edit": { p: 0.5, bgcolor: (t) => alpha(t.palette.primary.main, 0.02) },
          "& th.edit": { bgcolor: (t) => alpha(t.palette.primary.main, 0.08), color: "primary.main" },
        }}>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox size="small" checked={allSelected} indeterminate={selectedCount > 0 && !allSelected} disabled={!lines.length}
                  onChange={(e) => setValues((prev) => ({ ...prev, purchase_lines: prev.purchase_lines.map((l) => ({ ...l, selected: e.target.checked })) }))} />
              </TableCell>
              <TableCell sx={{ width: 32 }}>#</TableCell>
              <TableCell sx={{ minWidth: 260 }}>Barang / jasa</TableCell>
              <TableCell className="num">Qty PO</TableCell>
              <TableCell className="num edit" sx={{ width: 130 }}>Qty ditagih ✎</TableCell>
              <TableCell className="num">Harga PO (DPP)</TableCell>
              <TableCell className="num edit" sx={{ width: 160 }}>Harga ditagih ✎</TableCell>
              <TableCell className="num">Subtotal</TableCell>
              <TableCell className="num">Selisih</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!lines.length ? (
              <TableRow><TableCell colSpan={9}><Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>PO tidak punya item yang bisa ditagih.</Typography></TableCell></TableRow>
            ) : !visible.length ? (
              <TableRow><TableCell colSpan={9}><Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>Tidak ada item yang cocok dengan "{itemSearch}".</Typography></TableCell></TableRow>
            ) : visible.map(({ line, index: i }, rowPos) => {
              const pv = line.selected ? previewLine(line.poitem_id) : null;
              const lineNo = lines.slice(0, i + 1).filter((l) => l.selected).length;
              const err = line.selected ? lineError(lineNo) : "";
              const diff = Number(pv?.price_variance || 0);
              const priceChanged = line.selected && line.harga !== "" && Number(line.harga) !== Number(line.harga_po);
              const meta = [line.kode_barang, line.num_part ? `P/N ${line.num_part}` : "", line.kategori, line.unit ? `Unit ${line.unit}` : ""].filter(Boolean).join(" · ");
              const progress = [Number(line.qty_dispatched) ? `DO ${money(line.qty_dispatched)}` : "", Number(line.qty_invoiced) ? `ditagih ${money(line.qty_invoiced)}` : ""].filter(Boolean).join(" · ");
              const maxQty = pv?.max_qty ?? line.qty_invoiceable;
              const qtyErr = line.selected && lineFieldError ? lineFieldError(lineNo, "qty") : "";
              const priceErr = line.selected && lineFieldError ? lineFieldError(lineNo, "harga") : "";
              const otherErr = err ? err.split("; ").filter((m) => m !== qtyErr && m !== priceErr && !qtyErr.includes(m) && !priceErr.includes(m)).join("; ") : "";
              return (
                <TableRow key={line.poitem_id} hover sx={{
                  bgcolor: line.matched ? (t) => alpha(t.palette.primary.main, 0.04) : undefined,
                  "& td:not(.keep)": { opacity: line.selected ? 1 : 0.5 },
                }}>
                  <TableCell padding="checkbox" className="keep"><Checkbox size="small" checked={Boolean(line.selected)} onChange={(e) => setLine(i, { selected: e.target.checked })} /></TableCell>
                  <TableCell><Typography variant="caption" color="text.secondary">{i + 1}</Typography></TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography variant="body2" fontWeight={600}>{line.nama || "—"}</Typography>
                      {line.jenis_item === "JASA" ? <Chip size="small" label="Jasa" variant="outlined" sx={{ height: 18, fontSize: "0.65rem" }} /> : null}
                    </Stack>
                    {meta ? <Typography variant="caption" color="text.secondary" display="block">{meta}</Typography> : null}
                    {line.keterangan ? <Typography variant="caption" color="text.secondary" display="block" sx={{ fontStyle: "italic" }}>Ket. PO: {line.keterangan}</Typography> : null}
                    {otherErr ? <Typography variant="caption" color="error" display="block">{otherErr}</Typography> : null}
                  </TableCell>
                  <TableCell className="num">
                    <Typography variant="body2">{qtyText(line.qty_po)} <Typography component="span" variant="caption" color="text.secondary">{line.satuan}</Typography></Typography>
                    {progress ? <Typography variant="caption" color="text.secondary" display="block">{progress}</Typography> : null}
                  </TableCell>
                  <TableCell className="edit">
                    <EditableCell column="qty" row={rowPos} value={line.qty} disabled={!line.selected} error={qtyErr} ariaLabel={`Qty ditagih ${line.nama}`}
                      hint={line.selected && maxQty != null ? `maks ${money(maxQty)}` : ""} onChange={(v) => setLine(i, { qty: v })} />
                  </TableCell>
                  <TableCell className="num"><Typography variant="body2">{money(line.harga_po)}</Typography></TableCell>
                  <TableCell className="edit">
                    <EditableCell column="harga" row={rowPos} value={line.harga} disabled={!line.selected} error={priceErr} highlight={priceChanged}
                      ariaLabel={`Harga ditagih ${line.nama}`} hint={priceChanged ? "beda dari PO" : ""} onChange={(v) => setLine(i, { harga: v })} />
                  </TableCell>
                  <TableCell className="num"><Typography variant="body2" fontWeight={600}>{pv ? money(pv.subtotal) : "—"}</Typography></TableCell>
                  <TableCell className="num">
                    {pv ? (
                      diff ? <Chip size="small" color={Math.abs(diff) > Number(preview?.price_tolerance ?? PRICE_TOLERANCE) ? "warning" : "default"} variant="outlined"
                        label={`${diff > 0 ? "+" : ""}${money(diff)}`} sx={{ height: 20, fontSize: "0.72rem" }} />
                        : <Typography variant="body2" color="success.main">0</Typography>
                    ) : <Typography variant="body2" color="text.disabled">—</Typography>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          {selectedCount ? (
            <TableFooter>
              <TableRow sx={{ "& td": { bgcolor: "background.default", borderTop: 2, borderColor: "divider", fontWeight: 700, color: "text.primary", fontSize: "0.85rem" } }}>
                <TableCell colSpan={5}>Total {selectedCount} item ditagih</TableCell>
                <TableCell className="num" colSpan={2}>
                  <Typography variant="caption" color="text.secondary">DPP PO </Typography>{preview?.dpp_po_matched != null ? money(preview.dpp_po_matched) : "—"}
                </TableCell>
                <TableCell className="num">{preview?.subtotal != null ? money(preview.subtotal) : "—"}</TableCell>
                <TableCell className="num" sx={{ color: variance ? (needReason ? "error.main" : "warning.main") : "success.main" }}>
                  {preview?.price_variance != null ? `${variance > 0 ? "+" : ""}${money(preview.price_variance)}` : "—"}
                </TableCell>
              </TableRow>
            </TableFooter>
          ) : null}
        </Table>
      </TableContainer>

      {preview?.dpp_po_matched != null && selectedCount ? (
        variance || needReason || values.variance_reason ? (
          <Alert severity={needReason ? "warning" : "info"} sx={{ mt: 1.5 }}>
            <Typography variant="body2">
              Selisih invoice vs PO <b>{variance > 0 ? "+" : ""}Rp {money(preview.price_variance)}</b> ({preview.variance_pct}%) — toleransi Rp {money(preview.price_tolerance ?? PRICE_TOLERANCE)}.
              {" "}Selisih hanya dicatat; nilai faktur PO & jurnal tidak berubah (selisih yang harus dibayar lewat Koreksi Faktur).
            </Typography>
            {needReason || values.variance_reason ? (
              <TextField fullWidth size="small" multiline minRows={2} sx={{ mt: 1, bgcolor: "background.paper" }} label={`Alasan selisih harga${needReason ? " *" : ""}`} value={values.variance_reason}
                onChange={(e) => setValues((prev) => ({ ...prev, variance_reason: e.target.value }))}
                error={Boolean(fieldError("variance_reason"))} helperText={fieldError("variance_reason") || "Minimal 10 karakter"} />
            ) : null}
          </Alert>
        ) : (
          <Typography variant="caption" color="success.main" sx={{ display: "block", mt: 1 }}>✓ Harga sesuai PO — tidak ada selisih.</Typography>
        )
      ) : null}
    </>
  );
}
