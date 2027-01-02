"use client";

import { useEffect, useState } from "react";
import { Box, Button, Divider, MenuItem, Stack, SwipeableDrawer, TextField, Typography } from "@mui/material";

import { TITLE } from "./utils";

/** Bawaannya tanpa batas tanggal, supaya kasbon lama yang belum lunas tetap tampil. */
export const EMPTY_FILTERS = { q: "", company_code: "", date_start: "", date_end: "", limit: 25 };
const pick = (params) => Object.fromEntries(Object.keys(EMPTY_FILTERS).map((k) => [k, params?.[k] ?? EMPTY_FILTERS[k]]));

/** Drawer filter (pola Transfer Bank-Kas). */
export default function PinjamanFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState(() => pick(params));

  useEffect(() => {
    if (open) setDraft(pick(params));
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
          <TextField label="Cari" placeholder="Nama karyawan / no. kasbon / no. referensi" value={draft.q} onChange={handleChange("q")} />
          <TextField select label="PT pemberi kasbon" value={draft.company_code} onChange={handleChange("company_code")} InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }}>
            <MenuItem value="">Semua</MenuItem>
            <MenuItem value="MKG">MKG</MenuItem>
            <MenuItem value="MTK">MTK</MenuItem>
          </TextField>
          <TextField type="date" label="Diterima dari HRD mulai" InputLabelProps={{ shrink: true }} value={draft.date_start} onChange={handleChange("date_start")} inputProps={{ max: draft.date_end || undefined }} />
          <TextField type="date" label="Diterima dari HRD sampai" InputLabelProps={{ shrink: true }} value={draft.date_end} onChange={handleChange("date_end")} inputProps={{ min: draft.date_start || undefined }} />
          <TextField select label="Baris per halaman" value={draft.limit} onChange={handleChange("limit")}>
            {[10, 25, 50, 100].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button fullWidth variant="outlined" onClick={() => onReset(EMPTY_FILTERS)}>Reset</Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)} data-testid="pkr-filter-apply">Terapkan</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
