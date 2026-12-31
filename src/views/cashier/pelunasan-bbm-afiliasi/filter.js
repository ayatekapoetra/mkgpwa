"use client";

import { useEffect, useState } from "react";
import { Box, Button, Divider, MenuItem, Stack, SwipeableDrawer, TextField, Typography } from "@mui/material";

import { METHODS, STATUS_META, TITLE } from "./utils";

/** Pelunasan jarang (± sebulan sekali), jadi bawaannya tanpa batas tanggal. */
export const EMPTY_FILTERS = { status: "all", method: "", q: "", period: "", date_start: "", date_end: "", limit: 25 };

/** Drawer filter riwayat pelunasan (pola Transfer Bank-Kas). */
export default function PelunasanFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS, ...params });

  useEffect(() => {
    if (open) setDraft({ ...EMPTY_FILTERS, ...params });
  }, [open, params]);

  const handleChange = (name) => (event) => setDraft((current) => ({ ...current, [name]: event.target.value }));

  return (
    <SwipeableDrawer anchor="right" open={open} onClose={onClose} onOpen={() => undefined} disableSwipeToOpen PaperProps={{ sx: { width: { xs: "100%", sm: 430 } } }}>
      <Stack sx={{ height: "100%" }}>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="h5">Filter {TITLE}</Typography>
          <Typography variant="caption" color="text.secondary">Atur kriteria lalu terapkan filter</Typography>
        </Box>
        <Divider />
        <Stack spacing={2} sx={{ p: 2.5, flex: 1, overflowY: "auto" }}>
          <TextField label="Cari" placeholder="Kode / no. referensi / keterangan / invoice sewa" value={draft.q || ""} onChange={handleChange("q")} />
          <TextField select label="Status" value={draft.status || "all"} onChange={handleChange("status")}>
            <MenuItem value="all">Semua</MenuItem>
            {Object.entries(STATUS_META).map(([value, m]) => <MenuItem key={value} value={value}>{m.label}</MenuItem>)}
          </TextField>
          <TextField select label="Cara pelunasan" value={draft.method || ""} onChange={handleChange("method")} InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }}>
            <MenuItem value="">Semua</MenuItem>
            {METHODS.map((m) => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
          </TextField>
          <TextField type="month" label="Bulan BBM" InputLabelProps={{ shrink: true }} value={draft.period || ""} onChange={handleChange("period")} />
          <TextField type="date" label="Tanggal pelunasan mulai" InputLabelProps={{ shrink: true }} value={draft.date_start || ""} onChange={handleChange("date_start")} inputProps={{ max: draft.date_end || undefined }} />
          <TextField type="date" label="Tanggal pelunasan akhir" InputLabelProps={{ shrink: true }} value={draft.date_end || ""} onChange={handleChange("date_end")} inputProps={{ min: draft.date_start || undefined }} />
          <TextField select label="Baris per halaman" value={draft.limit || 25} onChange={handleChange("limit")}>
            {[10, 25, 50, 100].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button fullWidth variant="outlined" onClick={() => { setDraft(EMPTY_FILTERS); onReset(EMPTY_FILTERS); }}>Reset</Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)} data-testid="pba-filter-apply">Terapkan</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
