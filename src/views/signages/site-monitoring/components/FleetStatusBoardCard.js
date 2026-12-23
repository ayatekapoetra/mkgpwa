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
// supaya konsisten lebarnya dengan kartu di sebelahnya, dan box ID unit fixed (tidak melebar mengisi
// 1fr lagi). SITE_SLIDE_COLUMNS dihitung dari GRID_WIDTH_PX/BOX_W_PX agar jumlah kolom yang dirender
// persis sama dengan kolom yang dipakai buildSlides() untuk paginasi (hindari slide kosong/unit hilang
// kalau dua angka ini tidak sinkron).
// (riwayat R10-R25 lengkap soal GRID_WIDTH_PX per mode: lihat index.js Row2 & git log — TIDAK diulang di
// sini supaya komentar tidak menumpuk; GRID_WIDTH_PX per mode TETAP TIDAK BERUBAH sejak R25.)
//
// SITEMON-001 FIX R29: owner — "perkecil lebar BOX ID unit supaya muat lebih banyak per baris" + susulan
// "maksimalkan juga ROW (tinggi) box di dalam kartu" (23 Des 2026). GRID_WIDTH_PX TV=1616/Desktop=1136
// TETAP TIDAK DIUBAH (itu lebar AREA kartu, bukan target perubahan). Yang diubah: BOX_W_PX/COLUMN_GAP_PX/
// columns (lebar+kepadatan horizontal) DAN BOX_H_VW/GAP_VW (tinggi+kepadatan vertikal, lihat capacityRows
// di bawah — dihitung otomatis dari clientHeight terukur / ROW_VW, jadi mengecilkan ROW_VW otomatis
// menambah jumlah baris yang muat TANPA menyentuh slides.js/HEADER_COST sama sekali).
//
// LEBAR — BOX_W_PX 125->100 (skala 0.8x), COLUMN_GAP_PX 11->8 (masih nyaman dilihat, tidak menempel).
// n kolom muat jika n*100 + (n-1)*8 <= gridWidthPx:
//   tv      (1616px): n=15 -> 15*100+14*8 = 1500+112 = 1612 (muat, sisa 4px). n=16 -> 1600+120=1720
//                      (OVERFLOW 104px) -> TIDAK dipakai. Jadi 15 kolom (dari 11, +36%).
//   desktop (1136px): n=10 -> 10*100+9*8 = 1000+72 = 1072 (muat, sisa 64px, pola sama seperti R25 yang
//                      sebelumnya juga menyisakan ~59-131px). n=11 -> 1100+80=1180 (OVERFLOW 44px) ->
//                      TIDAK dipakai. Jadi 10 kolom (dari 8, +25%).
//   mobile  : TIDAK DIUBAH (di luar scope R29, sama seperti catatan R25 — tetap pakai angka tv apa adanya;
//             BOX_W_PX baru otomatis ikut mengecil juga di mode ini tapi grid width tidak disentuh).
//
// TINGGI — BOX_H_VW 2->1.6 dan GAP_VW 0.4->0.32 (skala 0.8x, SAMA dgn skala lebar, supaya proporsi box
// tetap konsisten visual). ROW_VW (dipakai measure() utk hitung capacityRows dari tinggi kontainer asli
// yang TIDAK diubah) otomatis mengecil 2.4->1.92vw, sehingga capacityRows (baris yang muat) naik ~25%
// tanpa perlu menyentuh slides.js/HEADER_COST — logic paginatePit() di sana TETAP dipakai apa adanya,
// hanya menerima angka capacityRows yang lebih besar dari measure(). Kombinasi lebar+tinggi: jumlah box
// terlihat sekaligus per slide naik ~36-70% (TV) / ~25-56% (Desktop) dibanding sebelum R29 (lihat laporan
// verifikasi kartu).
//
// FONT & PADDING box diskalakan proporsional juga (CODE_FONT_VW 1.08->0.8, padding 0.2vw->0.16vw) supaya
// rasio teks:box tetap cukup lega walau box lebih kecil — diuji dgn kode unit TERPANJANG real dari data
// staging /fleet-status saat ini: "MY TF 85 17"/"MY TF 85 03" (11 char), "TR-42 Hino"/"WS Pattene" (10
// char) TIDAK overflow/terpotong di box 100px baru (diverifikasi via scrollWidth<=clientWidth di browser,
// BUKAN cuma estimasi — skala 0.86x awal MASIH overflow ~6% utk "WS Pattene"/"MY TF 85 03", makanya turun
// ke 0.8vw). Outlier "Engine FN 62 Routable" (21 char) tetap ellipsis via Typography noWrap, SAMA seperti
// sebelumnya (by design, sudah dicatat di FIX R14).
const BOX_W_PX = 100; // FIX R29: 125->100 (dari instruksi owner "perkecil lebar box ID unit").
const COLUMN_GAP_PX = 8; // FIX R29: 11->8, masih ada jarak visual yang nyaman antar box.
// SITEMON-001 FIX R30: angka `mobile` DIHITUNG BARU mengikuti pola formula R25/R29 (TV & Desktop
// TETAP TIDAK DIUBAH SATU ANGKA PUN) — sebelumnya mobile memakai angka warisan TV (1616px/11 kolom)
// yang pasti overflow parah di virtual width 390px asli (pre-existing issue R25/R29, BARU
// diperbaiki sekarang krn Page 8 mobile (lihat MobileSiteMonitoringView.js) kini 1 halaman PENUH
// khusus utk kartu ini). BOX_W_PX=100/COLUMN_GAP_PX=8 TIDAK diubah (konstanta module-level dipakai
// bersama TV/Desktop/Mobile) — jadi lebar box ID unit di mobile SAMA PERSIS seperti TV/Desktop.
// Area tersedia @390px: page container p:1.5 (24px) + card wrapper p:1 (16px) -> ~350px, dibulatkan
// turun ke 340px utk margin aman. n kolom muat jika n*100+(n-1)*8<=340: n=3 -> 300+16=316 (muat,
// sisa 24px). n=4 -> 400+24=424 (OVERFLOW 84px) -> TIDAK dipakai. Jadi 3 kolom — SANGAT drastis vs
// TV (15 kolom) & Desktop (10 kolom), TAPI tidak ada cara lain tanpa mengubah BOX_W_PX (yang akan
// ikut mengubah TV/Desktop, DILARANG) — LAPORKAN ke owner sebagai keterbatasan (lihat laporan R30).
const FSB_LAYOUT_BY_MODE = {
  tv: { gridWidthPx: 1616, columns: 15 },
  desktop: { gridWidthPx: 1136, columns: 10 },
  mobile: { gridWidthPx: 340, columns: 3 } // FIX R30: dihitung baru dari lebar asli 390px (lihat komentar di atas).
};
// SITEMON-001 FIX R7 (FIX 4): kotak unit sebelumnya render 3 baris (ID + status/kegiatan + lokasi) yang
// membuat kotak terlalu besar. Sisakan HANYA ID unit secara visual — status & lokasi tetap tersedia via
// tooltip `tip` (lihat SiteUnitBox di bawah).
// FIX R29: BOX_H_VW 2->1.6, GAP_VW 0.4->0.32 (skala 0.8x sama dgn lebar) — owner: "maksimalkan juga ROW
// yang ada di dalam kartu". capacityRows dihitung dinamis di measure() dari clientHeight asli (TIDAK
// diubah) / ROW_VW, jadi mengecilkan ROW_VW otomatis menambah baris yang muat, tanpa menyentuh slides.js.
const BOX_H_VW = 1.6;
const GAP_VW = 0.32; // dipakai HANYA utk row-gap vertikal & estimasi capacityRows (ROW_VW) — tinggi kartu tidak disentuh.
const ROW_VW = BOX_H_VW + GAP_VW;
// FIX R29 (koreksi setelah uji real): skala 0.8x (1.08->0.86) MASIH overflow utk kode terpanjang real
// "WS Pattene"/"MY TF 85 03" (scrollWidth 97-98px > clientWidth 92px box 100px, ~6% kelebihan — MUI
// Typography noWrap akan ellipsis sebagian huruf). Diturunkan lagi ke 0.8vw (measured fit, tidak overflow
// lagi utk SEMUA kode terpanjang real yang ditemukan: "MY TF 85 17/03", "TR-42 Hino", "WS Pattene").
const CODE_FONT_VW = 0.8; // FIX R29: 1.08->0.8, diuji pas di box 100px dgn kode unit terpanjang real (tanpa overflow).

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
          // memberi ruang teks lebih lega di box fixed tanpa mengubah GRID_WIDTH_PX/SITE_SLIDE_COLUMNS.
          // Diuji dgn kode unit terpanjang dari data real staging (fetch /fleet-status 85 baris):
          // 0.2vw mengurangi overflow utk "MY TF 85 17"/"TR-42 Hino" dibanding 0.3vw; 0.15vw tidak
          // memberi perbaikan tambahan pada sampel yg sama jadi dipertahankan di 0.2vw. Label ekstrem
          // (mis. "Engine FN 62 Routable") tetap ellipsis via Typography noWrap — sudah expected/by design.
          // FIX R29: 0.2vw -> 0.16vw (skala 0.8x mengikuti BOX_W_PX 125->100) supaya rasio padding:box
          // tetap sama persis seperti sebelumnya. Diuji ulang dgn sample real terbaru (23 Des 2026):
          // "MY TF 85 17"/"TR-42 Hino" masih tidak terpotong di box 100px baru.
          px: '0.16vw',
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
