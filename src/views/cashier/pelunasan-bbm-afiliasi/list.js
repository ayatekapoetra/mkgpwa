"use client";

import Link from "next/link";
import { Box, Button, Chip, Typography } from "@mui/material";

import { BASE, STATUS_META, formatDate, money, periodLabel } from "./utils";

const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", verticalAlign: "middle", borderBottom: "1px solid", borderColor: "divider" };

/** Tabel riwayat pelunasan (pola Transfer Bank-Kas). */
export default function PelunasanList({ rows = [], canApprove }) {
  if (!rows.length) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">Belum ada pelunasan sesuai filter.</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box component="table" data-testid="pba-table"
        sx={{
          width: "100%", minWidth: 960, borderCollapse: "collapse", fontSize: 13,
          "& th": { ...cellSx, backgroundColor: "background.default", fontWeight: 700, textAlign: "left", position: "sticky", top: 0, zIndex: 1 },
          "& td": cellSx
        }}>
        <thead>
          <tr><th>Aksi</th><th>No. Dokumen</th><th>Cara</th><th>PT</th><th>Bulan BBM</th><th style={{ textAlign: "right" }}>Nilai</th><th>Status</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isDraft = row.status === "DRAFT";
            const waiting = row.status === "DIAJUKAN" && canApprove;
            return (
              <tr key={row.id}>
                <td>
                  <Button size="small" variant={isDraft || waiting ? "contained" : "outlined"} color={waiting ? "warning" : "primary"} component={Link} href={`${BASE}/${row.id}`}>
                    {isDraft ? "Lanjutkan" : waiting ? "Periksa" : "Detail"}
                  </Button>
                </td>
                <td>
                  <Typography variant="body2" fontWeight={700} noWrap>{row.kode}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{formatDate(row.settlement_date)}</Typography>
                </td>
                <td>
                  <Typography variant="body2" noWrap>{row.method_label}</Typography>
                  {row.vendor_invoice_no || row.reference ? <Typography variant="caption" color="text.secondary" noWrap display="block">{row.vendor_invoice_no || `Ref: ${row.reference}`}</Typography> : null}
                </td>
                <td><Typography variant="body2" noWrap>{row.debtor_company} → {row.creditor_company}</Typography></td>
                <td style={{ whiteSpace: "normal", minWidth: 160 }}><Typography variant="body2">{(row.periods || []).map(periodLabel).join(", ") || "—"}</Typography></td>
                <td style={{ textAlign: "right" }}>
                  <Typography variant="body2" fontWeight={700}>{money(row.amount)}</Typography>
                  {row.fee_amount > 0 ? <Typography variant="caption" color="text.secondary" display="block">Biaya admin {money(row.fee_amount)}</Typography> : null}
                </td>
                <td><Chip size="small" color={STATUS_META[row.status]?.color || "default"} label={row.status_label || STATUS_META[row.status]?.label || row.status} /></td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
