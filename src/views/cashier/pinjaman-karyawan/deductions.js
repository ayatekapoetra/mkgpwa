"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Link as MuiLink, Stack, Typography } from "@mui/material";

import { useEmployeeLoanDeduction } from "api/pinjaman-karyawan";
import { MONO } from "../transfer-bank-kas/form-parts";
import { InfoGrid, InfoItem } from "../transfer-bank-kas/detail-parts";
import { tableSx } from "../pelunasan-bbm-afiliasi/parts";
import { StatusLine } from "./parts";
import { BASE, deductionJournal, formatDate, formatDateTime, money, periodLabel } from "./utils";

const boxSx = { border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflowX: "auto" };
const StatusChip = ({ row }) => <Chip size="small" color={row.status === "AKTIF" ? "success" : "default"} label={row.status_label} />;

/** Potongan gaji yang dikirim hrisapp: satu baris per PT per periode gaji. Baca-saja; perubahannya lewat Periode Gaji di hrisapp. */
export default function DeductionList({ rows = [] }) {
  const [openId, setOpenId] = useState(null);
  if (!rows.length) return <Box py={6} textAlign="center"><Typography color="text.secondary">Belum ada potongan gaji. Barisnya muncul setelah periode gaji ditandai dibayar di hrisapp.</Typography></Box>;
  return (
    <>
      <Box sx={{ ...boxSx, border: 0 }}>
        <Box component="table" data-testid="pkr-potongan-table" sx={{ ...tableSx, minWidth: 860 }}>
          <thead><tr><th>Aksi</th><th>Periode gaji</th><th>PT</th><th>Gaji dibayar</th><th className="num">Kasbon</th><th className="num">Total potongan</th><th>Jurnal mkgkeu</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((row) => {
              const journal = deductionJournal(row);
              return (
                <tr key={row.id}>
                  <td><Button size="small" variant="outlined" onClick={() => setOpenId(row.id)} data-testid={`pkr-potongan-${row.id}`}>Rincian</Button></td>
                  <td>
                    <Typography variant="body2" fontWeight={700} noWrap>{periodLabel(row.periode)}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ fontFamily: MONO }}>{row.nomor}</Typography>
                  </td>
                  <td>{row.company_code}</td>
                  <td>{formatDate(row.tanggal_bayar)}</td>
                  <td className="num">{row.jumlah}</td>
                  <td className="num"><Typography variant="body2" fontWeight={700}>{money(row.total)}</Typography></td>
                  <td><StatusLine tone={journal.tone}>{journal.text}</StatusLine></td>
                  <td><StatusChip row={row} /></td>
                </tr>
              );
            })}
          </tbody>
        </Box>
      </Box>
      {openId ? <DeductionDialog id={openId} onClose={() => setOpenId(null)} /> : null}
    </>
  );
}

function DeductionDialog({ id, onClose }) {
  const { doc, loading, error } = useEmployeeLoanDeduction(id);
  const journal = doc ? deductionJournal(doc) : null;
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{doc ? `Potongan gaji ${periodLabel(doc.periode)} · ${doc.company_code}` : "Potongan gaji"}</DialogTitle>
      <DialogContent dividers data-testid="pkr-potongan-detail">
        {loading ? <Box py={4} textAlign="center"><CircularProgress size={26} /></Box> : error || !doc ? <Alert severity="error">{error?.message || "Rincian tidak ditemukan"}</Alert> : (
          <Stack spacing={2.5}>
            <InfoGrid>
              <InfoItem label="Nomor" hint={doc.versi > 1 ? `kiriman ke-${doc.versi}` : undefined}>{doc.nomor}</InfoItem>
              <InfoItem label="Gaji dibayar" hint="tanggal jurnal">{formatDate(doc.tanggal_bayar)}</InfoItem>
              <InfoItem label="Total potongan" hint={`${doc.jumlah} kasbon`}>Rp {money(doc.total)}</InfoItem>
            </InfoGrid>
            {doc.status === "DIBATALKAN" ? <Alert severity="info">Dibatalkan {doc.cancelled_by_name || "hrisapp"}, {formatDateTime(doc.cancelled_at)}{doc.cancel_reason ? `: “${doc.cancel_reason}”` : ""}. Sisa kasbon sudah dikembalikan.</Alert> : null}
            <StatusLine tone={journal.tone} caption={journal.issue ? doc.jurnal?.pesan || "Minta akunting membuka Perlu Tindakan di mkgkeu. Jangan mencatat ulang." : null}>{journal.text}</StatusLine>
            {doc.items.length ? (
              <Box sx={boxSx}>
                <Box component="table" sx={{ ...tableSx, minWidth: 520, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
                  <thead><tr><th>No. kasbon</th><th>Karyawan</th><th className="num">Dipotong</th><th className="num">Sisa sekarang</th></tr></thead>
                  <tbody>
                    {doc.items.map((i) => (
                      <tr key={i.pinjaman_id}>
                        <td><MuiLink component={Link} href={`${BASE}/${i.pinjaman_id}`}>{i.nomor}</MuiLink></td><td>{i.karyawan_nama}</td><td className="num">{money(i.nilai)}</td><td className="num">{money(i.sisa)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Box>
              </Box>
            ) : null}
            {doc.riwayat.length ? (
              <Box>
                <Typography variant="subtitle2" mb={0.75}>Kiriman sebelumnya</Typography>
                <Stack spacing={0.75}>
                  {doc.riwayat.map((r) => <Typography key={r.versi} variant="body2" color="text.secondary">Ke-{r.versi}: Rp {money(r.total)}, {r.jumlah} kasbon. Dibatalkan {formatDateTime(r.cancelled_at)}{r.cancel_reason ? `: “${r.cancel_reason}”` : ""}</Typography>)}
                </Stack>
              </Box>
            ) : null}
          </Stack>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Tutup</Button></DialogActions>
    </Dialog>
  );
}
