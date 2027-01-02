"use client";

import { useState } from "react";
import { Box, Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { Copy, TickCircle } from "iconsax-react";

import { MONO, WalletIcon } from "../transfer-bank-kas/form-parts";
import { AttachmentGrid, SubtleTag } from "../transfer-bank-kas/detail-parts";
import { tableSx } from "../pelunasan-bbm-afiliasi/parts";
import { deductionJournal, formatDate, formatDateTime, installmentMeta, journalMeta, kabarMeta, money, periodLabel } from "./utils";

const dotColor = (tone) => (tone === "default" ? "text.disabled" : `${tone}.main`);

export function StatusLine({ tone, children, caption }) {
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: dotColor(tone), position: "relative", top: "6px", flexShrink: 0 }} />
      <Box minWidth={0}>
        <Typography variant="body2">{children}</Typography>
        {caption ? <Typography variant="caption" color={tone === "error" ? "error.main" : tone === "warning" ? "warning.dark" : "text.secondary"} component="div" sx={{ wordBreak: "break-word" }}>{caption}</Typography> : null}
      </Box>
    </Stack>
  );
}

/** Rekening tujuan; nomornya bisa disalin supaya tidak diketik ulang di aplikasi bank. */
export function RecipientAccount({ rekening }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rekening.nomor);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Browser melarang akses papan klip: nomornya tetap bisa diblok dan disalin manual.
    }
  };
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">Rekening tujuan dari HRD</Typography>
      <Stack direction="row" alignItems="center" spacing={0.5}>
        <Typography variant="subtitle2">{rekening?.bank}</Typography>
        <Typography variant="subtitle2" sx={{ fontFamily: MONO }}>{rekening?.nomor}</Typography>
        <Tooltip title={copied ? "Tersalin" : "Salin nomor rekening"}>
          <IconButton size="small" onClick={copy} aria-label="Salin nomor rekening">{copied ? <TickCircle size={15} /> : <Copy size={15} />}</IconButton>
        </Tooltip>
      </Stack>
      <Typography variant="caption" color="text.secondary">a.n. {rekening?.atas_nama}</Typography>
    </Box>
  );
}

/** Jadwal cicilan dan potongannya. Dibaca langsung dari hrisapp, tidak disimpan di mkgapp. */
export function InstallmentTable({ jadwal = [], potongan = [] }) {
  if (!jadwal.length) return <Typography variant="body2" color="text.secondary">Belum ada jadwal.</Typography>;
  const cut = (periode) => potongan.find((p) => p.periode === periode);
  // Gaji terakhir atau potongan yang mundur bisa jatuh di bulan yang tidak ada di jadwal.
  const extra = potongan.filter((p) => !jadwal.some((j) => j.periode === p.periode));
  const note = (p) => (p ? `Rp ${money(p.nilai)}${p.status === "paid" ? "" : " · gaji belum dibayar"}${p.gaji_terakhir ? " · gaji terakhir" : ""}` : "—");
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflowX: "auto" }}>
      <Box component="table" data-testid="pkr-jadwal" sx={{ ...tableSx, minWidth: 460, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
        <thead><tr><th>Cicilan</th><th>Bulan gaji</th><th className="num">Nilai</th><th className="num">Terbayar</th><th>Dipotong di slip</th><th>Status</th></tr></thead>
        <tbody>
          {jadwal.map((j) => {
            const meta = installmentMeta(j.status);
            return (
              <tr key={j.angsuran_ke}>
                <td>{j.angsuran_ke}</td><td>{periodLabel(j.periode)}</td><td className="num">{money(j.nilai)}</td><td className="num">{money(j.terbayar)}</td>
                <td>{note(cut(j.periode))}</td>
                <Box component="td" sx={{ color: meta.color }}>{meta.label}</Box>
              </tr>
            );
          })}
          {extra.map((p) => <tr key={p.periode}><td>—</td><td>{periodLabel(p.periode)}</td><td className="num">—</td><td className="num">—</td><td>{note(p)}</td><td /></tr>)}
        </tbody>
      </Box>
    </Box>
  );
}

/** Satu pencairan, pelunasan, atau saldo awal: nilai, kas/bank, bukti, dan status jurnalnya. */
export function MoneyCard({ mutasi: m, onOpen, onCancel, busy }) {
  const cancelled = m.status === "DIBATALKAN";
  const out = m.jenis === "PENCAIRAN";
  const opening = m.jenis === "SALDO_AWAL";
  const journal = journalMeta(m.jurnal, cancelled, opening);
  return (
    <Box data-testid={`pkr-mutasi-${m.id}`} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.75 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
        <Box minWidth={0}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle2">{m.jenis_label}</Typography>
            {cancelled ? <SubtleTag color="error">Dibatalkan</SubtleTag> : null}
          </Stack>
          <Typography variant="caption" color="text.secondary" component="div"><Box component="span" sx={{ fontFamily: MONO }}>{m.kode}</Box> · {formatDate(m.tanggal)} · {m.created_by_name || "—"}</Typography>
        </Box>
        <Box textAlign="right" flexShrink={0}>
          <Typography variant="subtitle1" sx={{ fontVariantNumeric: "tabular-nums", textDecoration: cancelled ? "line-through" : "none", color: cancelled ? "text.disabled" : out || opening ? "text.primary" : "success.main" }}>{opening ? "" : out ? "−" : "+"}{money(m.nilai)}</Typography>
          {m.biaya_admin > 0 ? <Typography variant="caption" color="text.secondary" component="div">biaya admin {money(m.biaya_admin)}</Typography> : null}
        </Box>
      </Stack>
      {m.wallet ? (
        <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary" mt={1}>
          <WalletIcon type={m.wallet.type} size={15} />
          <Typography variant="body2" color="text.primary">{m.wallet.name || "—"}</Typography>
          {m.referensi ? <Typography variant="caption">· ref. {m.referensi}</Typography> : null}
        </Stack>
      ) : <Typography variant="body2" color="text.secondary" mt={1}>Uangnya sudah diterima karyawan sebelum 2027, jadi tidak lewat kas atau bank.</Typography>}
      <Box mt={1}><StatusLine tone={journal.tone} caption={journal.issue ? m.jurnal?.pesan : null}>{journal.text}</StatusLine></Box>
      {cancelled ? <Typography variant="caption" color="text.secondary" component="div" mt={1} sx={{ wordBreak: "break-word" }}>Dibatalkan {m.cancelled_by_name || "—"}, {formatDateTime(m.cancelled_at)}: “{m.cancel_reason}”</Typography> : null}
      {m.files.length ? <Box mt={1.5}><AttachmentGrid files={m.files.map((f) => ({ ...f, datatype: String(f.mime || "").split("/").pop() }))} onOpen={onOpen} testIdPrefix={`pkr-${m.id}`} /></Box> : null}
      {m.bisa_dibatalkan ? <Box mt={1.25} textAlign="right"><Button size="small" color="error" disabled={busy} onClick={() => onCancel(m)} data-testid={`pkr-batal-${m.id}`}>Batalkan pelunasan</Button></Box> : null}
    </Box>
  );
}

/** Potongan kasbon ini dari gaji, per bulan, beserta status jurnalnya. */
export function DeductionTable({ rows }) {
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflowX: "auto" }}>
      <Box component="table" data-testid="pkr-potongan-gaji" sx={{ ...tableSx, minWidth: 520, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
        <thead><tr><th>Bulan gaji</th><th>Gaji dibayar</th><th className="num">Dipotong</th><th>Jurnal mkgkeu</th></tr></thead>
        <tbody>
          {rows.map((p) => {
            const cancelled = p.status === "DIBATALKAN";
            const journal = deductionJournal(p);
            return (
              <tr key={p.id}>
                <td>{periodLabel(p.periode)}</td>
                <td>{cancelled ? "Dibatalkan" : formatDate(p.tanggal_bayar)}</td>
                <Box component="td" className="num" sx={cancelled ? { textDecoration: "line-through", color: "text.disabled" } : undefined}>{money(p.nilai)}</Box>
                <td><StatusLine tone={journal.tone} caption={journal.issue ? p.jurnal?.pesan : cancelled ? p.cancel_reason : null}>{journal.text}</StatusLine></td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}

/** Kabar yang dikirim ke hrisapp, terbaru di atas. */
export function NoticeList({ kabar }) {
  if (!kabar.length) return <Typography variant="body2" color="text.secondary">Belum ada kabar yang perlu dikirim.</Typography>;
  return (
    <Stack spacing={1.25} data-testid="pkr-kabar">
      {kabar.map((k) => {
        const meta = kabarMeta(k);
        return <StatusLine key={k.id} tone={meta.tone} caption={k.last_error && k.status !== "SENT" ? `${meta.text}. ${k.last_error}` : `${meta.text}${k.sent_at ? ` · ${formatDateTime(k.sent_at)}` : ""}`}>{k.label}</StatusLine>;
      })}
    </Stack>
  );
}
