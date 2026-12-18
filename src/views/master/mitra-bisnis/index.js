"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { Add, Eye } from "iconsax-react";

import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import Paginate from "components/Paginate";
import { APP_DEFAULT_PATH } from "config";
import useFilterStorage from "hooks/useFilterStorage";
import { useMitraBisnisAccess, useMitraBisnisList } from "api/mitra-bisnis";

const defaultParams = { page: 1, perPage: 25, q: "", kategori: "", jenis: "", aktif: "Y" };

const cellSx = { padding: "10px 12px", whiteSpace: "nowrap", borderBottom: "1px solid", borderColor: "divider", verticalAlign: "middle" };

export const PPH_LABELS = { NONE: "Tanpa PPh", PPH23: "PPh 23", PPH4_2: "PPh 4(2)", PPH21: "PPh 21" };

/** Master Mitra Bisnis — pemilik alat & kreditur eksternal (APEXT-001). */
export default function MitraBisnisScreen() {
  const [params, setParams, resetParams] = useFilterStorage("mkg_filter_master_mitra_bisnis", defaultParams);
  const [q, setQ] = useState(params.q || "");
  const { permissions, loading: accessLoading } = useMitraBisnisAccess();
  const { rows, meta, loading, error } = useMitraBisnisList(params, permissions.can_read);

  const set = (patch) => setParams((prev) => ({ ...prev, ...patch, page: 1 }));

  return (
    <>
      <Breadcrumbs custom heading="Mitra Bisnis" links={[{ title: "Home", to: APP_DEFAULT_PATH }, { title: "Master" }, { title: "Mitra Bisnis" }]} />
      <MainCard
        title={<Typography variant="h5">Mitra Bisnis (pemilik alat & kreditur eksternal)</Typography>}
        secondary={
          permissions.can_create ? (
            <Button variant="contained" startIcon={<Add />} component={Link} href="/mitra-bisnis/create">
              Tambah Mitra
            </Button>
          ) : null
        }
      >
        {accessLoading ? (
          <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
        ) : !permissions.can_read ? (
          <Alert severity="warning">Anda tidak memiliki akses ke Mitra Bisnis.</Alert>
        ) : (
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
              <TextField
                size="small"
                label="Cari nama / kode / NPWP / NIK"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && set({ q })}
                onBlur={() => q !== params.q && set({ q })}
                sx={{ minWidth: 280 }}
              />
              <TextField select size="small" label="Kategori" value={params.kategori} onChange={(e) => set({ kategori: e.target.value })} sx={{ minWidth: 180 }}>
                <MenuItem value="">Semua</MenuItem>
                <MenuItem value="PEMILIK_ALAT">Pemilik alat</MenuItem>
                <MenuItem value="KREDITUR_LAIN">Kreditur lain</MenuItem>
              </TextField>
              <TextField select size="small" label="Jenis" value={params.jenis} onChange={(e) => set({ jenis: e.target.value })} sx={{ minWidth: 160 }}>
                <MenuItem value="">Semua</MenuItem>
                <MenuItem value="BADAN">Badan</MenuItem>
                <MenuItem value="PERSEORANGAN">Perseorangan</MenuItem>
              </TextField>
              <TextField select size="small" label="Status" value={params.aktif} onChange={(e) => set({ aktif: e.target.value })} sx={{ minWidth: 140 }}>
                <MenuItem value="Y">Aktif</MenuItem>
                <MenuItem value="N">Nonaktif</MenuItem>
                <MenuItem value="all">Semua</MenuItem>
              </TextField>
              <Button variant="text" onClick={() => { resetParams(defaultParams); setQ(""); }}>Reset</Button>
            </Stack>

            {error ? <Alert severity="error">Gagal memuat mitra: {error?.message || "Unknown error"}</Alert> : null}
            {loading ? (
              <Box py={6} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
            ) : !rows.length ? (
              <Box py={6} textAlign="center"><Typography color="text.secondary">Tidak ada mitra sesuai filter.</Typography></Box>
            ) : (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13, "& th": { ...cellSx, textAlign: "left", fontWeight: 700, bgcolor: "action.hover" } }}>
                  <Box component="thead">
                    <Box component="tr">
                      {["Aksi", "Kode", "Nama", "Jenis", "Kategori", "NPWP / NIK", "PKP", "TOP", "PPh default", "Unit", "Rekening", "Status"].map((h) => (
                        <Box component="th" key={h}>{h}</Box>
                      ))}
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {rows.map((row) => (
                      <Box component="tr" key={row.id}>
                        <Box component="td" sx={cellSx}>
                          <Button size="small" variant="outlined" startIcon={<Eye size={15} />} component={Link} href={`/mitra-bisnis/${row.id}`}>Detail</Button>
                        </Box>
                        <Box component="td" sx={cellSx}><Typography variant="body2" fontWeight={700}>{row.kode || "—"}</Typography></Box>
                        <Box component="td" sx={cellSx}>
                          {row.nama}
                          {row.is_internal === "Y" ? <Chip size="small" color="warning" variant="outlined" label="Internal group" sx={{ ml: 1 }} /> : null}
                        </Box>
                        <Box component="td" sx={cellSx}>{row.jenis === "PERSEORANGAN" ? "Perseorangan" : row.jenis === "BADAN" ? "Badan" : "—"}</Box>
                        <Box component="td" sx={cellSx}>
                          {[row.is_pemilik_alat === "Y" ? "Pemilik alat" : null, row.is_kreditur_lain === "Y" ? "Kreditur lain" : null].filter(Boolean).join(", ") || "—"}
                        </Box>
                        <Box component="td" sx={cellSx}>{row.npwp || row.nik || <Typography variant="caption" color="warning.main">Belum ada</Typography>}</Box>
                        <Box component="td" sx={cellSx}>{row.is_pkp === "Y" ? "Ya" : "Tidak"}</Box>
                        <Box component="td" sx={cellSx}>{row.top_hari} hari</Box>
                        <Box component="td" sx={cellSx}>{PPH_LABELS[row.pph_default] || row.pph_default}</Box>
                        <Box component="td" sx={cellSx}>{row.jumlah_unit}</Box>
                        <Box component="td" sx={cellSx}>{row.jumlah_rekening || <Typography variant="caption" color="warning.main">0</Typography>}</Box>
                        <Box component="td" sx={cellSx}><Chip size="small" color={row.aktif === "Y" ? "success" : "default"} label={row.aktif === "Y" ? "Aktif" : "Nonaktif"} /></Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            )}
            {meta.total > 0 ? (
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary">Total {meta.total} mitra</Typography>
                <Paginate page={meta.page} total={meta.total} perPage={meta.perPage} lastPage={meta.total_pages} onPageChange={(page) => setParams((prev) => ({ ...prev, page }))} />
              </Stack>
            ) : null}
          </Stack>
        )}
      </MainCard>
    </>
  );
}
