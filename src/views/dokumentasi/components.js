"use client";

import { Fragment, useEffect, useState } from "react";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Accordion, AccordionDetails, AccordionSummary,
  Box, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography
} from "@mui/material";
import { ArrowDown, ArrowDown2, ArrowRight, InfoCircle, Lamp, TickCircle, Warning2 } from "iconsax-react";

/** Komponen tampilan halaman dokumentasi (dipakai ulang oleh dokumen fitur lain). */

/** Lebar teks yang nyaman dibaca. Tabel, jurnal, dan kartu kasus memakai lebar kolom penuh. */
const TEXT_WIDTH = 760;
/** Jarak berhenti saat lompat ke bagian: tinggi header (64) + ruang napas. */
const SCROLL_MARGIN = "88px";

/** Tautan # di samping judul, muncul saat disorot, untuk menyalin alamat bagian. */
function AnchorMark({ id }) {
  if (!id) return null;
  return (
    <Box component="a" href={`#${id}`} aria-label="Tautan ke bagian ini" className="doc-anchor"
      sx={{ ml: 1, color: "text.secondary", fontWeight: 400, textDecoration: "none", opacity: 0, "&:hover": { color: "primary.main" }, "&:focus-visible": { opacity: 1 }, "@media print": { display: "none" } }}>
      #
    </Box>
  );
}

const showAnchor = { "&:hover .doc-anchor": { opacity: 1 } };

export function DocSection({ id, number, title, intro, children }) {
  return (
    <Box component="section" id={id}
      sx={{ scrollMarginTop: SCROLL_MARGIN, "& + &": { mt: 6, pt: 6, borderTop: 1, borderColor: "divider", scrollMarginTop: "40px" } }}>
      <Stack direction="row" spacing={1.5} alignItems="baseline" sx={{ mb: 1.5, ...showAnchor }}>
        {number ? <Typography variant="h3" component="span" color="primary.main" sx={{ fontVariantNumeric: "tabular-nums" }}>{number}</Typography> : null}
        <Typography variant="h3" component="h2">{title}<AnchorMark id={id} /></Typography>
      </Stack>
      {intro ? <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: TEXT_WIDTH }}>{intro}</Typography> : null}
      {children}
    </Box>
  );
}

export function SubTitle({ id, children }) {
  return (
    <Typography id={id} variant="h5" component="h3" sx={{ mt: 4.5, mb: 1.5, fontSize: "1.0625rem", scrollMarginTop: SCROLL_MARGIN, ...showAnchor }}>
      {children}<AnchorMark id={id} />
    </Typography>
  );
}

export function P({ children, sx }) {
  return <Typography variant="body1" sx={{ mb: 1.5, maxWidth: TEXT_WIDTH, lineHeight: 1.7, ...sx }}>{children}</Typography>;
}

export function Bullets({ items, ordered = false }) {
  return (
    <Box component={ordered ? "ol" : "ul"} sx={{ listStyle: ordered ? "decimal" : "disc", pl: 3, mt: 0, mb: 2, maxWidth: TEXT_WIDTH, "& li": { mb: 0.75, lineHeight: 1.7 } }}>
      {items.map((it, i) => <li key={i}><Typography variant="body1" component="span">{it}</Typography></li>)}
    </Box>
  );
}

const CALLOUT = {
  info: { icon: InfoCircle, color: "info", label: "Catatan" },
  tip: { icon: Lamp, color: "success", label: "Tips" },
  warning: { icon: Warning2, color: "warning", label: "Perhatian" },
  rule: { icon: TickCircle, color: "primary", label: "Aturan" },
};

export function Callout({ type = "info", title, children }) {
  const theme = useTheme();
  const cfg = CALLOUT[type] || CALLOUT.info;
  const Icon = cfg.icon;
  const main = theme.palette[cfg.color].main;
  return (
    <Box sx={{ display: "flex", gap: 1.5, p: 1.75, mb: 2.5, maxWidth: TEXT_WIDTH, borderRadius: 1.5, border: 1, borderColor: alpha(main, 0.35), bgcolor: alpha(main, 0.06) }}>
      <Box sx={{ color: main, pt: 0.25, flexShrink: 0 }}><Icon size={20} variant="Bulk" /></Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.25 }}>{title || cfg.label}</Typography>
        <Typography variant="body2" component="div" sx={{ lineHeight: 1.7 }}>{children}</Typography>
      </Box>
    </Box>
  );
}

/** Di layar sempit tiap baris tabel menjadi satu blok: kolom pertama sebagai judul, sisanya berlabel. */
const stackedTable = (theme) => ({
  [theme.breakpoints.down("sm").replace("@media", "@media screen and")]: {
    "& thead": { display: "none" },
    "& table, & tbody, & tr, & td": { display: "block", width: "100% !important" },
    "& tr": { py: 1.25, borderBottom: 1, borderColor: "divider" },
    "& tr:last-of-type": { borderBottom: 0 },
    "& td": { border: 0, px: "16px !important", py: 0.5, textAlign: "left", whiteSpace: "normal" },
    "& td:after": { display: "none" },
    "& td:not(:first-of-type)[data-label]:before": { content: "attr(data-label)", display: "block", fontSize: "0.75rem", color: "text.secondary" },
  },
});

/**
 * Tabel sederhana: columns = [{ key, label, width?, align? }], rows = [{ key: node, _id?, _sx? }].
 * stack=false mempertahankan bentuk tabel di layar sempit (untuk tabel angka).
 */
export function DocTable({ columns, rows, dense = false, maxWidth = "100%", stack = true }) {
  const theme = useTheme();
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ mb: 2.5, maxWidth, overflowX: "auto", ...(stack ? stackedTable(theme) : {}) }}>
      <Table size={dense ? "small" : "medium"}>
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell key={c.key} align={c.align || "left"} sx={{ width: c.width, whiteSpace: "nowrap", fontWeight: 600, bgcolor: "action.hover" }}>{c.label}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i} id={r._id} data-jump={r._id ? "" : undefined} sx={{ scrollMarginTop: SCROLL_MARGIN, ...r._sx }}>
              {columns.map((c) => (
                <TableCell key={c.key} align={c.align || "left"} data-label={c.label || undefined} sx={{ verticalAlign: "top", lineHeight: 1.6, ...(c.mono ? { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } : {}) }}>
                  {r[c.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/** Tabel pesan error: rows = [{ pesan, sebab, solusi }]. Baris ke-n bisa dituju lewat #error-n. */
export function ErrorTable({ rows }) {
  return (
    <DocTable dense
      columns={[
        { key: "pesan", label: "Pesan", width: 300 },
        { key: "sebab", label: "Penyebab" },
        { key: "solusi", label: "Yang perlu dilakukan" },
      ]}
      rows={rows.map((e, i) => ({ ...e, _id: `error-${i + 1}`, pesan: <Typography variant="body2" fontWeight={600}>{e.pesan}</Typography> }))}
    />
  );
}

/** Tanya jawab: items = [{ q, a }]. Pertanyaan ke-n bisa dituju lewat #faq-n dan langsung terbuka. */
export function FaqList({ items }) {
  const [open, setOpen] = useState([]);
  useEffect(() => {
    const openTarget = () => {
      const match = /^#(faq-\d+)$/.exec(window.location.hash);
      if (match) setOpen((prev) => (prev.includes(match[1]) ? prev : [...prev, match[1]]));
    };
    openTarget();
    window.addEventListener("hashchange", openTarget);
    return () => window.removeEventListener("hashchange", openTarget);
  }, []);
  return (
    <Box sx={{ maxWidth: TEXT_WIDTH }}>
      {items.map((f, i) => {
        const id = `faq-${i + 1}`;
        return (
          <Accordion key={id} id={id} data-jump="" disableGutters variant="outlined" expanded={open.includes(id)}
            onChange={(_, on) => setOpen((prev) => (on ? [...prev, id] : prev.filter((x) => x !== id)))}
            sx={{ scrollMarginTop: SCROLL_MARGIN, "&:not(:last-of-type)": { borderBottom: 0 } }}>
            <AccordionSummary expandIcon={<ArrowDown2 size={16} />}>
              <Typography variant="subtitle1" component="h3">{f.q}</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ pl: 5, py: 1.5 }}>
              <Typography variant="body1" component="div" color="text.secondary" sx={{ lineHeight: 1.7 }}>{f.a}</Typography>
            </AccordionDetails>
          </Accordion>
        );
      })}
    </Box>
  );
}

/** Langkah bernomor. steps = [{ title, body }]. */
export function Steps({ steps }) {
  const theme = useTheme();
  return (
    <Box sx={{ mb: 2.5, maxWidth: TEXT_WIDTH }}>
      {steps.map((s, i) => (
        <Box key={i} sx={{ display: "flex", gap: 2, position: "relative", pb: i === steps.length - 1 ? 0 : 2.5 }}>
          {i < steps.length - 1 ? <Box sx={{ position: "absolute", left: 15, top: 34, bottom: 0, width: 2, bgcolor: alpha(theme.palette.primary.main, 0.2) }} /> : null}
          <Box sx={{ width: 32, height: 32, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>{i + 1}</Box>
          <Box sx={{ pt: 0.5, minWidth: 0 }}>
            <Typography variant="subtitle1" fontWeight={700}>{s.title}</Typography>
            <Typography variant="body2" component="div" color="text.secondary" sx={{ lineHeight: 1.7, "& b": { color: "text.primary" } }}>{s.body}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Kotak status dengan warna. */
export function StatusBox({ label, sub, color = "default" }) {
  const theme = useTheme();
  const main = color === "default" ? theme.palette.grey[600] : theme.palette[color].main;
  return (
    <Box sx={{ px: 1.75, py: 1, borderRadius: 1.5, border: 2, borderColor: main, bgcolor: alpha(main, 0.08), textAlign: "center", minWidth: 120 }}>
      <Typography variant="subtitle2" sx={{ color: main }}>{label}</Typography>
      {sub ? <Typography variant="caption" color="text.secondary">{sub}</Typography> : null}
    </Box>
  );
}

export function FlowArrow({ label, vertical = false }) {
  const Icon = vertical ? ArrowDown : ArrowRight;
  return (
    <Stack alignItems="center" justifyContent="center" sx={{ px: vertical ? 0 : 0.5, py: vertical ? 0.5 : 0, color: "text.secondary", minWidth: vertical ? undefined : 90 }}>
      {label ? <Typography variant="caption" sx={{ textAlign: "center", lineHeight: 1.2, mb: 0.25 }}>{label}</Typography> : null}
      <Icon size={18} />
    </Stack>
  );
}

/** Alur horizontal: nodes = [{ label, sub, color, arrow }] — `arrow` = teks panah menuju node ini. */
export function FlowRow({ nodes }) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} alignItems="center" spacing={0} sx={{ flexWrap: "wrap", rowGap: 1 }}>
      {nodes.map((n, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <>
              <Box sx={{ display: { xs: "none", md: "block" } }}><FlowArrow label={n.arrow} /></Box>
              <Box sx={{ display: { xs: "block", md: "none" } }}><FlowArrow label={n.arrow} vertical /></Box>
            </>
          ) : null}
          <StatusBox label={n.label} sub={n.sub} color={n.color} />
        </Fragment>
      ))}
    </Stack>
  );
}

/** Kartu contoh kasus. */
export function CaseCard({ id, number, title, tags = [], situation, children }) {
  const theme = useTheme();
  return (
    <Paper id={id} data-jump="" variant="outlined" sx={{ mb: 3, overflow: "hidden", scrollMarginTop: SCROLL_MARGIN }}>
      <Box sx={{ px: 2.5, py: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.06), borderBottom: 1, borderColor: "divider" }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Chip size="small" color="primary" label={`Kasus ${number}`} />
          <Typography variant="subtitle1" component="h3">{title}</Typography>
          {tags.map((t) => <Chip key={t} size="small" variant="outlined" label={t} />)}
        </Stack>
      </Box>
      <Box sx={{ px: 2.5, py: 2 }}>
        {situation ? (
          <Box sx={{ mb: 2 }}>
            <Typography variant="overline" color="text.secondary">Situasi</Typography>
            <Typography variant="body1" sx={{ lineHeight: 1.7 }}>{situation}</Typography>
          </Box>
        ) : null}
        {children}
      </Box>
    </Paper>
  );
}

export function Label({ children }) {
  return <Typography variant="overline" color="text.secondary" display="block" sx={{ mt: 1.5 }}>{children}</Typography>;
}

/** Baris perhitungan: rows = [[label, nilai, { bold, minus }]]. */
export function Calc({ rows }) {
  return (
    <Box sx={{ maxWidth: 520, mb: 2, border: 1, borderColor: "divider", borderRadius: 1.5, overflow: "hidden" }}>
      {rows.map(([label, value, opt = {}], i) => (
        <Stack key={i} direction="row" justifyContent="space-between" spacing={2}
          sx={{ px: 1.75, py: 0.75, bgcolor: opt.bold ? "action.hover" : "transparent", borderTop: i ? 1 : 0, borderColor: "divider" }}>
          <Typography variant="body2" fontWeight={opt.bold ? 700 : 400}>{label}</Typography>
          <Typography variant="body2" fontWeight={opt.bold ? 700 : 400} sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", color: opt.minus ? "error.main" : undefined }}>{value}</Typography>
        </Stack>
      ))}
    </Box>
  );
}

/** Jurnal: lines = [[akun, debit, kredit]]. fullWidth = selebar konten (untuk nama akun yang panjang). */
export function Journal({ title, lines, note, fullWidth = false }) {
  return (
    <Box sx={{ mb: 2 }}>
      {title ? <Typography variant="subtitle2" sx={{ mb: 0.75 }}>{title}</Typography> : null}
      <DocTable dense stack={false} maxWidth={fullWidth ? "100%" : TEXT_WIDTH}
        columns={[{ key: "akun", label: "Akun" }, { key: "d", label: "Debit", align: "right", mono: true }, { key: "k", label: "Kredit", align: "right", mono: true }]}
        rows={lines.map(([akun, d, k, bold]) => ({ akun: bold ? <b>{akun}</b> : akun, d: bold ? <b>{d}</b> : d, k: bold ? <b>{k}</b> : k, _sx: bold ? { bgcolor: "action.hover" } : undefined }))} />
      {note ? <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: -1.5, mb: 1 }}>{note}</Typography> : null}
    </Box>
  );
}

/** Teks tombol/menu seperti yang tertulis di layar. */
export function Ui({ children }) {
  return (
    <Box component="span" sx={{ px: 0.6, py: 0.1, borderRadius: 0.75, border: 1, borderColor: "divider", bgcolor: "action.hover", fontWeight: 600, fontSize: "0.92em", whiteSpace: "nowrap" }}>
      {children}
    </Box>
  );
}
