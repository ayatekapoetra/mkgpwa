"use client";

import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import moment from "moment";
import "moment/locale/id";

import { BASE, STATUS_META, directionLabel, money } from "./utils";

moment.locale("id");

const formatDateLong = (v) => {
  if (!v) return "—";
  const m = moment(v);
  return m.isValid() ? m.format("dddd, DD MMMM YYYY") : String(v).slice(0, 10);
};

const truncate = (v, max = 60) => {
  const s = String(v || "").trim();
  return s.length > max ? `${s.slice(0, max)}…` : s;
};

const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", verticalAlign: "middle", borderBottom: "1px solid", borderColor: "divider" };

/** Sumber → tujuan sesuai arah (data lama tanpa arah: tampilkan bank & kas apa adanya). */
function walletFlow(row) {
  const bank = row.bank_name || "—";
  const kas = row.kas_name || "—";
  if (row.direction === "CASH_TO_BANK") return `${kas} → ${bank}`;
  if (row.direction === "BANK_TO_CASH") return `${bank} → ${kas}`;
  return [row.bank_name, row.kas_name].filter(Boolean).join(" / ") || "—";
}

/** KBT-001 — tabel daftar Transfer Bank-Kas (pola Petty Cash Expenses). */
export default function TransferKasBankList({ rows = [] }) {
  if (!rows.length) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">Tidak ada transfer bank-kas sesuai filter.</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box
        component="table"
        data-testid="trf-table"
        sx={{
          width: "100%",
          minWidth: 1000,
          borderCollapse: "collapse",
          fontSize: 13,
          "& th": { ...cellSx, backgroundColor: "background.default", fontWeight: 700, textAlign: "left", position: "sticky", top: 0, zIndex: 1 },
          "& td": cellSx
        }}
      >
        <thead>
          <tr>
            <th>Aksi</th>
            <th>No. Dokumen</th>
            <th>Arah</th>
            <th>Dari → Ke</th>
            <th>Uraian</th>
            <th style={{ textAlign: "right" }}>Nominal</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isDraft = row.status === "DRAFT";
            const pending = row.status === "DALAM_PERJALANAN";
            return (
              <tr key={row.id}>
                <td>
                  <Button size="small" variant={isDraft || pending ? "contained" : "outlined"} color={pending ? "warning" : "primary"} href={`${BASE}/${row.id}`}>
                    {isDraft ? "Lanjutkan" : pending ? "Konfirmasi" : "Detail"}
                  </Button>
                </td>
                <td>
                  <Typography variant="body2" fontWeight={700} noWrap>{row.kode || `TRF-LAMA-${row.id}`}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{formatDateLong(row.trx_date)}</Typography>
                </td>
                <td>
                  <Typography variant="body2" noWrap>{row.direction_label || directionLabel(row.direction)}</Typography>
                  {row.in_transit ? (
                    <Typography variant="caption" color="warning.main" noWrap display="block">
                      Dalam perjalanan{row.in_date ? ` · diterima ${moment(row.in_date).format("DD MMM YYYY")}` : ""}
                    </Typography>
                  ) : null}
                </td>
                <td>
                  <Typography variant="body2" fontWeight={600} noWrap>{walletFlow(row)}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {[row.bisnis_kode, row.cabang_nama].filter(Boolean).join(" · ") || "—"}
                  </Typography>
                </td>
                <td style={{ whiteSpace: "normal", minWidth: 240 }}>
                  <Typography variant="body2">{truncate(row.narasi) || "—"}</Typography>
                  {row.reff ? <Typography variant="caption" color="text.secondary" display="block">Ref: {row.reff}</Typography> : null}
                </td>
                <td style={{ textAlign: "right" }}>
                  <Typography variant="body2" fontWeight={700}>{money(row.total)}</Typography>
                  {row.fee_amount > 0 ? <Typography variant="caption" color="text.secondary" display="block">Biaya admin {money(row.fee_amount)}</Typography> : null}
                </td>
                <td>
                  <Stack direction="row"><Chip size="small" color={STATUS_META[row.status]?.color || "default"} label={row.status_label || STATUS_META[row.status]?.label || row.status} /></Stack>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
