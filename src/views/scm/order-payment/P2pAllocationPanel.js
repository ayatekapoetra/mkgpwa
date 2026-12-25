"use client";

import { Alert, Box, Checkbox, Chip, FormControlLabel, Stack, TextField, Typography } from "@mui/material";

const rp = (v) => Number(v || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 });
const isCash = (row) => String(row?.metode || "").toLowerCase() === "tunai";

/** Field P2P per alokasi yang dikirim ke be (POST /orders-payments, addItem). */
export function p2pAllocationFields(row) {
  if (row?.recognition_mode !== "ACCRUAL_DO") return {};
  const out = {};
  if (row.is_down_payment) out.is_down_payment = "Y";
  if (row.vendor_invoice_number) out.vendor_invoice_number = String(row.vendor_invoice_number).trim();
  if (row.vendor_invoice_date) out.vendor_invoice_date = row.vendor_invoice_date;
  if (row.vendor_invoice_amount !== undefined && row.vendor_invoice_amount !== "") out.vendor_invoice_amount = Number(row.vendor_invoice_amount);
  return out;
}

/**
 * PRD-P2PAP-001 FR-2.8 — faktur yang utangnya diakui saat DO: perkiraan pembagian pembayaran
 * (utang usaha / utang belum ditagih / uang muka), tanda DP (kredit), dan nota pemasok (tunai).
 */
export default function P2pAllocationPanel({ row, onChange }) {
  if (row?.recognition_mode !== "ACCRUAL_DO") return null;
  const preview = row.settlement_preview || {};
  const cash = isCash(row);
  return (
    <Box sx={{ p: 1.5, borderRadius: 2, border: "1px dashed", borderColor: "primary.light" }}>
      <Stack spacing={1}>
        <Typography variant="caption" color="text.secondary">
          Utang diakui saat DO — perkiraan bila sisa faktur dibayar penuh (dihitung ulang saat posting):
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip size="small" variant="outlined" label={`Utang usaha (sudah ditagih) Rp ${rp(preview.ap)}`} />
          <Chip size="small" variant="outlined" label={`Utang belum ditagih (sudah DO) Rp ${rp(preview.accrual)}`} />
          <Chip size="small" variant="outlined" color={Number(preview.advance) > 0 ? "warning" : "default"} label={`Uang muka (belum DO) Rp ${rp(preview.advance)}`} />
        </Stack>
        {row.invoice_required && !row.is_down_payment ? (
          <Alert severity="warning" sx={{ py: 0 }}>
            Faktur kredit ini belum punya Invoice Masukan. Bila tetap dibayar, bagian yang belum ditagih dicatat sebagai uang muka (atau ditolak, tergantung Pengaturan P2P).
          </Alert>
        ) : null}
        {!cash ? (
          <FormControlLabel
            control={<Checkbox size="small" checked={Boolean(row.is_down_payment)} onChange={(e) => onChange({ is_down_payment: e.target.checked })} />}
            label="Pembayaran DP (uang muka di muka, dipotong saat Invoice Masukan)"
          />
        ) : (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField size="small" label="No. nota pemasok" value={row.vendor_invoice_number || ""} onChange={(e) => onChange({ vendor_invoice_number: e.target.value })} />
            <TextField size="small" type="date" label="Tgl nota" InputLabelProps={{ shrink: true }} value={row.vendor_invoice_date || ""} onChange={(e) => onChange({ vendor_invoice_date: e.target.value })} />
            <TextField size="small" type="number" label="Nominal nota" value={row.vendor_invoice_amount ?? ""} onChange={(e) => onChange({ vendor_invoice_amount: e.target.value })}
              helperText="Selisih > Rp 5 dari nominal dibayar ditolak; catat lewat Invoice Masukan." />
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
