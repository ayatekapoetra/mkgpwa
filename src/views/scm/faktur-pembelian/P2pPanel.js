"use client";

import Link from "next/link";
import { Alert, Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";

import { money, qty, useP2pAccountingAccess, useP2pPoItems } from "api/p2p";

/**
 * PRD-P2PAP-001 Tahap 2 — posisi item PO faktur ini bila utangnya diakui saat DO (trx_p2p_po_items).
 * Hanya tampil untuk pengguna dengan akses Rekonsiliasi Pembelian dan PO mode baru.
 */
export default function P2pPanel({ poId, fakturId }) {
  const { permissions } = useP2pAccountingAccess();
  const enabled = Boolean(poId) && Boolean(permissions.can_read);
  const { rows, error } = useP2pPoItems({ po_id: poId, perPage: 200 }, enabled);
  const list = (Array.isArray(rows) ? rows : []).filter((r) => !fakturId || !r.faktur_id || Number(r.faktur_id) === Number(fakturId));
  if (!enabled || (!list.length && !error)) return null;
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="subtitle1" mb={1}>Utang diakui saat DO (posisi per item PO)</Typography>
      {error ? <Alert severity="warning">{error.message}</Alert> : null}
      {list.length ? (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Barang / jasa</TableCell><TableCell align="right">Qty PO</TableCell><TableCell align="right">DO</TableCell>
                <TableCell align="right">Terima</TableCell><TableCell align="right">Ditagih</TableCell><TableCell align="right">Perjalanan</TableCell>
                <TableCell align="right">Belum ditagih</TableCell><TableCell align="right">Uang muka</TableCell><TableCell align="right">Utang</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {list.map((r) => (
                <TableRow key={r.poitem_id}>
                  <TableCell>{r.kode_barang ? `${r.kode_barang} · ` : ""}{r.barang}</TableCell>
                  <TableCell align="right">{qty(r.qty.po)}</TableCell>
                  <TableCell align="right">{qty(r.qty.dispatched)}</TableCell>
                  <TableCell align="right">{qty(r.qty.received)}</TableCell>
                  <TableCell align="right">{qty(r.qty.invoiced)}</TableCell>
                  <TableCell align="right">{money(r.balances.transit)}</TableCell>
                  <TableCell align="right">{money(r.balances.accrual)}</TableCell>
                  <TableCell align="right">{money(r.balances.advance)}</TableCell>
                  <TableCell align="right">{money(r.balances.ap)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : null}
      <Typography variant="caption" color="text.secondary">
        Utang usaha baru terbentuk saat Invoice Masukan disetujui. Rincian mutasi di <Link href="/akuntansi/rekonsiliasi-pembelian">Rekonsiliasi Pembelian</Link>.
      </Typography>
    </Box>
  );
}
