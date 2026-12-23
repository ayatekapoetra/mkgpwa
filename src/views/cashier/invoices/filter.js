"use client";

import { useEffect, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  SwipeableDrawer,
  TextField,
  Typography,
} from "@mui/material";

import { useInvoiceOptions } from "api/ar-invoices";

import { BUPOT_META, buildDefaultFilters, EFAKTUR_META, STATUS_FILTERS } from "./utils";

const pick = (list, id) => list.find((row) => String(row.id) === String(id)) || null;

export default function InvoiceFilter({ open, params, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState({ ...buildDefaultFilters(), ...params });
  const { options } = useInvoiceOptions(open);

  useEffect(() => {
    if (open) setDraft({ ...buildDefaultFilters(), ...params });
  }, [open, params]);

  const setField = (key) => (event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }));
  const setToggle = (key) => (event) => setDraft((prev) => ({ ...prev, [key]: event.target.checked ? "Y" : "" }));

  return (
    <SwipeableDrawer anchor="right" open={open} onClose={onClose} onOpen={() => {}} PaperProps={{ sx: { width: { xs: "100%", sm: 380 } } }}>
      <Box sx={{ p: 2.5 }}>
        <Typography variant="h5" mb={2}>
          Filter Invoice
        </Typography>
        <Stack spacing={2}>
          <TextField size="small" label="Cari" placeholder="No. invoice, pelanggan, kontrak, faktur, bupot" value={draft.q} onChange={setField("q")} />

          <TextField select size="small" label="Status" value={draft.status} onChange={setField("status")}>
            {STATUS_FILTERS.map((o) => (
              <MenuItem key={o.value || "all"} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <Autocomplete
            size="small"
            options={options.entities}
            value={pick(options.entities, draft.bisnis_id)}
            onChange={(_, val) => setDraft((prev) => ({ ...prev, bisnis_id: val?.id ?? "" }))}
            getOptionLabel={(o) => (o ? `${o.initial} — ${o.name}` : "")}
            isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
            renderInput={(p) => <TextField {...p} label="Entitas Penerbit" />}
          />

          <Autocomplete
            size="small"
            options={options.customers}
            value={pick(options.customers, draft.pelanggan_id)}
            onChange={(_, val) => setDraft((prev) => ({ ...prev, pelanggan_id: val?.id ?? "" }))}
            getOptionLabel={(o) => (o ? `${o.nama}${o.abbr ? ` (${o.abbr})` : ""}` : "")}
            isOptionEqualToValue={(a, b) => String(a?.id) === String(b?.id)}
            renderInput={(p) => <TextField {...p} label="Pelanggan" />}
          />

          <Stack direction="row" spacing={1.5}>
            <TextField select fullWidth size="small" label="Divisi" value={draft.division_code} onChange={setField("division_code")}>
              <MenuItem value="">Semua</MenuItem>
              {options.divisions.filter((d) => d.selectable !== false).map((d) => (
                <MenuItem key={d.code} value={d.code}>
                  {d.prefix} — {d.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField select fullWidth size="small" label="Jenis Tagihan" value={draft.billing_type} onChange={setField("billing_type")}>
              <MenuItem value="">Semua</MenuItem>
              {options.billing_types.map((b) => (
                <MenuItem key={b.code} value={b.code}>
                  {b.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Stack direction="row" spacing={1.5}>
            <TextField fullWidth size="small" type="date" label="Tgl Invoice dari" InputLabelProps={{ shrink: true }} value={draft.date_from} onChange={setField("date_from")} />
            <TextField fullWidth size="small" type="date" label="sampai" InputLabelProps={{ shrink: true }} value={draft.date_to} onChange={setField("date_to")} />
          </Stack>

          <Divider />

          <Stack direction="row" spacing={1.5}>
            <TextField select fullWidth size="small" label="Faktur Pajak" value={draft.efaktur_status} onChange={setField("efaktur_status")}>
              <MenuItem value="">Semua</MenuItem>
              {Object.entries(EFAKTUR_META).map(([k, m]) => (
                <MenuItem key={k} value={k}>
                  {m.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField select fullWidth size="small" label="Bukti Potong" value={draft.bupot_status} onChange={setField("bupot_status")}>
              <MenuItem value="">Semua</MenuItem>
              {Object.entries(BUPOT_META).map(([k, m]) => (
                <MenuItem key={k} value={k}>
                  {m.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <FormControlLabel control={<Switch checked={draft.overdue_only === "Y"} onChange={setToggle("overdue_only")} />} label="Hanya yang lewat jatuh tempo" />
          <FormControlLabel control={<Switch checked={draft.tax_pending === "Y"} onChange={setToggle("tax_pending")} />} label="Dokumen pajak belum lengkap" />

          <TextField select size="small" label="Baris per halaman" value={draft.perPage} onChange={setField("perPage")}>
            {[10, 25, 50, 100].map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Stack direction="row" spacing={1.5} mt={3}>
          <Button fullWidth variant="outlined" color="secondary" onClick={onReset}>
            Reset
          </Button>
          <Button fullWidth variant="contained" onClick={() => onApply(draft)}>
            Terapkan
          </Button>
        </Stack>
      </Box>
    </SwipeableDrawer>
  );
}
