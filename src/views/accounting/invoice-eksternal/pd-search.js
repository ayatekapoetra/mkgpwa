"use client";

import { useEffect, useRef, useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Alert, Box, Button, Chip, CircularProgress, InputAdornment, Paper, Stack, TextField, Typography
} from "@mui/material";
import { ArrowRight2, SearchNormal1 } from "iconsax-react";

import { searchInvoiceMasukanPd } from "api/invoice-eksternal";
import { formatDate, rupiah } from "./utils";

/** Hasil cari: satu faktur PD kredit = satu kartu yang bisa diklik. */
function ResultCard({ candidate: c, onPick }) {
  const theme = useTheme();
  const items = (c.lines || []).map((l) => l.uraian).filter(Boolean);
  return (
    <Paper
      variant="outlined"
      onClick={() => onPick(c)}
      onKeyDown={(e) => { if (e.key === "Enter") onPick(c); }}
      tabIndex={0}
      role="button"
      sx={{
        p: 1.5, cursor: "pointer", transition: "all .15s",
        "&:hover, &:focus-visible": { borderColor: "primary.main", bgcolor: alpha(theme.palette.primary.main, 0.04), outline: "none" },
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle2" fontWeight={700}>{c.pd?.kode}</Typography>
            <Typography variant="caption" color="text.secondary">{formatDate(c.pd?.tanggal)} · faktur {c.faktur?.kdfb}</Typography>
          </Stack>
          <Typography variant="body2" noWrap>{c.pemasok?.nama || "—"}</Typography>
          <Typography variant="caption" display="block" color="text.secondary" noWrap>
            {items.slice(0, 2).join(", ")}{items.length > 2 ? ` +${items.length - 2} item lain` : ""}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="subtitle2" fontWeight={700}>{rupiah(c.gross)}</Typography>
            <Typography variant="caption" color="text.secondary">DPP {rupiah(c.dpp)}{Number(c.ppn) > 0 ? " + PPN" : ""}</Typography>
          </Box>
          <ArrowRight2 size={18} />
        </Stack>
      </Stack>
    </Paper>
  );
}

/**
 * PRD-APEXT-002 — langkah pertama Invoice Masukan PENGAJUAN_DANA: cari faktur PD metode kredit yang menunggu
 * invoice resmi pemasok. Daftar terbaru tampil saat dibuka; ketik no PD / faktur / pemasok lalu Cari / Enter.
 */
export default function PdSearch({ onPick, disabled, fakturId = null }) {
  const [text, setText] = useState("");
  const [state, setState] = useState({ loading: true, rows: null, error: null, query: "" });
  const inputRef = useRef(null);

  const run = async (raw = text, { auto = false } = {}) => {
    const query = String(raw || "").trim();
    setState({ loading: true, rows: null, error: null, query });
    try {
      const rows = await searchInvoiceMasukanPd(query ? { search: query } : {});
      const exact = query ? rows.filter((r) => [r.pd?.kode, r.faktur?.kdfb].some((k) => String(k || "").toLowerCase() === query.toLowerCase())) : [];
      if (!auto && (exact.length === 1 || (query && rows.length === 1))) {
        onPick(exact[0] || rows[0]);
        return;
      }
      setState({ loading: false, rows, error: null, query });
    } catch (err) {
      setState({ loading: false, rows: null, error: err?.message || "Gagal mencari Pengajuan Dana", query });
    }
  };

  // Dibuka dari detail Faktur Pembelian: faktur itu langsung dipilih; bila tidak tersedia, tampilkan daftar biasa + alasannya.
  const openPreset = async () => {
    setState({ loading: true, rows: null, error: null, query: "" });
    try {
      const rows = await searchInvoiceMasukanPd({ faktur_id: fakturId });
      if (rows.length === 1) {
        onPick(rows[0]);
        return;
      }
      await run("", { auto: true });
      setState((prev) => ({ ...prev, error: "Faktur yang dipilih dari Faktur Pembelian tidak tersedia: mungkin sudah punya Invoice Masukan aktif, sudah lunas, atau utangnya sudah diakui saat Verify PD. Pilih dari daftar di bawah." }));
    } catch (err) {
      setState({ loading: false, rows: null, error: err?.message || "Gagal memuat faktur Pengajuan Dana", query: "" });
    }
  };

  useEffect(() => {
    if (disabled) return;
    if (fakturId) openPreset();
    else run("", { auto: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, fakturId]);

  return (
    <Box sx={{ maxWidth: 880 }}>
      <Typography variant="subtitle1" fontWeight={700}>Cari Pengajuan Dana yang ditagih</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Hanya Pengajuan Dana metode <b>Kredit</b> ke pemasok yang sudah diverifikasi dan belum punya Invoice Masukan. PT, cabang, pemasok,
        rekening, dan baris tagihan terisi dari Pengajuan Dana.
      </Typography>
      <Stack direction="row" spacing={1}>
        <TextField
          inputRef={inputRef}
          autoFocus
          fullWidth
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); run(); } }}
          placeholder="Contoh: PD-261102MKG00003 (boleh sebagian, no faktur, atau nama pemasok)"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchNormal1 size={18} /></InputAdornment> }}
        />
        <Button variant="contained" onClick={() => run()} disabled={disabled || state.loading} sx={{ minWidth: 112 }}
          startIcon={state.loading ? <CircularProgress size={16} color="inherit" /> : <SearchNormal1 size={18} />}>
          Cari
        </Button>
      </Stack>

      {state.error ? <Alert severity="warning" sx={{ mt: 1.5 }}>{state.error}</Alert> : null}
      {state.rows && !state.rows.length ? (
        <Alert severity="info" sx={{ mt: 1.5 }}>
          {state.query ? <>Pengajuan Dana &quot;{state.query}&quot; tidak ditemukan. </> : "Belum ada Pengajuan Dana kredit yang menunggu invoice. "}
          Pastikan PD sudah <b>diverifikasi</b>, item ke pemasok bermetode <b>Kredit</b>, fakturnya belum lunas, dan belum punya Invoice Masukan.
        </Alert>
      ) : null}
      {state.rows && state.rows.length ? (
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">
            {state.query ? `${state.rows.length >= 50 ? "50+" : state.rows.length} faktur cocok dengan "${state.query}"` : `${state.rows.length >= 50 ? "50+" : state.rows.length} faktur terbaru menunggu invoice`} — pilih salah satu
          </Typography>
          <Stack spacing={1} sx={{ mt: 0.75, maxHeight: 420, overflowY: "auto", pr: 0.5 }}>
            {state.rows.map((c) => <ResultCard key={c.faktur.id} candidate={c} onPick={onPick} />)}
          </Stack>
        </Box>
      ) : null}
    </Box>
  );
}
