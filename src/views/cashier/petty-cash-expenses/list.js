"use client";

import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import moment from "moment";
import "moment/locale/id";

import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import { STATUS_META, money } from "./utils";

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

/** Tabel daftar Petty Cash Expenses (pola Orders Payments). */
export default function PettyCashList({ rows = [] }) {
  if (!rows.length) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">Tidak ada pengeluaran kas kecil sesuai filter.</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box
        component="table"
        data-testid="pcx-table"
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
            <th>Kas Kecil / Cabang</th>
            <th>Uraian</th>
            <th>Divisi</th>
            <th style={{ textAlign: "right" }}>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isDraft = row.status === "DRAFT";
            return (
              <tr key={row.id}>
                <td>
                  <Button size="small" variant={isDraft ? "contained" : "outlined"} href={`/petty-cash-expenses/${row.id}`}>
                    {isDraft ? "Lanjutkan" : "Detail"}
                  </Button>
                </td>
                <td>
                  <Typography variant="body2" fontWeight={700} noWrap>{row.kode}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{formatDateLong(row.trx_date)}</Typography>
                </td>
                <td>
                  <Typography variant="body2" fontWeight={600} noWrap>{row.kas_name || "—"}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {[row.bisnis_kode, row.cabang_nama].filter(Boolean).join(" · ") || "—"}
                  </Typography>
                </td>
                <td style={{ whiteSpace: "normal", minWidth: 240 }}>
                  <Typography variant="body2">{truncate(row.uraian)}</Typography>
                  {row.penerima ? <Typography variant="caption" color="text.secondary" display="block">Penerima: {row.penerima}</Typography> : null}
                </td>
                <td>{row.division_code ? pdDivisionLabel(row.division_code) : "—"}</td>
                <td style={{ textAlign: "right" }}>
                  <Typography variant="body2" fontWeight={700}>{money(row.total)}</Typography>
                </td>
                <td>
                  <Stack direction="row"><Chip size="small" color={STATUS_META[row.status]?.color || "default"} label={STATUS_META[row.status]?.label || row.status} /></Stack>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
