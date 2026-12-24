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
  // FIX R34: `columns` mobile di sini HANYA fallback (dipakai sebelum groups/label terukur di
  // render pertama) — nilai final dihitung dinamis di komponen (lihat MOBILE_* & computeMobileFsbSizing
  // di bawah) dari ID unit TERPANJANG yang benar2 ada di data hari itu, BUKAN hardcode 3 seperti R30.
  // gridWidthPx (340, luas area kartu yang tersedia di layar mobile 390px) TETAP TIDAK DIUBAH.
  mobile: { gridWidthPx: 340, columns: 3 }
};

// SITEMON-001 FIX R34 (owner, 23 Des 2026): "perbesar box ID unit Fleet Status Board MOBILE, lebar
// ambil dari tulisan ID unit terpanjang" — TV & Desktop (BOX_W_PX/BOX_H_VW/GAP_VW/CODE_FONT_VW di
// atas) SAMA SEKALI TIDAK DISENTUH (final sejak R29). Mobile sebelumnya (R30) ikut memakai
// BOX_W_PX/BOX_H_VW/CODE_FONT_VW yang sama (satuan vw) — vw pada mode mobile dihitung dari
// window.innerWidth ASLI lalu di-scale lagi oleh ViewModeScaleStage (lihat ViewModeContext.js:
// transform scale(basisWidth/390) pada container virtual 390px), sehingga ukuran visual akhir
// teks/box menjadi (CODE_FONT_VW * innerWidth^2 / 39000)px — pada iPhone ~390-430px lebar, ini
// hanya ~3-4px, jauh lebih kecil dari yang terlihat wajar — akar masalah "box kecil, teks nyaris
// tidak terbaca" yang dilaporkan owner. FIX: mode mobile SAJA kini pakai satuan PX LITERAL (bukan
// vw) untuk box ID unit — konsisten dengan cara BOX_W_PX literal px sudah dipakai sebelumnya, dan
// tidak lagi bergantung ke window.innerWidth asli (hasil visual akhir jadi stabil ~1:1 px virtual
// 390 terlepas dari lebar device fisik, sesuai cara kerja ViewModeScaleStage).
const MOBILE_FONT_PX = 12; // acuan owner: font minimal ~11-12px pada skala mobile ini.
const MOBILE_BOX_HEIGHT_PX = 36; // >= 2x perkiraan tinggi box lama (quadratic-vw bug di atas: ~6px di layar 390px) -> dipilih jauh lebih besar supaya benar2 terbaca, bukan cuma pas 2x.
const MOBILE_COLUMN_GAP_PX = 10;
const MOBILE_ROW_GAP_PX = 10;
const MOBILE_PADDING_X_PX = 7; // padding kiri-kanan box, ditambahkan ke lebar box di atas lebar teks terukur.
const MOBILE_BOX_MIN_WIDTH_PX = 72; // lantai lebar box supaya ID pendek (mis. "M 1") tidak jadi kotak kecil sekali dibanding box lain di baris yang sama.
// SITEMON-001 FIX R35 (owner, 24 Des 2026): "lebar box ID unit perlu diperkecil agar bisa
// menampilkan 3 box secara horizontal" (R34 hasilnya cuma 2 kolom, box 145px, lihat screenshot
// owner "PIT C1 ITAMATRA"). Label grouping (kategori/penyewa/lokasi/HE-DT) & legenda status
// (Beroperasi/Standby/Breakdown) DISAMAKAN fontnya dengan font ID unit (MOBILE_FONT_PX).
const MOBILE_LABEL_INDENT_STATUS_PX = 10; // pengganti pl:'0.4vw' lama (vw di mode mobile hampir 0px karena ViewModeScaleStage, lihat komentar R34 di atas soal bug vw-kuadratik yang sama).
const MOBILE_LABEL_INDENT_KIND_PX = 18; // pengganti pl:'0.8vw' lama, alasan sama.
const MOBILE_LABEL_MB_PX = 4; // pengganti mb vw kecil (0.15-0.2vw) lama supaya jarak antar label tetap terlihat di skala mobile.
const MOBILE_LEGEND_PAD_X_PX = 6; // pengganti px:'0.45vw' badge legenda (SumBadge) supaya tidak mepet sekarang fontnya 12px.
const MOBILE_LEGEND_PAD_Y_PX = 3; // pengganti py:'0.1vw' badge legenda.
const MOBILE_LEGEND_GAP_PX = 6; // pengganti Stack spacing '0.35vw' badge legenda & dot indikator slide.
// SITEMON-001 FIX R38 (owner, 24 Des 2026): "masih terpotong bagian bawahnya" — R36 mengukur
// tinggi header via DOM (useEffect + offsetHeight) dengan fallback ke HEADER_COST default (TV/Desktop,
// terlalu kecil utk font mobile) SELAMA render PERTAMA sebelum effect sempat jalan. Root cause PASTI
// (dibuktikan via DOM measurement di browser staging, bukan dugaan): slide/pagination dihitung di
// render pertama memakai headerCost yang TERLALU KECIL (underestimate) -> paginatePit() mengira
// section masih muat padahal sebenarnya tidak -> baris terakhir overflow & terpotong oleh
// `overflow:hidden` di bodyRef SEBELUM effect pengukuran sempat commit (race condition antara
// render pertama vs useEffect, persis dugaan Kemungkinan 1 di kartu task). Efek sampingnya jumlah
// slide (pageCount) & activeIndex ikut berubah antara render pertama (headerCost salah) dan render
// kedua (headerCost benar) -> badge halaman sempat tampil angka yang tidak konsisten (dugaan
// Kemungkinan 2 di kartu task, sama2 akibat race yang sama, bukan bug terpisah).
// FIX: HILANGKAN pengukuran DOM runtime sepenuhnya utk header mobile — dihitung di compile-time dari
// MOBILE_FONT_PX/MOBILE_LABEL_MB_PX yang sudah diketahui (tidak pernah berubah antar render, jadi
// TIDAK ADA render pertama yang beda dari render berikutnya, race condition hilang total).
// Nilai line-height diverifikasi via getComputedStyle pada elemen header asli yang sudah dirender
// (BUKAN tebakan): fontSize 12px -> lineHeight terukur 18.84px (rasio tema 1.57), offsetHeight
// utuh (lineHeight+marginBottom 4px) = 22.84px, dibulatkan browser ke 23px — SAMA utk ketiga baris
// header (kategori/status/kind, font-weight beda tidak mempengaruhi line-height). +2px
// MOBILE_HEADER_SAFETY_PX ditambahkan sebagai margin aman lintas device/font-rendering (SELALU
// overestimate, tidak pernah underestimate -> tidak akan pernah menyebabkan overflow/terpotong).
const MOBILE_HEADER_LINE_HEIGHT_RATIO = 1.57; // diukur: getComputedStyle(header).lineHeight (18.84px) / fontSize (12px).
const MOBILE_HEADER_SAFETY_PX = 2; // margin aman tambahan (selalu overestimate, cegah underestimate lintas device).
const MOBILE_HEADER_LABEL_HEIGHT_PX = Math.ceil(MOBILE_FONT_PX * MOBILE_HEADER_LINE_HEIGHT_RATIO) + MOBILE_LABEL_MB_PX + MOBILE_HEADER_SAFETY_PX; // 19+4+2=25
const MOBILE_HEADER_ROW_PX = MOBILE_BOX_HEIGHT_PX + MOBILE_ROW_GAP_PX; // 46 — sama dgn rowPx dipakai measure() capacityRows.
// Biaya header per baris header grouping, satuan "baris kotak" (sama kontrak dgn HEADER_COST default
// slides.js) — SELALU sama persis di setiap render (tidak ada state/measurement runtime), jadi
// paginatePit() menghasilkan slide yang IDENTIK sejak render pertama, tidak ada lagi versi "sebelum"
// vs "sesudah" measurement. TV/Desktop TIDAK memakai konstanta ini sama sekali (tetap HEADER_COST
// default slides.js, lihat effectiveHeaderCost di bawah — TIDAK DIUBAH).
// SITEMON-001 FIX R39 (owner, 24 Des 2026): "masih terpotong bagian bawahnya 1 baris" — screenshot
// owner (DIAMBIL SETELAH R38 live) menunjukkan section "PIT E ITAMATRA -> DT (27)" baris terakhir
// (DT 869/871/872) MASIH terpotong walau R38 sudah pakai konstanta compile-time utk category/status/
// kind. Root cause PASTI, dibuktikan via trace numerik `paginatePit()` (node, replikasi skenario
// owner PERSIS: PIT 2C1 HE(7) -> PIT C1 ITAMATRA HE(5) -> PIT E ITAMATRA HE(7)+DT(27) dalam 1 pit,
// lihat laporan task) — DUA kontributor, keduanya nyata & akumulatif:
//  1) UTAMA (±25px/section, ~0.54 baris): formula `hc` di slides.js (paginatePit) memakai XOR —
//     "kalau `g.kind` ada, SELALU bayar kind, TIDAK PERNAH bayar status" (valid utk kontrak lama
//     fleet-monitoring/SlideBoard.js, `kind` di sana OPSIONAL). Site Monitoring (groupFleetBoardByCategory.js
//     R28) `kind` SELALU ada ("kind=HE/DT, tidak lagi opsional") -> showKind SELALU true tiap kali
//     showStatus true (OR) -> baris LABEL STATUS *dan* LABEL KIND SAMA-SAMA dirender di SlideSection
//     TAPI XOR lama HANYA charge `kind`, baris `status` TIDAK PERNAH dibudget.
//  2) TAMBAHAN (±10px/section, ~0.22 baris): tiap SlideSection merender grid unit dengan
//     `mb: sizing.rowGap` (margin-bottom TRAILING, = MOBILE_ROW_GAP_PX) yang juga tidak pernah
//     dihitung sebagai biaya.
// Skenario nyata owner (4 section dalam 1 slide) -> total unaccounted lama = 4*(25+10)px = 140px,
// > 3 baris penuh (rowPx 46px) — jauh cukup utk membuat baris terakhir DT(27) overflow. Skenario
// test R38 sebelumnya (diduga 1-2 section sederhana) errornya jauh lebih kecil, makanya LOLOS 8x
// reload test R38 tapi GAGAL di skenario nyata owner.
// FIX: (a) `headerCost.additive=true` (baru, opsional) -> paginatePit() charge status DAN kind
// INDEPENDEN (bukan XOR) saat `additive` true; HEADER_COST default slides.js (TV/Desktop) TIDAK
// punya field ini -> `headerCost.additive` falsy -> cabang XOR lama TETAP dipakai apa adanya, NOL
// perubahan TV/Desktop. (b) `headerCost.section` (baru, opsional) -> SELALU ditambahkan ke `hc`
// tiap section (margin trailing) -> default HEADER_COST tidak punya field ini juga (`|| 0`), NOL
// perubahan TV/Desktop. Diverifikasi via trace: capacityRows & skenario yang SEBELUMNYA (headerCost
// lama) salah menyimpulkan "muat 1 halaman" (undercount) kini BENAR memindahkan sisa unit DT ke
// halaman berikutnya (lihat laporan task bagian verifikasi).
const MOBILE_HEADER_COST = {
  category: MOBILE_HEADER_LABEL_HEIGHT_PX / MOBILE_HEADER_ROW_PX,
  status: MOBILE_HEADER_LABEL_HEIGHT_PX / MOBILE_HEADER_ROW_PX,
  kind: MOBILE_HEADER_LABEL_HEIGHT_PX / MOBILE_HEADER_ROW_PX,
  section: MOBILE_ROW_GAP_PX / MOBILE_HEADER_ROW_PX,
  additive: true
};
// SITEMON-001 FIX R37 (owner, 24 Des 2026): "Tulisan kategori pekerjaan juga harus dibesarkan" —
// judul kategori pekerjaan PALING ATAS slide (mis. "MINING (2/3)", "RENTAL", "Tanpa Kategori (2/4)",
// render slide.pitName di bawah) SEBELUMNYA memakai fontSize literal '1vw' SAJA (tanpa cabang mobile),
// kena bug vw-kuadratik yang sama seperti box ID unit/label grouping (lihat catatan R34/R35 di atas:
// vw pada ViewModeScaleStage mode mobile menyusut ~1/10 dari yang terlihat wajar, jadi '1vw' di virtual
// width 390px hasilnya hanya ~3-4px — jauh LEBIH KECIL dari label grouping 12px yang sudah dibereskan
// R35, padahal ini judul tertinggi di hierarki). FIX: mode mobile SAJA kini pakai px literal
// MOBILE_TITLE_FONT_PX, sengaja SEDIKIT lebih besar dari MOBILE_FONT_PX (12px) karena ini judul
// tertinggi hierarki (kategori pekerjaan), bukan label grouping biasa — TV/Desktop TETAP '1vw' literal
// lama, TIDAK disentuh.
const MOBILE_TITLE_FONT_PX = 14;

// SITEMON-001 FIX R45 (owner, 24 Des 2026): "box ID unit terpotong di Fleet Status Board mode
// Desktop" (baris lokasi "[Laroenai] Workshop" -> box "DT 8112" terpotong di batas bawah kartu,
// getBoundingClientRect().bottom=975.77px @1920x1080). Root cause PASTI (diverifikasi via DOM
// measurement getComputedStyle di browser staging, viewMode desktop, BUKAN dugaan): TV & Desktop
// berdua mengirim `effectiveHeaderCost = null` -> paginatePit() (slides.js) jatuh ke HEADER_COST
// default module (category:0.5, status:0.38, kind:0.38, TANPA `additive`/`section`) yang memakai
// formula XOR lama -> PERSIS bug yang sama dengan root cause R39 (Bagian 1) yang SUDAH diperbaiki
// utk Mobile: Site Monitoring (groupFleetBoardByCategory.js) `kind` SELALU ada (bukan opsional
// seperti kontrak lama fleet-monitoring/SlideBoard.js), jadi showKind SELALU true tiap kali
// showStatus true -> XOR HANYA charge biaya "kind", baris LABEL STATUS (nama lokasi, mis.
// "[Laroenai] Workshop") yang SAMA-SAMA dirender TIDAK PERNAH dibudget -> undercount -> baris unit
// terakhir overflow & terpotong oleh `overflow:hidden` (bodyRef). Ditambah margin trailing section
// (mb: sizing.rowGap di SlideSection grid) yang juga tidak pernah dihitung (`headerCost.section`).
// TV TIDAK pernah menampakkan gejala ini secara visible (owner konfirmasi TV aman) karena capacity
// vertikalnya (clientHeight panel TV lebih longgar relatif terhadap rowPx) kebetulan masih
// menyisakan slack yang cukup menyerap undercount ini -- TAPI secara FORMULA bug yang sama
// sebenarnya ada juga di TV. Sesuai instruksi owner (HANYA perbaiki Desktop, TV & Mobile JANGAN
// disentuh), fix DIBATASI KETAT ke viewMode 'desktop' SAJA via objek `DESKTOP_HEADER_COST` baru
// (TV tetap mengirim `null` -> HEADER_COST default slides.js, NOL perubahan).
// Nilai di bawah memakai formula identik dgn label grouping (TV/Desktop, literal vw, TIDAK
// disentuh) di SlideSection: category fontSize 0.85vw/mb 0.2vw, status 0.7vw/mb 0.15vw,
// kind 0.62vw/mb 0.15vw. Rasio lineHeight/fontSize (1.57) diverifikasi via getComputedStyle pada
// header category & status ASLI yang dirender live di staging (viewMode desktop, 1920x1080):
// category fontSize 16.32px -> lineHeight terukur 25.6224px (16.32*1.57=25.6224, match persis);
// status fontSize 13.44px -> lineHeight 21.1008px (13.44*1.57=21.1008, match persis) — rasio SAMA
// dgn yang dipakai komentar R38 utk mobile (font-weight tidak mempengaruhi line-height tema ini).
// Karena SEMUA nilai dalam satuan vw (fontSize, margin, ROW_VW pembagi), rasio biaya-per-baris
// yang dihasilkan TIDAK bergantung window.innerWidth sama sekali (konstanta murni), jadi aman
// dihardcode compile-time (gaya sama dgn MOBILE_HEADER_COST R38, tidak perlu measurement DOM
// runtime/race condition). +DESKTOP_HEADER_SAFETY_VW kecil ditambahkan ke tiap komponen sbg
// margin aman lintas device/font-rendering (SELALU overestimate, tidak pernah underestimate).
const DESKTOP_HEADER_LINE_HEIGHT_RATIO = 1.57; // diukur: getComputedStyle(header desktop asli).lineHeight / fontSize.
const DESKTOP_HEADER_SAFETY_VW = 0.05; // margin aman tambahan per komponen header (vw), cegah underestimate lintas device.

// Kumpulkan SEMUA label ID unit yang benar2 dirender hari ini (lintas kategori/penyewa/lokasi/HE-DT)
// — dipakai HANYA di mode mobile untuk menghitung lebar box dari ID TERPANJANG di data real (owner:
// "ukuran lebar ambil dari tulisan ID unit terpanjang"), bukan hardcode.
function collectUnitLabels(groups) {
  const labels = [];
  (groups || []).forEach((pit) =>
    (pit.categories || []).forEach((tenant) =>
      (tenant.statuses || []).forEach((location) =>
        (location.kinds || []).forEach((kind) =>
          (kind.units || []).forEach((item) => {
            const label = getUnitLabel(item);
            if (label) labels.push(String(label));
          })
        )
      )
    )
  );
  return labels;
}

// Ukur lebar teks label (px) dgn Canvas 2D measureText — presisi device-independent (tidak
// terpengaruh window.innerWidth seperti pendekatan vw lama). Fallback estimasi char-width kalau
// Canvas tidak tersedia (SSR / environment tanpa DOM, mis. unit test). Font family generik
// (Arial/Helvetica) dipakai sebagai proxy metric karena lebar sebenarnya tidak kritis — ada
// MOBILE_PADDING_X_PX sebagai margin aman tambahan di pemanggil.
let _fsbMeasureCanvas = null;
function measureLabelWidthPx(text, fontPx, fontWeight = 900) {
  const str = String(text || '');
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return str.length * fontPx * 0.62; // estimasi kasar: rata-rata karakter huruf besar/angka tebal ~0.62em.
  }
  if (!_fsbMeasureCanvas) _fsbMeasureCanvas = document.createElement('canvas');
  const ctx = _fsbMeasureCanvas.getContext('2d');
  if (!ctx) return str.length * fontPx * 0.62;
  ctx.font = `${fontWeight} ${fontPx}px Arial, Helvetica, sans-serif`;
  return ctx.measureText(str).width;
}

// Hitung sizing box ID unit mode mobile: lebar = teks ID TERPANJANG (real data) + padding, dibulatkan
// ke atas, dengan lantai MOBILE_BOX_MIN_WIDTH_PX. columns dihitung ulang supaya SELALU muat persis di
// gridWidthPx mobile (340px, TIDAK diubah) — bisa lebih sedikit dari 3 kolom lama kalau ID terpanjang
// lebih lebar dari sebelumnya (prioritas keterbacaan, sesuai instruksi owner).
function computeMobileFsbSizing(groups, gridWidthPx) {
  const labels = collectUnitLabels(groups);
  const maxTextWidthPx = labels.reduce((max, label) => Math.max(max, measureLabelWidthPx(label, MOBILE_FONT_PX)), 0);
  const naturalWidthPx = Math.max(MOBILE_BOX_MIN_WIDTH_PX, Math.ceil(maxTextWidthPx) + MOBILE_PADDING_X_PX * 2);
  // FIX R35 (3 kolom, DIGANTI R39): lebar box dibatasi `maxWidthForColumnsPx` — nilai maksimum yang
  // MASIH menghasilkan (setidaknya) 3 kolom di gridWidthPx (340px, TIDAK diubah) via formula
  // `columns` di bawah (bukan hardcode angka 3 ke `columns` — `columns` tetap hasil pembagian,
  // hanya input `boxWidthPx`-nya yang dibatasi). Data real hari ini: SEMUA ID unit muat utuh pada
  // lebar ini KECUALI satu outlier ("Engine FN 62 Routable", unit DT breakdown, 21 karakter, ~131px
  // @ font ini) yang SUDAH di-ellipsis via Typography noWrap di SiteUnitBox sejak R14 — persis
  // kebijakan yang sama dipakai TV/Desktop untuk unit yang sama (BOX_W_PX 100px di sana juga tidak
  // cukup utk outlier ini, lihat komentar CODE_FONT_VW di atas), jadi BUKAN regresi baru, hanya
  // menyamakan perlakuan.
  // SITEMON-001 FIX R39 (Bagian 2, owner 24 Des 2026): "buat 4 box ID unit 1 baris karena terlihat
  // masih lowong sisi kanan" — target kolom NAIK dari 3 ke 4: formula sama persis (cap lebar box =
  // nilai maksimum yang MASIH menghasilkan n kolom di gridWidthPx 340px TETAP TIDAK diubah), HANYA
  // n (jumlah gap yang dikurangi & pembagi) naik dari 3 ke 4: utk n kolom perlu n*boxWidth +
  // (n-1)*gap <= gridWidthPx -> boxWidth <= (gridWidthPx - (n-1)*gap) / n. n=4, gap=10, gridWidth=340
  // -> boxWidth <= (340 - 3*10)/4 = 77.5 -> floor 77px (vs cap 106px sebelumnya utk n=3). ID unit
  // kebanyakan pendek ("DT 863","M 51" dkk, 6-7px/char fallback ~45-55px + padding 14px = natural
  // ~60-70px) tetap kena lantai MOBILE_BOX_MIN_WIDTH_PX=72px (<77px cap baru) -> TIDAK terjadi
  // penyusutan tambahan utk mayoritas box, hanya outlier ID panjang yang sebelumnya bisa sampai
  // 106px kini dipaksa turun ke maks 77px supaya 4 kolom selalu muat (garansi matematis, BUKAN
  // perkiraan: Math.max(MOBILE_BOX_MIN_WIDTH_PX, maxWidthForColumnsPx)=77>=72 jadi lantai tidak
  // pernah melampaui cap baru, `columns` hasil pembagian SELALU >=4 utk boxWidthPx<=77.5).
  const MOBILE_COLUMNS_TARGET = 4; // FIX R39: 3 -> 4 (instruksi owner, ruang kosong sisi kanan).
  const maxWidthForColumnsPx = Math.floor((gridWidthPx - MOBILE_COLUMN_GAP_PX * (MOBILE_COLUMNS_TARGET - 1)) / MOBILE_COLUMNS_TARGET);
  const boxWidthPx = Math.min(naturalWidthPx, Math.max(MOBILE_BOX_MIN_WIDTH_PX, maxWidthForColumnsPx));
  const columns = Math.max(1, Math.floor((gridWidthPx + MOBILE_COLUMN_GAP_PX) / (boxWidthPx + MOBILE_COLUMN_GAP_PX)));
  return { boxWidthPx, columns };
}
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

// SITEMON-001 FIX R45: `DESKTOP_HEADER_COST` — lihat komentar root cause lengkap dekat
// DESKTOP_HEADER_LINE_HEIGHT_RATIO/DESKTOP_HEADER_SAFETY_VW di atas. Formula label grouping
// Desktop (fontSize/mb literal vw) SAMA PERSIS dgn yang dipakai SlideSection (TIDAK diubah) —
// konstanta font/mb di bawah HANYA REPLIKASI nilai tsb (0.85/0.2, 0.7/0.15, 0.62/0.15) supaya
// biaya header dihitung dari angka yang sama persis dengan yang benar2 dirender.
const DESKTOP_HEADER_COST = {
  category: (0.85 * DESKTOP_HEADER_LINE_HEIGHT_RATIO + 0.2 + DESKTOP_HEADER_SAFETY_VW) / ROW_VW,
  status: (0.7 * DESKTOP_HEADER_LINE_HEIGHT_RATIO + 0.15 + DESKTOP_HEADER_SAFETY_VW) / ROW_VW,
  kind: (0.62 * DESKTOP_HEADER_LINE_HEIGHT_RATIO + 0.15 + DESKTOP_HEADER_SAFETY_VW) / ROW_VW,
  section: (GAP_VW + DESKTOP_HEADER_SAFETY_VW) / ROW_VW, // margin trailing section (mb: sizing.rowGap di SlideSection), sebelumnya 0 (tidak dibudget).
  additive: true // status DAN kind dibayar independen (bukan XOR) — kind SELALU ada di Site Monitoring.
};

// SITEMON-001 FIX R34: `sizing` dilewatkan dari FleetStatusBoardCard (berbeda per viewMode) supaya
// SiteUnitBox tidak lagi langsung memakai konstanta module-level BOX_W_PX/BOX_H_VW/CODE_FONT_VW/px
// secara hardcode — TV & Desktop tetap menerima nilai PERSIS sama seperti sebelum R34 (lihat
// `getFsbSizing()` di FleetStatusBoardCard), mobile menerima nilai px literal baru (lihat
// computeMobileFsbSizing/MOBILE_* di atas).
function SiteUnitBox({ item, sizing }) {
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
          height: sizing.boxHeight,
          width: sizing.boxWidth,
          minWidth: sizing.boxWidth,
          // SITEMON-001 FIX R14/R29: riwayat lengkap padding box (TV/Desktop, satuan vw, TIDAK
          // diubah) ada di komentar CODE_FONT_VW/BOX_W_PX di atas. FIX R34: nilai padding kini
          // datang dari `sizing.boxPadX` (per viewMode) — TV/Desktop tetap '0.16vw' (identik R29),
          // mobile pakai px literal baru (lihat computeMobileFsbSizing/MOBILE_PADDING_X_PX).
          px: sizing.boxPadX,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: sizing.borderRadius,
          ...getUnitCardSx(status, darkMode)
        }}
      >
        {RIVET_KEYS.map((key) => (
          <Box key={key} aria-hidden="true" sx={getRivetSx(status, darkMode, key, { offset: sizing.rivetOffset, size: sizing.rivetSize })} />
        ))}
        <Typography noWrap sx={{ width: '100%', textAlign: 'center', color: visual.codeColor, textShadow: visual.codeShadow, fontSize: sizing.fontSize, fontWeight: 900, lineHeight: 1.05 }}>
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
function SlideSection({ section, columns, sizing }) {
  const { category, status, kind, units, showCategory, showStatus, showKind } = section;
  const mobile = Boolean(sizing && sizing.isMobile);
  // FIX R35: owner — samakan font label grouping (kategori/penyewa/lokasi/HE-DT) Mobile dengan font
  // ID unit (sizing.labelFontSize, 12px) — TV/Desktop TETAP memakai literal vw lama (0.85/0.7/0.62vw,
  // TIDAK disentuh). Indent (pl) & margin (mb) Mobile juga dialihkan ke px literal (MOBILE_LABEL_*_PX)
  // karena satuan vw di mode mobile nyaris 0px (bug yang sama dengan box ID unit, lihat catatan R34).
  return (
    <Box>
      {showCategory && (
        <Typography
          sx={{
            fontSize: mobile ? sizing.labelFontSize : '0.85vw',
            fontWeight: 900,
            letterSpacing: '0.04em',
            mb: mobile ? `${MOBILE_LABEL_MB_PX}px` : '0.2vw'
          }}
        >
          {category.label}
        </Typography>
      )}
      {showStatus && (
        <Typography
          sx={{
            pl: mobile ? `${MOBILE_LABEL_INDENT_STATUS_PX}px` : '0.4vw',
            fontSize: mobile ? sizing.labelFontSize : '0.7vw',
            fontWeight: 800,
            mb: mobile ? `${MOBILE_LABEL_MB_PX}px` : '0.15vw'
          }}
        >
          {status.label}
        </Typography>
      )}
      {showKind && (
        <Typography
          sx={{
            pl: mobile ? `${MOBILE_LABEL_INDENT_KIND_PX}px` : '0.8vw',
            fontSize: mobile ? sizing.labelFontSize : '0.62vw',
            fontWeight: 700,
            textTransform: 'uppercase',
            mb: mobile ? `${MOBILE_LABEL_MB_PX}px` : '0.15vw'
          }}
        >
          {kind.label} ({kind.total})
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, ${sizing.boxWidth})`, rowGap: sizing.rowGap, columnGap: sizing.columnGap, mb: sizing.rowGap }}>
        {units.map((item, i) => (
          <SiteUnitBox key={item.item_id || item.equipment_id || `${getUnitLabel(item)}-${i}`} item={item} sizing={sizing} />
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
  // SITEMON-001 FIX R38: headerCost mode mobile kini KONSTANTA compile-time (MOBILE_HEADER_COST,
  // lihat komentar lengkap root cause R38 di atas dekat deklarasinya) — R36 sebelumnya mengukur via
  // DOM (useState null + useEffect + offsetHeight) yang terbukti RACE: render pertama memakai
  // fallback HEADER_COST (kalibrasi TV/Desktop, underestimate utk mobile) sebelum effect sempat
  // commit, menyebabkan baris terakhir overflow & terpotong SEBELUM measurement selesai. Konstanta
  // compile-time tidak pernah "belum terukur", jadi render pertama = render berikutnya, tidak ada
  // lagi state transisi null->measured. TV/Desktop tidak terpengaruh sama sekali (tetap HEADER_COST
  // default slides.js, lihat effectiveHeaderCost di bawah).
  const [active, setActive] = useState(null);
  const lastIndexRef = useRef(0);
  const { viewMode } = useViewMode();
  const { gridWidthPx: GRID_WIDTH_PX, columns: FALLBACK_COLUMNS } = FSB_LAYOUT_BY_MODE[viewMode] || FSB_LAYOUT_BY_MODE.tv;
  const isMobile = viewMode === 'mobile';

  const groups = useMemo(() => groupFleetBoardByCategory(rows), [rows]);

  // SITEMON-001 FIX R34: mode mobile menghitung columns SENDIRI dari ID unit terpanjang di `groups`
  // (lihat computeMobileFsbSizing di atas) — TV/Desktop TETAP memakai FALLBACK_COLUMNS statis dari
  // FSB_LAYOUT_BY_MODE (R29, tidak berubah).
  const mobileSizing = useMemo(() => (isMobile ? computeMobileFsbSizing(groups, GRID_WIDTH_PX) : null), [isMobile, groups, GRID_WIDTH_PX]);
  const SITE_SLIDE_COLUMNS = isMobile ? mobileSizing.columns : FALLBACK_COLUMNS;

  // sx final box ID unit per viewMode — TV/Desktop nilainya PERSIS sama seperti sebelum R34 (vw,
  // tidak berubah sedikit pun); mobile pakai px literal baru dari mobileSizing.
  const sizing = isMobile
    ? {
        isMobile: true,
        boxWidth: `${mobileSizing.boxWidthPx}px`,
        boxHeight: `${MOBILE_BOX_HEIGHT_PX}px`,
        fontSize: `${MOBILE_FONT_PX}px`,
        labelFontSize: `${MOBILE_FONT_PX}px`,
        boxPadX: `${MOBILE_PADDING_X_PX}px`,
        borderRadius: '6px',
        rivetOffset: '3px',
        rivetSize: '3px',
        columnGap: `${MOBILE_COLUMN_GAP_PX}px`,
        rowGap: `${MOBILE_ROW_GAP_PX}px`
      }
    : {
        isMobile: false,
        boxWidth: `${BOX_W_PX}px`,
        boxHeight: `${BOX_H_VW}vw`,
        fontSize: `${CODE_FONT_VW}vw`,
        boxPadX: '0.16vw',
        borderRadius: '0.45vw',
        rivetOffset: '0.22vw',
        rivetSize: '0.22vw',
        columnGap: `${COLUMN_GAP_PX}px`,
        rowGap: `${GAP_VW}vw`
      };

  useEffect(() => {
    const measure = () => {
      const el = bodyRef.current;
      if (!el) return;
      // FIX R34: mode mobile pakai tinggi baris LITERAL px (MOBILE_BOX_HEIGHT_PX+gap, konsisten dgn
      // sizing.boxHeight/sizing.rowGap literal di atas, TIDAK bergantung window.innerWidth) — TV/Desktop
      // TETAP memakai formula ROW_VW*innerWidth lama (R29, tidak diubah).
      const rowPx = isMobile ? MOBILE_BOX_HEIGHT_PX + MOBILE_ROW_GAP_PX : (ROW_VW / 100) * window.innerWidth;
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
  }, [isMobile]);

  // SITEMON-001 FIX R38: `effectiveHeaderCost` kini KONSTANTA (MOBILE_HEADER_COST, lihat root cause
  // di atas) — tidak ada lagi measurement/state runtime sama sekali utk mode mobile.
  // SITEMON-001 FIX R45: viewMode 'desktop' kini mengirim `DESKTOP_HEADER_COST` (lihat root cause
  // lengkap dekat deklarasinya) — TV TETAP mengirim `null` sehingga paginatePit() tetap memakai
  // HEADER_COST module default di slides.js, PERSIS seperti sebelum R36/R38/R45 (TV NOL perubahan).
  const effectiveHeaderCost = isMobile ? MOBILE_HEADER_COST : viewMode === 'desktop' ? DESKTOP_HEADER_COST : null;
  const slides = useMemo(() => {
    const opts = { cols: SITE_SLIDE_COLUMNS, capacityRows };
    if (effectiveHeaderCost) opts.headerCost = effectiveHeaderCost;
    return buildSlides(groups, opts);
  }, [groups, capacityRows, SITE_SLIDE_COLUMNS, effectiveHeaderCost]);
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
        <Typography noWrap sx={{ fontSize: isMobile ? `${MOBILE_TITLE_FONT_PX}px` : '1vw', fontWeight: 900, color: ui.success }}>
          🗂️ {slide.pitName}
          {slide.pageCount > 1 ? ` (${slide.page}/${slide.pageCount})` : ''}
        </Typography>
        <Stack direction="row" spacing={isMobile ? `${MOBILE_LEGEND_GAP_PX}px` : '0.35vw'} flexWrap="wrap">
          {summary.beroperasi > 0 && <SumBadge label="Beroperasi" value={summary.beroperasi} color={COLORS.beroperasi.main} isMobile={isMobile} />}
          {summary.standby > 0 && <SumBadge label="Standby" value={summary.standby} color={COLORS.standby.main} isMobile={isMobile} />}
          {summary.breakdown > 0 && <SumBadge label="Breakdown" value={summary.breakdown} color={COLORS.breakdown.main} isMobile={isMobile} />}
          {summary.nostatus > 0 && <SumBadge label="Tanpa Status" value={summary.nostatus} color={COLORS.nostatus.main} isMobile={isMobile} />}
        </Stack>
      </Stack>

      <Box ref={bodyRef} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {slide.sections.map((section, i) => (
          <SlideSection
            key={`${section.category.key}-${section.status.key}-${section.kind ? section.kind.key : ''}-${i}`}
            section={section}
            columns={SITE_SLIDE_COLUMNS}
            sizing={sizing}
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

function SumBadge({ label, value, color, isMobile }) {
  // FIX R35: owner — samakan font legenda status (Beroperasi/Standby/Breakdown) Mobile dengan font
  // ID unit (MOBILE_FONT_PX, 12px). Padding/border-radius badge Mobile juga dialihkan ke px literal
  // (MOBILE_LEGEND_PAD_*_PX) karena satuan vw di mode mobile nyaris 0px (bug yang sama dgn box ID
  // unit/label grouping, lihat catatan R34/R35 di atas) — TV/Desktop TETAP vw lama, TIDAK disentuh.
  // SITEMON-001 FIX R38 (owner, 24 Des 2026): "untuk info status ... tidak perlu ditampilkan tulisan
  // beroperasi, standby dan breakdown cukup tampilkan jumlahnya saja" — HANYA mode Mobile, teks label
  // (`label`) DIHAPUS dari render, SISAKAN angka (`value`) + warna badge (border/bg) sbg pembeda
  // visual. TV/Desktop TETAP render "{label} {value}" seperti sebelumnya, TIDAK disentuh.
  return (
    <Box
      sx={{
        px: isMobile ? `${MOBILE_LEGEND_PAD_X_PX}px` : '0.45vw',
        py: isMobile ? `${MOBILE_LEGEND_PAD_Y_PX}px` : '0.1vw',
        borderRadius: isMobile ? '4px' : '0.3vw',
        border: '1px solid',
        borderColor: color,
        bgcolor: `${color}14`
      }}
    >
      <Typography sx={{ fontSize: isMobile ? `${MOBILE_FONT_PX}px` : '0.6vw', fontWeight: 800, color }}>
        {isMobile ? value : `${label} ${value}`}
      </Typography>
    </Box>
  );
}
