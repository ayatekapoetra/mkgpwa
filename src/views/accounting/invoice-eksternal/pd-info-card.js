"use client";

import Link from "next/link";
import { Box, Button, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import { Refresh2 } from "iconsax-react";

import { pdDivisionLabel } from "views/accounting/pengajuan-dana/division-field";
import { formatDate, rupiah } from "./utils";

function Item({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600} component="div">{children || "—"}</Typography>
    </Box>
  );
}

/**
 * PRD-APEXT-002 — ringkasan faktur Pengajuan Dana yang ditagih (dikunci; ganti dengan tombol "Ganti PD").
 * `info` = values.fund_info (dari kandidat pencarian atau detail invoice).
 */
export default function PdInfoCard({ info, divisionCode, onChange, editing }) {
  if (!info) return null;
  const { pd, faktur, pemasok, rekening } = info;
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 1.5 }}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" fontWeight={700}>{pd?.kode || "Pengajuan Dana"}</Typography>
            <Chip size="small" color="warning" variant="outlined" label="Kredit · menunggu invoice" />
          </Stack>
          {pd?.narasi ? <Typography variant="body2" color="text.secondary">{pd.narasi}</Typography> : null}
        </Box>
        {!editing && onChange ? <Button size="small" variant="outlined" startIcon={<Refresh2 size={16} />} onClick={onChange}>Ganti PD</Button> : null}
      </Stack>
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}><Item label="PT">{info.bisnis_label}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Divisi">{pdDivisionLabel(divisionCode || pd?.division_code) || "—"}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Cabang">{info.cabang_label}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Tanggal PD">{formatDate(pd?.tanggal)}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Pemasok">{pemasok ? `${pemasok.kode || ""} ${pemasok.nama || ""}`.trim() : ""}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Kategori pemasok">{pemasok?.kategori || "— (akun hutang default 21018)"}</Item></Grid>
        <Grid item xs={12} md={6}><Item label="Rekening tujuan (dari PD)">{rekening?.no_rekening ? `${rekening.nm_bank || ""} ${rekening.no_rekening} a.n ${rekening.an || "-"}` : ""}</Item></Grid>
        <Grid item xs={6} md={3}>
          <Item label="Faktur">{faktur?.id ? <Link href={`/faktur-pembelian/${faktur.id}`} target="_blank">{faktur.kdfb}</Link> : faktur?.kdfb}</Item>
        </Grid>
        <Grid item xs={6} md={3}><Item label="Nilai PD (DPP)">{info.dpp != null ? rupiah(info.dpp) : ""}</Item></Grid>
        <Grid item xs={6} md={3}><Item label="Nilai PD (termasuk PPN)">{info.gross != null ? rupiah(info.gross) : ""}</Item></Grid>
      </Grid>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
        Subtotal invoice tidak boleh melebihi nilai PD (DPP). Bila tagihan pemasok lebih besar, revisi Pengajuan Dana terlebih dahulu.
      </Typography>
    </Paper>
  );
}
