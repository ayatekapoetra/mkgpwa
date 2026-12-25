"use client";

import { useEffect, useState } from "react";
import { Autocomplete, Box, Button, Divider, MenuItem, Stack, SwipeableDrawer, TextField, Typography } from "@mui/material";
import moment from "moment";

import { usePublicBisnis } from "api/bisnis-unit";
import { useTransferKasBankOptions } from "api/transfer-kasbank";
import { DIRECTIONS } from "./utils";

export const defaultDateStart = () => moment().startOf("month").format("YYYY-MM-DD");
export const defaultDateEnd = () => moment().format("YYYY-MM-DD");

export const EMPTY_FILTERS = {
  status: "all",
  direction: "",
  q: "",
  bisnis_id: "",
  cabang_id: "",
  bank_id: "",
  kas_id: "",
  date_start: defaultDateStart(),
  date_end: defaultDateEnd(),
  limit: 25
};

const byId = (rows, id) => (rows || []).find((r) => String(r.id) === String(id)) || null;

/** Drawer filter daftar Transfer Bank-Kas (pola Orders Payments). */
export default function TransferKasBankFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS, ...params });
  const { bisnisUnit } = usePublicBisnis();
  const bisnis = Array.isArray(bisnisUnit) ? bisnisUnit : bisnisUnit?.rows || [];
  const { options } = useTransferKasBankOptions(open ? draft.bisnis_id : "");

  useEffect(() => {
    if (open) setDraft({ ...EMPTY_FILTERS, date_start: defaultDateStart(), date_end: defaultDateEnd(), ...params });
  }, [open, params]);

  const handleChange = (name) => (event) => setDraft((current) => ({ ...current, [name]: event.target.value }));

  return (
    <SwipeableDrawer anchor="right" open={open} onClose={onClose} onOpen={() => undefined} disableSwipeToOpen PaperProps={{ sx: { width: { xs: "100%", sm: 430 } } }}>
      <Stack sx={{ height: "100%" }}>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="h5">Filter Transfer Bank-Kas</Typography>
          <Typography variant="caption" color="text.secondary">Atur kriteria lalu terapkan filter</Typography>
        </Box>
        <Divider />
        <Stack spacing={2} sx={{ p: 2.5, flex: 1, overflowY: "auto" }}>
          <TextField label="Cari" placeholder="Kode / uraian / no. referensi / bank / kas" value={draft.q || ""} onChange={handleChange("q")} />
          <TextField select label="Status" value={draft.status || "all"} onChange={handleChange("status")}>
            <MenuItem value="all">Semua</MenuItem>
            <MenuItem value="DRAFT">Draft</MenuItem>
            <MenuItem value="DALAM_PERJALANAN">Dalam Perjalanan</MenuItem>
            <MenuItem value="SELESAI">Selesai</MenuItem>
            <MenuItem value="DIBATALKAN">Dibatalkan</MenuItem>
            <MenuItem value="LEGACY">Data Lama</MenuItem>
          </TextField>
          <TextField select label="Arah" value={draft.direction || ""} onChange={handleChange("direction")}>
            <MenuItem value="">Semua</MenuItem>
            {DIRECTIONS.map((d) => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
          </TextField>
          <TextField type="date" label="Tanggal mulai" InputLabelProps={{ shrink: true }} value={draft.date_start || ""} onChange={handleChange("date_start")} inputProps={{ max: draft.date_end || undefined }} />
          <TextField type="date" label="Tanggal akhir" InputLabelProps={{ shrink: true }} value={draft.date_end || ""} onChange={handleChange("date_end")} inputProps={{ min: draft.date_start || undefined }} />
          <Autocomplete
            options={bisnis}
            value={byId(bisnis, draft.bisnis_id)}
            getOptionLabel={(o) => o.name || o.initial || o.kode || ""}
            isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
            onChange={(_, o) => setDraft((c) => ({ ...c, bisnis_id: o?.id || "", cabang_id: "", bank_id: "", kas_id: "" }))}
            renderInput={(p) => <TextField {...p} label="Bisnis Unit" />}
          />
          <Autocomplete
            options={options?.cabang || []}
            value={byId(options?.cabang, draft.cabang_id)}
            getOptionLabel={(o) => o.nama || o.kode || ""}
            isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
            onChange={(_, o) => setDraft((c) => ({ ...c, cabang_id: o?.id || "" }))}
            disabled={!draft.bisnis_id}
            renderInput={(p) => <TextField {...p} label="Cabang" helperText={!draft.bisnis_id ? "Pilih bisnis unit dulu" : undefined} />}
          />
          <Autocomplete
            options={options?.banks || []}
            value={byId(options?.banks, draft.bank_id)}
            getOptionLabel={(o) => [o.name, o.rekening].filter(Boolean).join(" · ")}
            isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
            onChange={(_, o) => setDraft((c) => ({ ...c, bank_id: o?.id || "" }))}
            disabled={!draft.bisnis_id}
            renderInput={(p) => <TextField {...p} label="Rekening bank" helperText={!draft.bisnis_id ? "Pilih bisnis unit dulu" : undefined} />}
          />
          <Autocomplete
            options={options?.kas || []}
            value={byId(options?.kas, draft.kas_id)}
            getOptionLabel={(o) => o.name || ""}
            isOptionEqualToValue={(o, v) => String(o.id) === String(v.id)}
            onChange={(_, o) => setDraft((c) => ({ ...c, kas_id: o?.id || "" }))}
            disabled={!draft.bisnis_id}
            renderInput={(p) => <TextField {...p} label="Kas" helperText={!draft.bisnis_id ? "Pilih bisnis unit dulu" : undefined} />}
          />
          <TextField select label="Baris per halaman" value={draft.limit || 25} onChange={handleChange("limit")}>
            {[10, 25, 50, 100].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => {
              const reset = { ...EMPTY_FILTERS, date_start: defaultDateStart(), date_end: defaultDateEnd() };
              setDraft(reset);
              onReset(reset);
            }}
          >
            Reset
          </Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)} data-testid="trf-filter-apply">Terapkan</Button>
        </Stack>
      </Stack>
    </SwipeableDrawer>
  );
}
