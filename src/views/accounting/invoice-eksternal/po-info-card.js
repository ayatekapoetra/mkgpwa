"use client";

import { alpha, useTheme } from "@mui/material/styles";
import { Avatar, Box, Chip, Divider, Grid, LinearProgress, Stack, Tooltip, Typography } from "@mui/material";
import { Bank, Box as BoxIcon, Building, Calendar, Call, Home2, MessageText, ReceiptText, ShoppingCart, Wallet2 } from "iconsax-react";

import { formatDate, poInfoSummary, rupiah } from "./utils";
import { kategoriInfo } from "views/master/pemasok/kategori";

const initials = (name) =>
  String(name || "?").replace(/^(PT|CV|UD|TB|TK)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function SectionTitle({ icon: Icon, children }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
      <Icon size={16} variant="Bulk" />
      <Typography variant="overline" sx={{ lineHeight: 1.2, letterSpacing: 0.6, color: "text.secondary" }}>{children}</Typography>
    </Stack>
  );
}

function Progress({ value, color }) {
  return <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, value))} color={color} sx={{ height: 6, borderRadius: 3, my: 0.75 }} />;
}

function Step({ label, date, note, active, color }) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 120 }}>
      <Stack direction="row" spacing={0.75} alignItems="center">
        <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: active ? color : "divider", flexShrink: 0 }} />
        <Typography variant="caption" color="text.secondary">{label}</Typography>
      </Stack>
      <Typography variant="body2" fontWeight={600} sx={{ pl: 2.25 }}>{date ? formatDate(date) : "—"}</Typography>
      {note ? <Typography variant="caption" color="text.secondary" sx={{ pl: 2.25 }}>{note}</Typography> : null}
    </Stack>
  );
}

const dueText = (days) => (days == null ? null : days < 0 ? `lewat ${-days} hari` : days === 0 ? "hari ini" : `${days} hari lagi`);

/** PRD-P2PAP-001 Tahap 1 — kartu ringkasan PO terpilih di form Invoice Masukan (PEMBELIAN_PO). */
export default function PoInfoCard({ candidate, action }) {
  const theme = useTheme();
  const info = poInfoSummary(candidate);
  if (!info) return null;
  const pemasok = candidate.pemasok || {};
  const dueColor = { OVERDUE: theme.palette.error.main, SOON: theme.palette.warning.main, OK: theme.palette.success.main }[info.dueStatus] || theme.palette.text.disabled;
  const catatan = String(candidate.catatan || "").trim();
  const kategori = kategoriInfo(pemasok.kategori);
  const akun = pemasok.akun_hutang || kategori?.akun || null;

  return (
    <Box sx={{ mt: 1.5, border: 1, borderColor: "divider", borderLeft: 4, borderLeftColor: "primary.main", borderRadius: 1.5, overflow: "hidden" }}>
      {/* Judul: no PO, status, nilai faktur */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }} justifyContent="space-between"
        sx={{ px: 2, py: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.06) }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar variant="rounded" sx={{ bgcolor: "primary.main", width: 40, height: 40 }}><ShoppingCart size={22} color="#fff" variant="Bold" /></Avatar>
          <Box>
            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="subtitle1" fontWeight={700}>PO {candidate.kdpo}</Typography>
              <Chip size="small" label={info.metode} color={info.isCash ? "default" : "info"} />
              <Chip size="small" variant="outlined" label={Number(candidate.ppn_rate) > 0 ? `PPN ${Number(candidate.ppn_rate)}%` : "Non-PPN"} />
              {info.jasaCount ? <Chip size="small" variant="outlined" label={`${info.jasaCount} jasa`} /> : null}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Faktur {candidate.kdfb}{candidate.kode_pr ? ` · ${candidate.kode_pr}` : ""}
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ alignSelf: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}>
          <Box sx={{ textAlign: { sm: "right" } }}>
            <Typography variant="h5" fontWeight={700} color="primary.main">{rupiah(info.total)}</Typography>
            <Typography variant="caption" color="text.secondary">Nilai faktur PO</Typography>
          </Box>
          {action || null}
        </Stack>
      </Stack>

      {/* Terisi otomatis dari PO: PT, cabang, akun hutang */}
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ px: 2, py: 1, borderTop: 1, borderColor: "divider" }}>
        <Typography variant="caption" color="text.secondary">Otomatis dari PO:</Typography>
        <Chip size="small" icon={<Building size={14} />} label={candidate.bisnis ? `${candidate.bisnis.kode || ""} — ${candidate.bisnis.nama || ""}` : "PT —"} />
        <Chip size="small" icon={<Home2 size={14} />} label={`Cabang ${candidate.cabang?.nama || "—"}`} />
        <Tooltip title="Akun hutang faktur PO di mkgkeu (MKG & MTK) mengikuti kategori pemasok saat faktur dijurnal; pelunasan mengikuti akun di jurnal faktur.">
          <Chip size="small" icon={<Bank size={14} />} label={akun ? `Akun hutang ${akun.kode} ${akun.nama}` : "Akun hutang 21001 Utang Usaha"} />
        </Tooltip>
      </Stack>

      <Divider />

      {/* Pemasok · pembayaran · barang */}
      <Grid container>
        <Grid item xs={12} md={4} sx={{ p: 2, borderRight: { md: 1 }, borderBottom: { xs: 1, md: 0 }, borderColor: "divider" }}>
          <SectionTitle icon={Building}>Pemasok</SectionTitle>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Avatar sx={{ bgcolor: alpha(theme.palette.secondary.main, 0.15), color: "secondary.dark", fontWeight: 700, width: 36, height: 36, fontSize: 14 }}>{initials(pemasok.nama)}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} noWrap title={pemasok.nama}>{pemasok.nama || "—"}</Typography>
              <Typography variant="caption" color="text.secondary">{pemasok.kode || "—"} · TOP default {pemasok.top_hari ?? 0} hari</Typography>
            </Box>
          </Stack>
          {pemasok.kontak || pemasok.telepon ? (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }}>
              <Call size={14} />
              <Typography variant="caption">{[pemasok.kontak, pemasok.telepon].filter(Boolean).join(" · ")}</Typography>
            </Stack>
          ) : null}
          {kategori ? <Chip size="small" variant="outlined" color={kategori.color} label={`Kategori ${kategori.label}`} sx={{ mt: 1, mr: 0.5 }} /> : null}
          {pemasok.aktif === "N" ? <Chip size="small" color="error" label="Pemasok nonaktif" sx={{ mt: 1 }} /> : null}
        </Grid>

        <Grid item xs={12} md={4} sx={{ p: 2, borderRight: { md: 1 }, borderBottom: { xs: 1, md: 0 }, borderColor: "divider" }}>
          <SectionTitle icon={Wallet2}>Pembayaran faktur</SectionTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="baseline">
            <Typography variant="body2">Terbayar <b>{rupiah(info.paid)}</b></Typography>
            <Typography variant="caption" color="text.secondary">{info.paidPct}%</Typography>
          </Stack>
          <Progress value={info.paidPct} color={info.paidPct >= 100 ? "success" : "primary"} />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2">Sisa</Typography>
            <Typography variant="body2" fontWeight={700} color={info.sisa > 0 ? "warning.dark" : "success.main"}>{rupiah(info.sisa)}</Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
            DPP {rupiah(info.dpp)} · PPN {rupiah(info.ppn)}
          </Typography>
        </Grid>

        <Grid item xs={12} md={4} sx={{ p: 2 }}>
          <SectionTitle icon={BoxIcon}>Barang / jasa</SectionTitle>
          <Typography variant="body2"><b>{info.itemCount}</b> item · {info.qtyLabel}</Typography>
          <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mt: 0.5 }}>
            <Typography variant="caption" color="text.secondary">Sudah dikirim (DO)</Typography>
            <Typography variant="caption" color="text.secondary">{info.doItems}/{info.itemCount} item · {info.doPct}%</Typography>
          </Stack>
          <Progress value={info.doPct} color={info.doPct >= 100 ? "success" : "warning"} />
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Home2 size={14} />
            <Typography variant="caption">{candidate.gudang || "Gudang —"}</Typography>
          </Stack>
        </Grid>
      </Grid>

      <Divider />

      {/* Linimasa dokumen */}
      <Box sx={{ px: 2, py: 1.5 }}>
        <SectionTitle icon={Calendar}>Linimasa</SectionTitle>
        <Stack direction="row" spacing={{ xs: 2, sm: 4 }} flexWrap="wrap" useFlexGap>
          <Step label="PO dibuat" date={candidate.po_date} active color={theme.palette.primary.main} />
          <Step label="PO close" date={candidate.close_date} active color={theme.palette.primary.main}
            note={info.closeAfterDays == null ? null : info.closeAfterDays === 0 ? "hari yang sama" : `${info.closeAfterDays} hari setelah PO`} />
          <Step label="Jatuh tempo faktur" date={candidate.faktur_due_date} active={Boolean(candidate.faktur_due_date)} color={dueColor}
            note={info.isCash && !candidate.faktur_due_date ? "tunai" : dueText(info.dueInDays)} />
        </Stack>
      </Box>

      {catatan ? (
        <>
          <Divider />
          <Box sx={{ px: 2, py: 1.5 }}>
            <SectionTitle icon={MessageText}>Catatan PO</SectionTitle>
            <Box sx={{ pl: 1.5, borderLeft: 3, borderColor: alpha(theme.palette.primary.main, 0.35) }}>
              <Typography variant="body2" sx={{ fontStyle: "italic", whiteSpace: "pre-line" }}>{catatan}</Typography>
            </Box>
            {info.references.length ? (
              <Stack direction="row" spacing={0.75} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                {info.references.map((r) => (
                  <Tooltip key={r.ref} title="Nomor referensi dari catatan PO">
                    <Chip size="small" icon={<ReceiptText size={14} />} label={r.label} color="primary" variant="outlined" />
                  </Tooltip>
                ))}
              </Stack>
            ) : null}
          </Box>
        </>
      ) : null}
    </Box>
  );
}
