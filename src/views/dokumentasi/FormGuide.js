"use client";

import { useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import { Box, Paper, Stack, Typography } from "@mui/material";
import { ArrowDown2, Calendar, Clock, DocumentUpload, Scan, TickSquare } from "iconsax-react";

import { rich } from "./rich";
import { formItems } from "./search";

/**
 * Panduan mengisi form: tiruan form dengan isian contoh dan nomor di kiri, arti tiap nomor di kanan.
 * form = { title, open?, groups: [{ title?, note?, fields: [field] }], actions?: ["Batal", "Simpan"] }
 * field = { label, type, sample, need, how, example?, avoid?, half?, unit?, options?, when? }
 *   type : text | number | date | time | select | toggle | textarea | upload | check | scan | readonly
 *   need : wajib | opsional | otomatis | bersyarat (jelaskan syaratnya di `when`)
 *   how, example, avoid boleh memakai penanda rich.js ([[Tombol]], **tebal**, tautan panduan).
 */

const NEED = {
  wajib: { label: "Wajib", color: "error" },
  opsional: { label: "Opsional", color: "secondary" },
  otomatis: { label: "Terisi otomatis", color: "info" },
  bersyarat: { label: "Wajib bila", color: "warning" },
};
const TYPE_ICON = { select: ArrowDown2, date: Calendar, time: Clock, scan: Scan, upload: DocumentUpload };

const Marker = ({ n, on }) => (
  <Box component="span" sx={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 600, fontVariantNumeric: "tabular-nums", bgcolor: on ? "primary.main" : (t) => alpha(t.palette.primary.main, t.palette.mode === "dark" ? 0.24 : 0.12), color: on ? "primary.contrastText" : "primary.main", transition: "background-color .15s, color .15s" }}>
    {n}
  </Box>
);

function MockControl({ f }) {
  const Icon = TYPE_ICON[f.type];
  if (f.type === "toggle") {
    return (
      <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.5}>
        {f.options.map((o) => (
          <Box key={o} sx={{ px: 1, py: 0.5, borderRadius: 0.75, border: 1, fontSize: "0.75rem", borderColor: o === f.sample ? "primary.main" : "divider", color: o === f.sample ? "primary.main" : "text.secondary", fontWeight: o === f.sample ? 600 : 400 }}>{o}</Box>
        ))}
      </Stack>
    );
  }
  if (f.type === "check") return <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: "primary.main" }}><TickSquare size={18} variant="Bold" /><Typography variant="caption" color="text.primary">{f.sample}</Typography></Stack>;
  const plain = f.type === "readonly";
  return (
    <Stack direction="row" alignItems={f.type === "textarea" ? "flex-start" : "center"} spacing={1}
      sx={{ minHeight: f.type === "textarea" ? 56 : 34, px: 1.25, py: f.type === "textarea" ? 0.75 : 0.25, borderRadius: 1, border: 1, borderStyle: plain || f.type === "upload" ? "dashed" : "solid", borderColor: "secondary.400", bgcolor: plain ? "action.hover" : "background.paper" }}>
      {f.type === "upload" || f.type === "scan" ? <Box sx={{ color: "text.secondary", lineHeight: 0 }}><Icon size={15} /></Box> : null}
      <Typography sx={{ flex: 1, minWidth: 0, fontSize: "0.8125rem", overflowWrap: "anywhere", color: f.sample ? "text.primary" : "text.secondary" }}>{f.sample || "kosong"}</Typography>
      {f.unit ? <Typography sx={{ fontSize: "0.75rem", color: "text.secondary" }}>{f.unit}</Typography> : null}
      {Icon && f.type !== "upload" && f.type !== "scan" ? <Box sx={{ color: "text.secondary", lineHeight: 0 }}><Icon size={14} /></Box> : null}
    </Stack>
  );
}

function MockGroup({ form, group, first, last, active, onActive }) {
  const theme = useTheme();
  return (
    <Paper variant="outlined" aria-hidden="true" sx={{ overflow: "hidden", bgcolor: "background.default" }}>
      {first ? (
        <Box sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          <Typography sx={{ fontSize: "0.875rem", fontWeight: 600 }}>{form.title}</Typography>
        </Box>
      ) : null}
      <Box sx={{ p: 1.5, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0.5 }}>
        {group.title ? <Typography sx={{ gridColumn: "1 / -1", px: 0.75, pt: 0.25, fontSize: "0.8125rem", fontWeight: 600 }}>{group.title}</Typography> : null}
        {group.fields.map((f) => {
          const on = active === f.n;
          return (
            <Box key={f.n} onMouseEnter={() => onActive(f.n)} onMouseLeave={() => onActive(0)} onClick={() => { window.location.hash = f.id; }}
              sx={{ gridColumn: f.half ? "auto" : "1 / -1", p: 0.75, borderRadius: 1, cursor: "pointer", bgcolor: on ? alpha(theme.palette.primary.main, 0.08) : "transparent", transition: "background-color .15s" }}>
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.5 }}>
                <Marker n={f.n} on={on} />
                <Typography sx={{ fontSize: "0.75rem", lineHeight: 1.3, color: "text.secondary" }}>
                  {f.label}{f.need === "wajib" ? <Box component="span" sx={{ color: "error.main" }}> *</Box> : null}
                </Typography>
              </Stack>
              <MockControl f={f} />
            </Box>
          );
        })}
      </Box>
      {last && form.actions ? (
        <Stack direction="row" justifyContent="flex-end" flexWrap="wrap" useFlexGap spacing={1} sx={{ px: 2, py: 1.25, borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          {form.actions.map((a, i) => {
            const main = i === form.actions.length - 1;
            return <Box key={a} sx={{ px: 1.75, py: 0.625, borderRadius: 1, fontSize: "0.8125rem", fontWeight: 500, border: 1, borderColor: main ? "primary.main" : "divider", bgcolor: main ? "primary.main" : "transparent", color: main ? "primary.contrastText" : "text.secondary" }}>{a}</Box>;
          })}
        </Stack>
      ) : null}
    </Paper>
  );
}

function Explanation({ f, on, onActive }) {
  const theme = useTheme();
  const need = NEED[f.need] || NEED.opsional;
  return (
    <Box component="li" id={f.id} data-jump="" onMouseEnter={() => onActive(f.n)} onMouseLeave={() => onActive(0)}
      sx={{ display: "flex", gap: 1.5, px: 1.25, py: 1.5, scrollMarginTop: "88px", bgcolor: on ? alpha(theme.palette.primary.main, 0.05) : "transparent", "& + &": { borderTop: 1, borderColor: "divider" }, breakInside: "avoid" }}>
      <Marker n={f.n} on={on} />
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap" useFlexGap>
          <Typography variant="subtitle1" component="h4">{f.label}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 600, color: `${need.color}.${theme.palette.mode === "dark" ? "main" : "dark"}` }}>{need.label}{f.when ? ` ${f.when}` : ""}</Typography>
        </Stack>
        <Typography variant="body2" component="div" sx={{ mt: 0.25 }}>{rich(f.how)}</Typography>
        {f.example ? <Typography variant="body2" component="div" color="text.secondary" sx={{ mt: 0.5 }}><b>Contoh:</b> {rich(f.example)}</Typography> : null}
        {f.avoid ? <Typography variant="body2" component="div" color="text.secondary" sx={{ mt: 0.5 }}><b>Hindari:</b> {rich(f.avoid)}</Typography> : null}
      </Box>
    </Box>
  );
}

export default function FormGuide({ id, form }) {
  const [active, setActive] = useState(0);
  const groups = formItems(id, form);
  return (
    <Box sx={{ mb: 4 }}>
      {form.open ? <Typography variant="body1" sx={{ mb: 2, maxWidth: 760 }}>{rich(form.open)}</Typography> : null}
      <Stack spacing={3}>
        {groups.map((group, i) => (
          <Box key={i} sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 5fr) minmax(0, 7fr)" }, gap: { xs: 1.5, md: 3 }, alignItems: "start", "@media print": { gridTemplateColumns: "minmax(0, 5fr) minmax(0, 7fr)" } }}>
            <Box sx={{ position: { md: "sticky" }, top: 88, "@media print": { position: "static" } }}>
              <MockGroup form={form} group={group} first={i === 0} last={i === groups.length - 1} active={active} onActive={setActive} />
            </Box>
            <Box>
              {group.note ? <Typography variant="body2" color="text.secondary" sx={{ px: 1.25, mb: 1 }}>{rich(group.note)}</Typography> : null}
              <Box component="ol" aria-label={`Arti isian ${group.title || form.title}`} sx={{ listStyle: "none", m: 0, p: 0 }}>
                {group.fields.map((f) => <Explanation key={f.n} f={f} on={active === f.n} onActive={setActive} />)}
              </Box>
            </Box>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
