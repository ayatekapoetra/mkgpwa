"use client";

import Link from "next/link";
import { Box, Button, Link as MuiLink, Paper, Stack, Typography } from "@mui/material";
import { ArrowRight, ExportSquare } from "iconsax-react";

import { DOC_GROUPS, docHref } from "../registry";

function DocPanel({ doc }) {
  const Icon = doc.icon;
  return (
    <Paper variant="outlined" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "5fr 6fr" }, overflow: "hidden" }}>
      <Stack alignItems="flex-start" sx={{ p: { xs: 2.5, md: 3 } }}>
        <Box sx={{ color: "primary.main", mb: 1.5, lineHeight: 0 }}><Icon size={28} variant="Bulk" /></Box>
        <Typography variant="h4" component="h3">{doc.title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, fontSize: "0.9375rem", lineHeight: 1.65 }}>{doc.summary}</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2.5 }}>
          <Button component={Link} href={docHref(doc.slug)} variant="contained" endIcon={<ArrowRight size={16} />} sx={{ textTransform: "none" }}>Baca panduan</Button>
          <Button component={Link} href={doc.links[0].href} target="_blank" endIcon={<ExportSquare size={16} />} sx={{ textTransform: "none" }}>Buka fitur</Button>
        </Stack>
        <Typography variant="body1" color="text.secondary" sx={{ mt: "auto", pt: 2.5 }}>Diperbarui {doc.updated}</Typography>
      </Stack>
      <Box component="ol" aria-label={`Isi panduan ${doc.title}`}
        sx={{ listStyle: "none", m: 0, px: { xs: 1, md: 1.5 }, py: 1.5, bgcolor: "background.default", borderTop: { xs: 1, md: 0 }, borderLeft: { xs: 0, md: 1 }, borderColor: { xs: "divider", md: "divider" } }}>
        {doc.sections.map((s, i) => (
          <li key={s.id}>
            <MuiLink component={Link} href={docHref(doc.slug, s.id)} underline="none" color="text.primary"
              sx={{ display: "flex", gap: 1.5, px: 1.5, py: 0.875, borderRadius: 1, fontSize: "0.9375rem", "&:hover, &:focus-visible": { bgcolor: "action.hover", color: "primary.main" } }}>
              <Box component="span" sx={{ width: 20, flexShrink: 0, textAlign: "right", color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{i + 1}</Box>
              {s.title}
            </MuiLink>
          </li>
        ))}
      </Box>
    </Paper>
  );
}

/** Kelompok dengan banyak panduan: panduan pertama (alur) tampil penuh, sisanya ringkas sesuai urutan kerja. */
const MANY = 4;

function DocCard({ doc, number }) {
  const Icon = doc.icon;
  return (
    <Paper component={Link} href={docHref(doc.slug)} variant="outlined"
      sx={{ display: "flex", gap: 1.75, p: 2, textDecoration: "none", color: "text.primary", "&:hover, &:focus-visible": { borderColor: "primary.main", outline: "none", "& .doc-card-title": { color: "primary.main" } } }}>
      <Box sx={{ color: "primary.main", lineHeight: 0, pt: 0.25, flexShrink: 0 }}><Icon size={24} variant="Bulk" /></Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography className="doc-card-title" variant="subtitle1" component="h3" sx={{ fontSize: "1rem" }}>
          <Box component="span" sx={{ color: "text.secondary", fontWeight: 400, mr: 0.75, fontVariantNumeric: "tabular-nums" }}>{number}</Box>{doc.title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: "0.875rem", lineHeight: 1.6 }}>{doc.summary}</Typography>
      </Box>
    </Paper>
  );
}

function GroupDocs({ docs }) {
  if (docs.length <= MANY) return <Stack spacing={2.5}>{docs.map((doc) => <DocPanel key={doc.slug} doc={doc} />)}</Stack>;
  const [first, ...rest] = docs;
  return (
    <Stack spacing={2}>
      <DocPanel doc={first} />
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
        {rest.map((doc, i) => <DocCard key={doc.slug} doc={doc} number={i + 1} />)}
      </Box>
    </Stack>
  );
}

/** Beranda dokumentasi: semua panduan beserta daftar isinya, dikelompokkan per menu aplikasi. */
export default function DokumentasiBeranda() {
  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Typography variant="h2" component="h1">Dokumentasi MKGAPP</Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 720, fontSize: "1.0625rem", lineHeight: 1.65, textWrap: "pretty" }}>
        Panduan pemakaian fitur: alur kerja, arti isian di layar, langkah entry, jurnal, dan contoh kasus.
        Mendapat pesan error? Salin pesannya ke kotak pencarian di atas.
      </Typography>
      {DOC_GROUPS.map((group) => (
        <Box key={group.menu} component="section" sx={{ mt: 5 }}>
          <Typography variant="h5" component="h2" color="text.secondary" sx={{ mb: 1.5 }}>Menu {group.menu}</Typography>
          <GroupDocs docs={group.docs} />
        </Box>
      ))}
    </Box>
  );
}
