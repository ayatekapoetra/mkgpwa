"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Box, Button, Chip, Divider, Grid, Link as MuiLink, Stack, Typography } from "@mui/material";
import { DocumentText, ExportSquare } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import { APP_DEFAULT_PATH } from "config";

import SecRingkasan from "./sec-ringkasan";
import SecAlur from "./sec-alur";
import SecForm from "./sec-form";
import SecEntry from "./sec-entry";
import SecHitung from "./sec-hitung";
import SecKasus from "./sec-kasus";
import SecErrorFaq from "./sec-error-faq";

const TOC = [
  { id: "ringkasan", label: "1. Apa itu Invoice Masukan" },
  { id: "peran", label: "2. Siapa melakukan apa" },
  { id: "alur", label: "3. Alur bisnis" },
  { id: "form", label: "4. Keterangan form" },
  { id: "entry", label: "5. Cara entry data" },
  { id: "hitung", label: "6. Perhitungan dan akun" },
  { id: "kasus", label: "7. Contoh kasus" },
  { id: "error", label: "8. Pesan error" },
  { id: "faq", label: "9. Pertanyaan umum" },
];

/** Menandai bagian yang sedang terlihat di daftar isi. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

const TOC_IDS = TOC.map((t) => t.id);

function Toc() {
  const active = useActiveSection(TOC_IDS);
  return (
    <Box sx={{ position: "sticky", top: 90 }}>
      <Typography variant="overline" color="text.secondary">Daftar isi</Typography>
      <Stack spacing={0.25} sx={{ mt: 0.5, borderLeft: 2, borderColor: "divider" }}>
        {TOC.map((t) => {
          const on = active === t.id;
          return (
            <MuiLink key={t.id} href={`#${t.id}`} underline="none" variant="body2"
              sx={{ pl: 1.5, py: 0.5, ml: "-2px", borderLeft: 2, borderColor: on ? "primary.main" : "transparent", color: on ? "primary.main" : "text.secondary", fontWeight: on ? 600 : 400, "&:hover": { color: "text.primary" } }}>
              {t.label}
            </MuiLink>
          );
        })}
      </Stack>
      <Divider sx={{ my: 2 }} />
      <Button component={Link} href="/invoice-eksternal" size="small" variant="outlined" startIcon={<ExportSquare size={16} />}>Buka Invoice Masukan</Button>
    </Box>
  );
}

export default function DokumentasiInvoiceMasukan() {
  return (
    <>
      <Breadcrumbs custom heading="Dokumentasi: Invoice Masukan"
        links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Dokumentasi" }, { title: "Inv. Masukan" }]} />
      <MainCard>
        <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 1 }}>
          <Box sx={{ color: "primary.main", pt: 0.5 }}><DocumentText size={32} variant="Bulk" /></Box>
          <Box>
            <Typography variant="h3">Invoice Masukan</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5, maxWidth: 860 }}>
              Panduan mencatat tagihan dari pemasok dan mitra: alur persetujuan, arti setiap field, langkah entry, perhitungan pajak,
              dan contoh kasus. Ditulis untuk staf finance, penyetuju, kasir, dan akuntan.
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
              <Chip size="small" label="Menu: Chasier › Invoice Masukan" />
              <Chip size="small" variant="outlined" label="Berlaku untuk PT MKG dan MTK" />
              <Chip size="small" variant="outlined" label="Diperbarui Desember 2026" />
            </Stack>
          </Box>
        </Stack>
        <Divider sx={{ my: 3 }} />
        <Grid container spacing={4}>
          <Grid item xs={12} lg={9.5} sx={{ minWidth: 0 }}>
            <SecRingkasan />
            <SecAlur />
            <SecForm />
            <SecEntry />
            <SecHitung />
            <SecKasus />
            <SecErrorFaq />
          </Grid>
          <Grid item lg={2.5} sx={{ display: { xs: "none", lg: "block" } }}>
            <Toc />
          </Grid>
        </Grid>
      </MainCard>
    </>
  );
}
