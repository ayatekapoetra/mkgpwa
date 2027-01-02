"use client";

import { useEffect } from "react";
import Link from "next/link";
import { alpha, useTheme } from "@mui/material/styles";
import { Box, Button, Link as MuiLink, Stack, Typography } from "@mui/material";
import { ArrowLeft, ArrowRight, ExportSquare } from "iconsax-react";

import { DOCS_HOME, docHref, docNeighbors, findDoc } from "./registry";

/**
 * Membawa pembaca ke bagian yang disebut di alamat (#error-3): dari beranda, hasil pencarian, atau tautan kiriman.
 * Baris error, tanya jawab, dan kartu kasus (data-jump) disorot sebentar supaya mudah ditemukan.
 */
function useJumpToHash() {
  const theme = useTheme();
  const highlight = alpha(theme.palette.warning.main, 0.28);
  useEffect(() => {
    let frame = 0;
    const jump = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (!el) return;
        el.scrollIntoView({ block: "start", behavior: "auto" });
        if (el.hasAttribute("data-jump")) el.animate([{ backgroundColor: highlight }, {}], { duration: 2000, easing: "ease-in" });
      });
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", jump);
    };
  }, [highlight]);
}

/** Ukuran huruf khusus bacaan panjang: satu tingkat di atas layar kerja mkgapp. */
const articleText = {
  "& .MuiTypography-body1": { fontSize: "0.9375rem", lineHeight: 1.75 },
  "& .MuiTypography-body2": { fontSize: "0.875rem", lineHeight: 1.65 },
  "& .MuiTypography-subtitle1": { fontSize: "0.9375rem" },
  "& .MuiTypography-subtitle2": { fontSize: "0.875rem" },
  "& .MuiTypography-caption": { fontSize: "0.8125rem" },
  "& .MuiTypography-overline": { fontSize: "0.8125rem", textTransform: "none", letterSpacing: 0, fontWeight: 500 },
  "& .MuiTableCell-root": { fontSize: "0.875rem" },
  "& .MuiTableCell-head": { fontSize: "0.8125rem", textTransform: "none" },
  "& code": { fontSize: "0.9em", overflowWrap: "anywhere" },
};

/** Daftar isi di dalam halaman, hanya saat menu samping tersembunyi (tablet dan ponsel). */
function InlineToc({ doc }) {
  return (
    <Box component="details" sx={{ display: { xs: "block", lg: "none" }, mb: 4, border: 1, borderColor: "divider", borderRadius: 1, "@media print": { display: "none" } }}>
      <Typography component="summary" variant="subtitle1" sx={{ px: 2, py: 1.5, cursor: "pointer" }}>Daftar isi</Typography>
      <Box component="ol" sx={{ listStyle: "decimal", m: 0, pl: 5, pr: 2, pb: 1.5, "& li::marker": { color: "text.secondary" } }}>
        {doc.sections.map((s) => (
          <li key={s.id}>
            <MuiLink href={`#${s.id}`} underline="hover" color="text.primary" sx={{ display: "block", py: 0.75, fontSize: "0.9375rem" }}>{s.title}</MuiLink>
          </li>
        ))}
      </Box>
    </Box>
  );
}

function NeighborLink({ doc, direction }) {
  if (!doc) return <Box sx={{ flex: 1, display: { xs: "none", sm: "block" } }} />;
  const next = direction === "next";
  const Icon = next ? ArrowRight : ArrowLeft;
  return (
    <Stack component={Link} href={docHref(doc.slug)} direction={next ? "row-reverse" : "row"} alignItems="center" spacing={1.5} useFlexGap
      sx={{ flex: 1, p: 2, border: 1, borderColor: "divider", borderRadius: 1, color: "text.primary", textDecoration: "none", textAlign: next ? "right" : "left", "&:hover": { borderColor: "primary.main" } }}>
      <Icon size={18} />
      <Box>
        <Typography variant="caption" color="text.secondary" display="block">{next ? "Panduan berikutnya" : "Panduan sebelumnya"}</Typography>
        <Typography variant="subtitle1">{doc.title}</Typography>
      </Box>
    </Stack>
  );
}

/** Kerangka satu halaman dokumentasi. Judul, keterangan, dan tautannya diambil dari registry.js. */
export default function DocPage({ slug, children }) {
  useJumpToHash();
  const doc = findDoc(slug);
  const { prev, next } = docNeighbors(slug);
  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Box component="header" sx={{ mb: 5, pb: 4, borderBottom: 1, borderColor: "divider" }}>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
          <MuiLink component={Link} href={DOCS_HOME} underline="hover" color="inherit">Dokumentasi</MuiLink>{" / "}{doc.menu}
        </Typography>
        <Typography variant="h2" component="h1" sx={{ textWrap: "balance" }}>{doc.title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 760, fontSize: "1.0625rem", lineHeight: 1.65 }}>
          {doc.summary} Ditulis untuk {doc.readers}.
        </Typography>
        <Stack direction="row" spacing={1.25} sx={{ mt: 2.5, "@media print": { display: "none" } }} flexWrap="wrap" useFlexGap>
          {doc.links.map((l, i) => (
            <Button key={l.href} component={Link} href={l.href} target="_blank" variant={i ? "outlined" : "contained"} endIcon={<ExportSquare size={16} />} sx={{ textTransform: "none" }}>{l.label}</Button>
          ))}
        </Stack>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2.5 }}>
          Menu {doc.path || `${doc.menu} › ${doc.title}`}. {doc.scope}. Diperbarui {doc.updated}.
        </Typography>
      </Box>

      <InlineToc doc={doc} />

      <Box component="article" sx={{ minWidth: 0, ...articleText }}>{children}</Box>

      <Stack component="nav" aria-label="Panduan lain" direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 8, "@media print": { display: "none" } }}>
        <NeighborLink doc={prev} direction="prev" />
        <NeighborLink doc={next} direction="next" />
      </Stack>
    </Box>
  );
}
