"use client";

import Link from "next/link";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { Eye } from "iconsax-react";

import { StatusChip, TaxChips } from "./components";
import { BILLING_LABELS, formatDate, money } from "./utils";

const cellSx = {
  padding: "10px 12px",
  whiteSpace: "nowrap",
  verticalAlign: "middle",
  borderBottom: "1px solid",
  borderColor: "divider",
};

export default function InvoiceList({ rows = [] }) {
  if (!rows.length) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">Tidak ada invoice sesuai filter.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box
        component="table"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
          "& th": { ...cellSx, textAlign: "left", fontWeight: 700, bgcolor: "action.hover", position: "sticky", top: 0, zIndex: 1 },
          "& tbody tr:hover": { bgcolor: "action.hover" },
        }}
      >
        <Box component="thead">
          <Box component="tr">
            <Box component="th">Aksi</Box>
            <Box component="th">No. Invoice</Box>
            <Box component="th">Pelanggan</Box>
            <Box component="th">Entitas</Box>
            <Box component="th">Tgl Invoice</Box>
            <Box component="th">Jatuh Tempo</Box>
            <Box component="th">Jenis</Box>
            <Box component="th" sx={{ textAlign: "right" }}>DPP</Box>
            <Box component="th" sx={{ textAlign: "right" }}>Total Tagihan</Box>
            <Box component="th" sx={{ textAlign: "right" }}>Sisa</Box>
            <Box component="th">Status</Box>
            <Box component="th">Dokumen Pajak</Box>
          </Box>
        </Box>
        <Box component="tbody">
          {rows.map((row) => (
            <Box component="tr" key={row.id}>
              <Box component="td" sx={cellSx}>
                <Button
                  component={Link}
                  href={`/invoices/${row.id}`}
                  size="small"
                  variant="outlined"
                  startIcon={<Eye size={15} />}
                  aria-label={`Detail invoice ${row.display_no}`}
                >
                  Detail
                </Button>
              </Box>
              <Box component="td" sx={cellSx}>
                <Link href={`/invoices/${row.id}`} style={{ textDecoration: "none" }}>
                  <Typography variant="body2" fontWeight={700} color={row.invoice_no ? "primary" : "text.secondary"}>
                    {row.display_no}
                  </Typography>
                </Link>
                {row.contract_ref ? (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Kontrak: {row.contract_ref}
                  </Typography>
                ) : null}
              </Box>
              <Box component="td" sx={cellSx}>
                <Typography variant="body2">{row.customer_name || "—"}</Typography>
                <Typography variant="caption" color="text.secondary">Area {row.area_code || "—"}</Typography>
              </Box>
              <Box component="td" sx={cellSx}>
                <Typography variant="body2">{row.bisnis_initial || "—"}</Typography>
                <Typography variant="caption" color="text.secondary">Divisi {row.division_code || "—"}</Typography>
              </Box>
              <Box component="td" sx={cellSx}>{formatDate(row.invoice_date)}</Box>
              <Box component="td" sx={cellSx}>
                <Typography variant="body2">{formatDate(row.due_date)}</Typography>
                {row.is_overdue ? (
                  <Chip size="small" color="error" variant="outlined" label={`Lewat ${row.overdue_days} hari`} sx={{ mt: 0.5 }} />
                ) : null}
              </Box>
              <Box component="td" sx={cellSx}>{BILLING_LABELS[row.billing_type] || row.billing_type}</Box>
              <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>{money(row.dpp)}</Box>
              <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>
                <Typography variant="body2" fontWeight={700}>{money(row.total_billed)}</Typography>
              </Box>
              <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>
                {["APPROVED", "PARTIALLY_PAID", "PAID", "CLOSED"].includes(row.status) ? money(row.outstanding) : "—"}
              </Box>
              <Box component="td" sx={cellSx}>
                <StatusChip status={row.status} />
              </Box>
              <Box component="td" sx={cellSx}>
                <TaxChips row={row} />
                {!["APPROVED", "PARTIALLY_PAID", "PAID", "CLOSED", "CANCELLED"].includes(row.status) ? (
                  <Typography variant="caption" color="text.secondary">Setelah disetujui</Typography>
                ) : null}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

export function SummaryStack({ children }) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={2} mb={2}>
      {children}
    </Stack>
  );
}
