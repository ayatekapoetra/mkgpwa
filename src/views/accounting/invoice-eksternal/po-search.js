"use client";

import { useRef, useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Alert, Box, Button, Chip, CircularProgress, InputAdornment, Paper, Stack, TextField, Typography
} from "@mui/material";
import { ArrowRight2, SearchNormal1 } from "iconsax-react";

import { searchInvoiceMasukanPo } from "api/invoice-eksternal";
import { candidateItemsSummary, formatDate, rupiah } from "./utils";

/** Hasil cari: satu PO = satu kartu yang bisa diklik. */
function ResultCard({ candidate, onPick }) {
  const theme = useTheme();
  const matched = (candidate.items || []).some((i) => i.matched);
  return (
    <Paper
      variant="outlined"
      onClick={() => onPick(candidate)}
      onKeyDown={(e) => { if (e.key === "Enter") onPick(candidate); }}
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
            <Typography variant="subtitle2" fontWeight={700}>PO {candidate.kdpo}</Typography>
            {candidate.bisnis?.kode ? <Chip size="small" label={candidate.bisnis.kode} color="primary" variant="outlined" /> : null}
            {candidate.cabang?.nama ? <Chip size="small" label={candidate.cabang.nama} variant="outlined" /> : null}
            <Typography variant="caption" color="text.secondary">close {formatDate(candidate.close_date)} · {candidate.metode || "-"}</Typography>
          </Stack>
          <Typography variant="body2" noWrap>{candidate.pemasok?.nama || "—"}</Typography>
          <Typography variant="caption" display="block" noWrap sx={{ color: matched ? "primary.main" : "text.secondary" }}>
            {candidateItemsSummary(candidate)}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="subtitle2" fontWeight={700}>{rupiah(candidate.faktur_grandtotal)}</Typography>
            <Typography variant="caption" color="text.secondary">Faktur {candidate.kdfb}</Typography>
          </Box>
          <ArrowRight2 size={18} />
        </Stack>
      </Stack>
    </Paper>
  );
}

/**
 * PRD-P2PAP-001 Tahap 1 — langkah pertama Invoice Masukan PEMBELIAN_PO: ketik nomor PO lalu Cari / Enter.
 * Satu hasil → langsung dipilih; beberapa hasil → user memilih kartu. PT, cabang, pemasok, dan akun hutang
 * diambil dari PO yang dipilih.
 */
export default function PoSearch({ onPick, disabled }) {
  const [text, setText] = useState("");
  const [state, setState] = useState({ loading: false, rows: null, error: null, query: "" });
  const inputRef = useRef(null);

  const run = async () => {
    const query = text.trim();
    if (query.length < 2) {
      setState({ loading: false, rows: null, error: "Ketik minimal 2 karakter nomor PO", query });
      inputRef.current?.focus();
      return;
    }
    setState({ loading: true, rows: null, error: null, query });
    try {
      const rows = await searchInvoiceMasukanPo({ search: query });
      const exact = rows.filter((r) => String(r.kdpo).toLowerCase() === query.toLowerCase());
      if (exact.length === 1 || rows.length === 1) {
        onPick(exact[0] || rows[0]);
        return;
      }
      setState({ loading: false, rows, error: null, query });
    } catch (err) {
      setState({ loading: false, rows: null, error: err?.message || "Gagal mencari PO", query });
    }
  };

  return (
    <Box sx={{ maxWidth: 880 }}>
      <Typography variant="subtitle1" fontWeight={700}>Cari PO yang ditagih</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Masukkan nomor PO dari invoice pemasok. PT, cabang, pemasok, dan akun hutang terisi otomatis dari PO.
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
          placeholder="Contoh: 65042-2606022 (boleh sebagian, nama pemasok, atau nama barang)"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchNormal1 size={18} /></InputAdornment> }}
        />
        <Button variant="contained" onClick={run} disabled={disabled || state.loading} sx={{ minWidth: 112 }}
          startIcon={state.loading ? <CircularProgress size={16} color="inherit" /> : <SearchNormal1 size={18} />}>
          Cari
        </Button>
      </Stack>

      {state.error ? <Alert severity="warning" sx={{ mt: 1.5 }}>{state.error}</Alert> : null}
      {state.rows && !state.rows.length ? (
        <Alert severity="info" sx={{ mt: 1.5 }}>
          PO "{state.query}" tidak ditemukan. Pastikan PO sudah <b>close</b>, fakturnya aktif, dan belum punya Invoice Masukan.
        </Alert>
      ) : null}
      {state.rows && state.rows.length > 1 ? (
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">
            {state.rows.length >= 50 ? "50+ PO" : `${state.rows.length} PO`} cocok dengan "{state.query}" — pilih salah satu
          </Typography>
          <Stack spacing={1} sx={{ mt: 0.75, maxHeight: 420, overflowY: "auto", pr: 0.5 }}>
            {state.rows.map((c) => <ResultCard key={c.po_id} candidate={c} onPick={onPick} />)}
          </Stack>
        </Box>
      ) : null}
    </Box>
  );
}
