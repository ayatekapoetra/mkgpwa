"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { Add as AddIcon } from "iconsax-react";

import MainCard from "components/MainCard";
import { tableSx } from "./parts";
import { BASE, money, openPeriods, pairKey, periodLabel } from "./utils";

/** Sisa utang solar satu pasangan PT, dirinci per bulan pemakaian. */
function PairCard({ pair, canCreate }) {
  const [all, setAll] = useState(false);
  const open = openPeriods(pair);
  const rows = all ? pair.periods : open;
  const hidden = pair.periods.length - open.length;
  return (
    <MainCard content={false} data-testid={`pba-pair-${pair.debtor_company}-${pair.creditor_company}`}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ px: 2.5, py: 2 }}>
        <Box minWidth={0}>
          <Typography variant="caption" color="text.secondary" component="div">Utang solar {pair.debtor_name} ke {pair.creditor_name}</Typography>
          <Typography variant="h4" sx={{ fontVariantNumeric: "tabular-nums" }}>Rp {money(pair.sisa)}</Typography>
          <Typography variant="caption" color="text.secondary" component="div">
            {pair.sisa > 0 ? "belum dilunasi" : "sudah lunas"}{pair.pending > 0 ? ` · Rp ${money(pair.pending)} menunggu persetujuan` : ""}
          </Typography>
        </Box>
        {canCreate && pair.sisa > 0 ? (
          <Button variant="contained" startIcon={<AddIcon />} component={Link} href={`${BASE}/create?debtor=${encodeURIComponent(pair.debtor_company)}&creditor=${encodeURIComponent(pair.creditor_company)}`} sx={{ flexShrink: 0 }} data-testid="pba-create">
            Buat Pelunasan
          </Button>
        ) : null}
      </Stack>
      {rows.length ? (
        <Box sx={{ overflowX: "auto", borderTop: "1px solid", borderColor: "divider" }}>
          <Box component="table" sx={{ ...tableSx, minWidth: 620 }}>
            <thead>
              <tr><th>Bulan BBM</th><th className="num">Utang</th><th className="num">Sudah dilunasi</th><th className="num">Menunggu persetujuan</th><th className="num">Sisa</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.period}>
                  <td>{periodLabel(p.period)}</td>
                  <td className="num">{money(p.total)}</td>
                  <td className="num">{money(p.settled)}</td>
                  <td className="num">{money(p.pending)}</td>
                  <Box component="td" className="num" sx={{ fontWeight: 600, color: p.sisa < 0 ? "error.main" : undefined }}>{money(p.sisa)}</Box>
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>
      ) : null}
      {hidden > 0 ? (
        <Box sx={{ px: 1.5, py: 1 }}><Button size="small" onClick={() => setAll((v) => !v)}>{all ? "Sembunyikan bulan yang lunas" : `Tampilkan ${hidden} bulan yang sudah lunas`}</Button></Box>
      ) : null}
    </MainCard>
  );
}

export default function OutstandingCards({ pairs, readiness, canCreate, error }) {
  if (error) return <Alert severity="error" sx={{ mb: 2 }}>Gagal memuat sisa utang solar. {error.message}</Alert>;
  return (
    <Stack spacing={2} mb={2}>
      {readiness?.message ? <Alert severity="info">{readiness.message}</Alert> : null}
      {pairs.map((pair) => <PairCard key={pairKey(pair)} pair={pair} canCreate={canCreate && Boolean(readiness?.ready)} />)}
      {readiness?.ready && !pairs.length ? <Alert severity="info">Belum ada utang solar antar-PT. Utang muncul setelah akuntan memposting Proses HPP BBM di mkgkeu.</Alert> : null}
    </Stack>
  );
}
