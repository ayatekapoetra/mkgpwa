"use client";

import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";

import { money } from "./utils";

const ROLE_LABELS = {
  ACCRUAL: "Utang belum ditagih",
  PRICE_VARIANCE: "Selisih harga (persediaan)",
  EXPENSE: "Beban jasa",
  INPUT_TAX: "PPN Masukan - Pending",
  INPUT_TAX_CREDITABLE: "PPN Masukan",
  WITHHOLDING: "PPh dipotong",
  AP_CONTROL: "Utang usaha",
  ADVANCE: "Uang muka pembelian"
};

/**
 * PRD-P2PAP-001 Tahap 2 (§6.2 E5) — pratinjau jurnal Invoice Masukan untuk PO yang utangnya diakui saat DO.
 * Baris: { role, coa_code, debit, credit }. Kosong (cara lama) → tidak dirender.
 */
export default function JournalPreview({ rows, dpApplied }) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const debit = rows.reduce((s, r) => s + Number(r.debit || 0), 0);
  const credit = rows.reduce((s, r) => s + Number(r.credit || 0), 0);
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" mb={0.5}>Jurnal saat disetujui (utang diakui saat DO)</Typography>
      {Number(dpApplied) > 0 ? (
        <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>Termasuk potong uang muka Rp {money(dpApplied)}.</Typography>
      ) : null}
      <Table size="small">
        <TableHead>
          <TableRow><TableCell>Akun</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Kredit</TableCell></TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={`${r.role}-${i}`}>
              <TableCell>{r.coa_code ? `${r.coa_code} · ` : ""}{ROLE_LABELS[r.role] || r.role}</TableCell>
              <TableCell align="right">{Number(r.debit) ? money(r.debit) : ""}</TableCell>
              <TableCell align="right">{Number(r.credit) ? money(r.credit) : ""}</TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell><b>Total</b></TableCell>
            <TableCell align="right"><b>{money(debit)}</b></TableCell>
            <TableCell align="right"><b>{money(credit)}</b></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Box>
  );
}
