"use client";

import Link from "next/link";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";

import { BASE, STATUS_META, formatDate, money, periodLabel } from "./utils";

const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", verticalAlign: "middle", borderBottom: "1px solid", borderColor: "divider" };

/** Tabel kasbon; dipakai juga tab Kasbon Karyawan di Orders Payments (tanpa `canExecute`, jadi tombolnya selalu Buka). */
export default function PinjamanList({ rows = [], canExecute = false, emptyText = "Belum ada kasbon." }) {
  if (!rows.length) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">{emptyText}</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Box component="table" data-testid="pkr-table"
        sx={{
          width: "100%", minWidth: 960, borderCollapse: "collapse", fontSize: 13,
          "& th": { ...cellSx, backgroundColor: "background.default", fontWeight: 700, textAlign: "left", position: "sticky", top: 0, zIndex: 1 },
          "& td": cellSx, "& .num": { textAlign: "right", fontVariantNumeric: "tabular-nums" }
        }}>
        <thead>
          <tr><th>Aksi</th><th>No. Kasbon</th><th>Karyawan</th><th>PT</th><th className="num">Nilai</th><th className="num">Sisa</th><th>Cicilan</th><th>Dicairkan</th><th>Status</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const due = canExecute && row.status === "MENUNGGU";
            return (
              <tr key={row.id}>
                <td><Button size="small" variant={due ? "contained" : "outlined"} component={Link} href={`${BASE}/${row.id}`}>{due ? "Cairkan" : "Buka"}</Button></td>
                <td>
                  <Typography variant="body2" fontWeight={700} noWrap>{row.nomor}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">Diterima {formatDate(row.diterima_at)}</Typography>
                </td>
                <td style={{ whiteSpace: "normal", minWidth: 160 }}><Typography variant="body2">{row.karyawan?.nama || "—"}</Typography></td>
                <td>{row.company_code}</td>
                <td className="num"><Typography variant="body2" fontWeight={700}>{money(row.nilai)}</Typography></td>
                <td className="num">{["BERJALAN", "LUNAS"].includes(row.status) ? money(row.sisa) : "—"}</td>
                <td>
                  <Typography variant="body2" noWrap>{row.tenor} bulan</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">mulai {periodLabel(row.mulai_periode)}</Typography>
                </td>
                <td>{formatDate(row.cair_tanggal)}</td>
                <td>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    <Chip size="small" color={STATUS_META[row.status]?.color || "default"} label={row.status_label || STATUS_META[row.status]?.label || row.status} />
                    {row.perlu_penagihan ? <Chip size="small" color="error" variant="outlined" label="Perlu penagihan" /> : null}
                    {row.kabar_tertunda > 0 ? <Chip size="small" color="warning" variant="outlined" label="hrisapp belum dikabari" /> : null}
                  </Stack>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
