'use client';

// SITEMON-001 (3.5/3.6): Fleet Status Board untuk site-monitoring.
// REUSE PENUH fungsi murni dari fleet-monitoring (unitCardStyle.js, slides.js, breakdownInfo.js)
// — TIDAK ada logic baru di sini, hanya render JSX yang disesuaikan untuk ukuran kartu
// site-monitoring (bukan panel penuh layar) + tambahan label lokasi mini per unit (AC-08) yang
// tidak ada di SlideUnitBox fleet-monitoring asli.
//
// SITEMON-001 FIX R28: grouping box diubah 4 level berjenjang Kategori Pekerjaan -> Penyewa ->
// Lokasi -> HE/DT (owner, 23 Des 2026), via groupFleetBoardByCategory() BARU (duplikat/khusus
// Site Monitoring — lihat catatan di file tsb kenapa TIDAK memodifikasi groupFleetBoard.js asli
// yang masih dipakai panel fleet-monitoring). Label teks status (Ready/Standby/Breakdown) DIHAPUS
// dari render grouping (SlideSection) — warna box per unit TETAP mengikuti status individual
// (unitCardStyle.js tidak disentuh).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { useViewMode } from 'contexts/ViewModeContext';

import { getUnitFullCode, getUnitLabel } from '../../fleet-monitoring/groupFleetBoard';
import { RIVET_KEYS, getRivetSx, getUnitCardSx, getUnitCardVisual } from '../../fleet-monitoring/unitCardStyle';
import { buildBreakdownTooltip, getBreakdownInfo } from '../../fleet-monitoring/breakdownInfo';
import { SLIDE_INTERVAL_SECONDS, buildSlides, pitPosition, resolveActiveIndex } from '../../fleet-monitoring/slides';
import { groupFleetBoardByCategory, summarizeCategoryPekerjaan } from '../groupFleetBoardByCategory';

const COLORS = {
  beroperasi: { main: '#27e879', rgb: '39,232,121' },
  standby: { main: '#ffc928', rgb: '255,201,40' },
  breakdown: { main: '#ff4664', rgb: '255,70,100' },
  nostatus: { main: '#7f93a8', rgb: '127,147,168' }
};

// SITEMON-001 FIX R9: grid Fleet Status Board & box ID unit kini pakai ukuran fixed px (bukan vw lagi),
// supaya konsisten lebarnya dengan kartu di sebelahnya, dan box ID unit fixed 125x38px
// (tidak melebar mengisi 1fr lagi). SITE_SLIDE_COLUMNS dihitung dari GRID_WIDTH_PX/BOX_W_PX agar jumlah
// kolom yang dirender persis sama dengan kolom yang dipakai buildSlides() untuk paginasi (hindari slide
// kosong/unit hilang kalau dua angka ini tidak sinkron).
// SITEMON-001 FIX R24: owner — "live alert ditumpuk, memperlebar kartu fleet status board". Live Alert
// kini hanya Solar Keluar+Stock (lebar diukur ~280px, lihat index.js baris ROW 2), sisa lebar row2 jadi
// milik Fleet Status Board: 1904px (lebar row2 total) - 8px (gap) - 280px (Live Alert) = 1616px.
// GRID_WIDTH_PX 1102 -> 1616. SITE_SLIDE_COLUMNS dihitung ulang dari lebar baru (BOX_W_PX/COLUMN_GAP_PX
// TETAP 125px/11px, tidak boleh diubah — lihat instruksi "yang TIDAK BOLEH diubah" di kartu R24):
// n kolom muat jika n*125 + (n-1)*11 <= 1616. n=11 -> 11*125+10*11 = 1375+110 = 1485 (muat, sisa ~131px
// di kanan, grid rata kiri — WAJAR, pola sama seperti FIX R18). n=12 -> 12*125+11*11 = 1500+121 = 1621
// (OVERFLOW 5px dari 1616, box ke-12 akan terpotong) -> TIDAK dipakai. Jadi 11 kolom per baris, dari 8.
//
// SITEMON-001 FIX R25 — REGRESI R24: GRID_WIDTH_PX=1616 HANYA pas untuk virtual width mode TV
// (targetWidth 1920px). Mode Desktop (targetWidth 1440px, JAUH lebih sempit) overflow -> Live Alert
// (Solar/Stock) terdorong keluar & di-crop total. Owner (koreksi 22 Des 2026): "jangan ganggu view TV,
// fokus perbaiki desktop" -> dipakai KONSTANTA TERPISAH HARDCODE per viewMode (bukan formula/rasio
// bersama), BOX_W_PX/COLUMN_GAP_PX TETAP SAMA (125px/11px) utk SEMUA mode:
//   tv      : GRID_WIDTH_PX=1616, SITE_SLIDE_COLUMNS=11 — PERSIS SAMA seperti R24, TIDAK DIUBAH.
//   desktop : GRID_WIDTH_PX=1136 (match index.js Row2 '1136px 280px' utk targetWidth Desktop 1440px,
//             lihat perhitungan lengkap di index.js). SITE_SLIDE_COLUMNS dihitung ulang utk lebar baru:
//             n*125+(n-1)*11 <= 1136. n=8 -> 8*125+7*11 = 1000+77 = 1077 (muat, sisa ~59px). n=9 ->
//             9*125+8*11 = 1125+88 = 1213 (OVERFLOW 77px dari 1136) -> TIDAK dipakai. Jadi 8 kolom Desktop.
//   mobile  : TIDAK DIUBAH di fix ini (di luar fokus owner "perbaiki desktop" — tetap pakai angka TV
//             1616/11 sama seperti sebelum R25, status overflow mobile PRE-EXISTING sejak R10/R24,
//             dilaporkan ke PM sbg temuan terpisah, bukan diperbaiki diam-diam di kartu ini).
const BOX_W_PX = 125; // FIX R10: lebar box ID unit 125px (dari 130px). TETAP di FIX R16/R24/R25, SEMUA mode.
const COLUMN_GAP_PX = 11; // FIX R18: gap antar box FIXED 11px. TETAP di FIX R24/R25, SEMUA mode.
const FSB_LAYOUT_BY_MODE = {
  tv: { gridWidthPx: 1616, columns: 11 },
  desktop: { gridWidthPx: 1136, columns: 8 },
  mobile: { gridWidthPx: 1616, columns: 11 } // TIDAK DIUBAH di R25, lihat catatan di atas.
};
// SITEMON-001 FIX R7 (FIX 4): kotak unit sebelumnya render 3 baris (ID + status/kegiatan + lokasi) yang
// membuat kotak terlalu besar. Sisakan HANYA ID unit secara visual — status & lokasi tetap tersedia via
// tooltip `tip` (lihat SiteUnitBox di bawah). BOX_H_VW dikurangi dari 3.6 jadi 2 (satu baris teks + padding).
// TIDAK diubah di FIX R9 (tinggi box 38px di 1920px sudah sesuai target, dipertahankan).
const BOX_H_VW = 2;
const GAP_VW = 0.4; // dipakai HANYA utk row-gap vertikal & estimasi capacityRows (ROW_VW) — tinggi tidak disentuh.
const ROW_VW = BOX_H_VW + GAP_VW;
const CODE_FONT_VW = 1.08; // FIX R10: diperkecil dari 1.15 agar pas di box 125px (lihat verifikasi visual)

function SiteUnitBox({ item }) {
  const theme = useTheme();
  const darkMode = theme.palette.mode === 'dark';
  const status = String(item.status || '').toLowerCase();
  const visual = getUnitCardVisual(status, darkMode);
  const label = getUnitLabel(item) || '-';
  // location TIDAK dirender lagi secara visual (FIX R7 FIX 4) — tetap dihitung untuk `tip` tooltip.
  const location = String(item.lokasi_pit_nama || '').trim();
  const bd = getBreakdownInfo(item);
  const tip = bd
    ? buildBreakdownTooltip(item, bd, { unitCode: getUnitFullCode(item), location: item.lokasi_pit_nama || '' })
    : [getUnitFullCode(item), item.equipment_model || item.equipment_nama || null, item.kegiatan_name || 'Belum ada kegiatan', location || null]
        .filter(Boolean)
        .join(' · ');

  return (
    <Tooltip title={tip} arrow>
      <Box
        sx={{
          height: `${BOX_H_VW}vw`,
          width: `${BOX_W_PX}px`,
          minWidth: `${BOX_W_PX}px`,
          // SITEMON-001 FIX R14 (tambahan): diperkecil dari 0.3vw → 0.2vw (lebih kecil setengah),
          // memberi ruang teks lebih lega di box 125px fixed (TIDAK diubah) tanpa mengubah
          // GRID_WIDTH_PX/BOX_W_PX/COLUMN_GAP_PX/SITE_SLIDE_COLUMNS (grid 8 kolom sudah pas sejak R10).
          // Diuji dgn kode unit terpanjang dari data real staging (fetch /fleet-status 85 baris):
          // 0.2vw mengurangi overflow utk "MY TF 85 17"/"TR-42 Hino" dibanding 0.3vw; 0.15vw tidak
          // memberi perbaikan tambahan pada sampel yg sama jadi dipertahankan di 0.2vw. Label ekstrem
          // (mis. "Engine FN 62 Routable") tetap ellipsis via Typography noWrap — sudah expected/by design.
          px: '0.2vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '0.45vw',
          ...getUnitCardSx(status, darkMode)
        }}
      >
        {RIVET_KEYS.map((key) => (
          <Box key={key} aria-hidden="true" sx={getRivetSx(status, darkMode, key, { offset: '0.22vw', size: '0.22vw' })} />
        ))}
        <Typography noWrap sx={{ width: '100%', textAlign: 'center', color: visual.codeColor, textShadow: visual.codeShadow, fontSize: `${CODE_FONT_VW}vw`, fontWeight: 900, lineHeight: 1.05 }}>
          {label}
        </Typography>
      </Box>
    </Tooltip>
  );
}

// SITEMON-001 FIX R28: tiap bagian merender header grouping (Penyewa -> Lokasi -> HE/DT) TANPA
// label teks status operasional (beroperasi/standby/breakdown) lagi — warna box per unit di bawahnya
// tetap mengikuti status individual (SiteUnitBox, tidak disentuh). `category`=Penyewa, `status`=Lokasi,
// `kind`=HE/DT (selalu ada, tidak lagi opsional seperti grouping standby di fleet-monitoring asli).
function SlideSection({ section, columns }) {
  const { category, status, kind, units, showCategory, showStatus, showKind } = section;
  return (
    <Box>
      {showCategory && (
        <Typography sx={{ fontSize: '0.85vw', fontWeight: 900, letterSpacing: '0.04em', mb: '0.2vw' }}>{category.label}</Typography>
      )}
      {showStatus && (
        <Typography sx={{ pl: '0.4vw', fontSize: '0.7vw', fontWeight: 800, mb: '0.15vw' }}>{status.label}</Typography>
      )}
      {showKind && (
        <Typography sx={{ pl: '0.8vw', fontSize: '0.62vw', fontWeight: 700, textTransform: 'uppercase', mb: '0.15vw' }}>
          {kind.label} ({kind.total})
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, ${BOX_W_PX}px)`, rowGap: `${GAP_VW}vw`, columnGap: `${COLUMN_GAP_PX}px`, mb: `${GAP_VW}vw` }}>
        {units.map((item, i) => (
          <SiteUnitBox key={item.item_id || item.equipment_id || `${getUnitLabel(item)}-${i}`} item={item} />
        ))}
      </Box>
    </Box>
  );
}

/**
 * @param {object} props
 * @param {Array<object>} props.rows baris matrix fleet mentah (dari useGetSiteMonitoringFleetStatus)
 * @param {object} props.ui theme.palette langsung (bukan nested .tones) - kontrak ui={tones} dari index.js
 */
export default function FleetStatusBoardCard({ rows, ui }) {
  const bodyRef = useRef(null);
  const [capacityRows, setCapacityRows] = useState(4);
  const [active, setActive] = useState(null);
  const lastIndexRef = useRef(0);
  const { viewMode } = useViewMode();
  const { gridWidthPx: GRID_WIDTH_PX, columns: SITE_SLIDE_COLUMNS } = FSB_LAYOUT_BY_MODE[viewMode] || FSB_LAYOUT_BY_MODE.tv;

  const groups = useMemo(() => groupFleetBoardByCategory(rows), [rows]);

  useEffect(() => {
    const measure = () => {
      const el = bodyRef.current;
      if (!el) return;
      const rowPx = (ROW_VW / 100) * window.innerWidth;
      setCapacityRows(Math.max(1, Math.floor(((el.clientHeight + 1) / rowPx) * 100) / 100));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' && bodyRef.current ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(bodyRef.current);
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, []);

  const slides = useMemo(() => buildSlides(groups, { cols: SITE_SLIDE_COLUMNS, capacityRows }), [groups, capacityRows]);
  const index = resolveActiveIndex(slides, active, lastIndexRef.current);
  const slide = slides[index];
  lastIndexRef.current = index;

  useEffect(() => {
    if (slide && (!active || active.pitKey !== slide.pitKey || active.page !== slide.page)) {
      setActive({ pitKey: slide.pitKey, page: slide.page });
    }
  }, [slide, active]);

  const go = useCallback(
    (delta) => {
      if (!slides.length) return;
      const nextIndex = (index + delta + slides.length) % slides.length;
      const next = slides[nextIndex];
      setActive({ pitKey: next.pitKey, page: next.page });
    },
    [slides, index]
  );
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    if (!slides.length) return undefined;
    const timer = window.setInterval(() => goRef.current(1), SLIDE_INTERVAL_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (!slides.length || !slide) {
    return (
      <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <Typography color="text.secondary" sx={{ fontSize: 11 }}>
          Belum ada data unit fleet.
        </Typography>
      </Box>
    );
  }

  const summary = summarizeCategoryPekerjaan(groups.find((g) => g.key === slide.pitKey)) || slide.summary;
  const { pitIndex, pitCount } = pitPosition(slides, index);

  return (
    <Box sx={{ height: '100%', width: '100%', maxWidth: `${GRID_WIDTH_PX}px`, display: 'flex', flexDirection: 'column', minHeight: 0, gap: '0.5vw' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0 }}>
        <Typography noWrap sx={{ fontSize: '1vw', fontWeight: 900, color: ui.success }}>
          🗂️ {slide.pitName}
          {slide.pageCount > 1 ? ` (${slide.page}/${slide.pageCount})` : ''}
        </Typography>
        <Stack direction="row" spacing="0.35vw" flexWrap="wrap">
          {summary.beroperasi > 0 && <SumBadge label="Beroperasi" value={summary.beroperasi} color={COLORS.beroperasi.main} />}
          {summary.standby > 0 && <SumBadge label="Standby" value={summary.standby} color={COLORS.standby.main} />}
          {summary.breakdown > 0 && <SumBadge label="Breakdown" value={summary.breakdown} color={COLORS.breakdown.main} />}
          {summary.nostatus > 0 && <SumBadge label="Tanpa Status" value={summary.nostatus} color={COLORS.nostatus.main} />}
        </Stack>
      </Stack>

      <Box ref={bodyRef} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {slide.sections.map((section, i) => (
          <SlideSection
            key={`${section.category.key}-${section.status.key}-${section.kind ? section.kind.key : ''}-${i}`}
            section={section}
            columns={SITE_SLIDE_COLUMNS}
          />
        ))}
      </Box>

      <Stack direction="row" spacing="0.35vw" justifyContent="center" sx={{ flexShrink: 0 }}>
        {slides.map((s, i) => (
          <Box
            key={s.key}
            sx={{
              width: i === index ? '1.3vw' : '0.55vw',
              height: '0.55vw',
              borderRadius: 999,
              bgcolor: i === index ? ui.success : 'rgba(255,255,255,0.25)',
              transition: '0.2s ease'
            }}
          />
        ))}
      </Stack>
      <Typography sx={{ fontSize: '0.6vw', color: 'text.secondary', textAlign: 'center', flexShrink: 0 }}>
        Kategori {pitIndex} / {pitCount} · auto-rotate {SLIDE_INTERVAL_SECONDS}s
      </Typography>
    </Box>
  );
}

function SumBadge({ label, value, color }) {
  return (
    <Box sx={{ px: '0.45vw', py: '0.1vw', borderRadius: '0.3vw', border: '1px solid', borderColor: color, bgcolor: `${color}14` }}>
      <Typography sx={{ fontSize: '0.6vw', fontWeight: 800, color }}>
        {label} {value}
      </Typography>
    </Box>
  );
}
