'use client';

// EVALMINING-001: kartu #4 "Diagram Harian — Pemasukan vs Biaya vs Profit/Loss" —
// border tipis abu-abu DATAR (tanpa glow).
// R9: sumbu Y WAJIB render rentang negatif penuh (ymin = min(data,0)*margin, TIDAK clip di 0).
// Sumbu X tanggal TANPA caption tambahan di bawah skala (area chart dimaksimalkan, lihat mockup).
//
// EVALMINING-001-FE-4 (kartu t_972dad18, owner 29 Des 2026 ±06.35 WITA): chart "Biaya Harian"
// diubah dari garis "Pengeluaran" tunggal menjadi STACKED BAR per komponen biaya (BE kartu
// t_e3b54a1c, field biaya_breakdown_harian: sewa/solar/standby/overhead/lainnya, lihat
// api/evaluasi-mining.js#mergeDailyWithBiayaBreakdown). Bar lama (hijau/merah Profit/Loss)
// dipindah jadi garis supaya ruang bar dipakai khusus utk breakdown biaya; Pemasukan tetap garis.
// Tooltip hover (AC detail-teknis #4) menampilkan breakdown 5 komponen + total biaya hari itu,
// diimplementasikan sbg overlay HTML (bukan SVG <title>) supaya formatnya bisa fmtRp penuh.

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { useLayoutEffect, useRef, useState } from 'react';
import { fmtRp, fmtDateShort, fmtDateNumberOnly, buildVariableTicks, filterTicksByPixelDistance, fwd } from '../transform';

const W = 1400;

// EVALMINING-001-FE-18 (owner 1 Jan 2027, mockup "evalmining-nonlinear-scale-v3.png" disetujui):
// sumbu Y jadi skala POWER non-linear -- nilai kecil dapat ruang visual lebih besar (mudah
// dibedakan), nilai besar/outlier dimampatkan. fwd(v) = sign(v)*|v|^P, P<1 (default 0.58, dipakai
// di mockup yg disetujui owner). HARUS dipakai KONSISTEN di semua elemen yg posisinya bergantung
// pada y(v) (bar stack, garis Pemasukan/Profit-Loss, garis nol, grid & label) supaya data TETAP
// akurat diplot -- yang berubah cuma SKALA PIKSEL, bukan nilai datanya (AC1/AC5).
// EVALMINING-001-FE-20: fwd() dipindah ke transform.js (REUSE oleh OverheadBreakdownChart.js,
// Page 8 Mobile) -- definisi TIDAK berubah, hanya lokasinya (impor di atas).

// Urutan stacking (bawah -> atas) + warna tetap per komponen, dipakai juga di legenda/tooltip.
// EVALMINING-001-FE-14 (keputusan final owner 1 Jan 2027): susunan & palet DIROTASI TOTAL jadi
// 7 komponen (Sewa dipecah jadi Sewa HE + Sewa DT, field API baru dari BE-17 sewa_he_rp/sewa_dt_rp).
// Mapping warna lama TIDAK dipakai lagi — mis. Sparepart dulu ungu jadi kuning, Standby dulu
// kuning jadi biru, Overhead dulu biru jadi pink, Lainnya dulu pink jadi ungu. Garis Pemasukan
// & Profit/Loss TIDAK berubah (lihat INCOME_LINE_COLOR/PROFIT_LINE_COLOR di bawah).
const COST_COMPONENTS = [
  { key: 'sewaHe', label: 'Sewa HE', color: '#00c853' },
  { key: 'sewaDt', label: 'Sewa DT', color: '#00e676' },
  { key: 'solar', label: 'Solar', color: '#90a4ae' },
  { key: 'sparepart', label: 'Sparepart', color: '#ffca28' },
  { key: 'standby', label: 'Standby', color: '#2979ff' },
  { key: 'overhead', label: 'Overhead', color: '#ff4fa3' },
  { key: 'lainnya', label: 'Lainnya', color: '#b388ff' }
];

// Garis Pemasukan & Profit/Loss: solid + efek neon glow (drop-shadow), sesuai mockup mobile disetujui.
const INCOME_LINE_COLOR = '#29e0ff';
const PROFIT_LINE_COLOR = '#ff9100';

export default function DailyComboChart({ data, compactAxis = false }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.16)' : theme.palette.divider;

  const containerRef = useRef(null);
  const [hover, setHover] = useState(null); // { index, left, top }
  // EVALMINING-001-FE-16 (owner 1 Jan 2027): SVG preserveAspectRatio="none" membuat scaleX
  // != scaleY saat container Mobile tidak proporsional dgn viewBox (1400x380) -> SEMUA <text>
  // axis (yg ikut koordinat SVG) ikut ter-distorsi non-uniform (digit jadi garis tipis).
  // renderScale = rasio real render (getBoundingClientRect) vs viewBox, diukur via
  // ResizeObserver supaya re-hitung saat resize/orientation change. HANYA dipakai saat
  // compactAxis=true (Mobile) -> Desktop/TV (compactAxis=false) TIDAK diukur/disentuh sama
  // sekali (AC4: 0 regresi), transform text Desktop/TV tetap undefined seperti sebelumnya.
  const [renderScale, setRenderScale] = useState({ sx: 1, sy: 1 });

  const rows = data || [];
  const H = 380;
  // R9: sumbu X tanggal TANPA caption tambahan -> pad.b hanya utk 1 baris label tanggal.
  // EVALMINING-001-FE-11: saat compactAxis=true (Mobile), label skala Y dirotasi -90°
  // (tegak) sehingga butuh ruang horizontal JAUH lebih sedikit drpd teks horizontal
  // "999,9 Jt" penuh -> pad.l dikecilkan khusus utk compactAxis supaya area plot lebih
  // lega (tidak ada alasan menyisakan ruang kosong besar di kiri). Desktop/TV TIDAK
  // disentuh (pad.l tetap 64 saat compactAxis=false, behavior identik dgn sebelumnya).
  // EVALMINING-001-FE-14 (owner 1 Jan 2027, AC8/AC10): pad.t/pad.b dipadatkan supaya area
  // plot lebih tinggi — fontSize label axis (10.5, lihat <text> di bawah) TIDAK disentuh.
  // pad.t untuk Desktop/TV (compactAxis=false, label horizontal) dikecilkan 14->10 (slack
  // lama lebih besar dari perlu, terverifikasi 0 clipping via getBoundingClientRect).
  // pad.t untuk Mobile (compactAxis=true, label ROTATE -90 -> lebar teks jadi tinggi visual)
  // TETAP dinaikkan jadi 18 (bukan diturunkan) karena rotasi butuh ruang vertikal lebih besar
  // drpd horizontal; nilai 14 lama & 10 sempat terbukti clip tipis di tick tertinggi
  // (verifikasi DOM getBoundingClientRect, bukan visual) -> 18 menghilangkan clipping itu.
  // pad.b 30->22: label tanggal tetap di y=H-8 (tidak berubah), jarak ke batas bawah
  // area plot (H-pad.b) masih cukup (>=6px) supaya tidak tumpang tindih garis nol/bar.
  // EVALMINING-001-FE-15 (owner review, PM vision_analyze): font label sumbu Y/X Mobile
  // (compactAxis) dinaikkan 10.5->13 krn terlalu kecil dibaca di layar mobile. pad.l
  // dinaikkan 30->34 supaya teks Y rotated -90 (sekarang lebih tebal krn font lebih besar)
  // tidak nabrak garis grid/tepi kiri. Desktop/TV (compactAxis=false) TIDAK disentuh.
  // EVALMINING-001-FE-17 (AC6, owner 1 Jan 2027): font axis Mobile diturunkan 13->11
  // supaya SAMA PERSIS dgn fontSize LegendDot (baris ±403, fontSize:11) -- permintaan owner
  // konsistensi ukuran teks. AC7/AC2: pad.l diukur ulang via DOM nyata (Playwright, formula
  // rotasi axisTextTransformRotated PERSIS sama dgn kode, lihat scratch/fe17_sweep2.js) --
  // TERNYATA label Y rotated -90 clip ke kiri BUKAN krn lebar glyph, tapi krn asimetri
  // ascent/descent font yang SETELAH rotasi -90 jadi asimetri horizontal (ascent font jadi
  // sisi KIRI, descent jadi sisi kanan dari titik anchor) -- efek ini KONSTAN (~10px layar,
  // independen dari renderScale sx/sy, terverifikasi lewat sweep berbagai kombinasi
  // containerWidth/Height) sehingga pad.l LAMA (30/34) tidak pernah cukup di lebar
  // container Mobile nyata (~300-366px stlh px MobilePage+Paper, lihat perhitungan di
  // scratch/fe17_sweep2.js). pad.l dinaikkan ke 82 -> sisa margin kiri >=4px (AC2) utk
  // SEMUA lebar container yg mungkin (diuji 300-366px) & SEMUA nilai tick (termasuk
  // "-1.264 Jt"). Desktop/TV (compactAxis=false, label horizontal TIDAK dirotasi -> tidak
  // kena bug asimetri ascent/descent ini) TIDAK disentuh, pad.l tetap 64.
  const pad = { l: compactAxis ? 82 : 64, r: 16, t: compactAxis ? 18 : 10, b: 22 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const n = Math.max(1, rows.length);
  const slot = innerW / n;
  const barW = Math.min(slot * 0.5, 22);

  // Skala gabungan: Pemasukan (garis), Profit/Loss (garis, bisa negatif) dan total Biaya
  // (jumlah komponen stacked bar, lihat COST_COMPONENTS) HARUS berbagi satu sumbu Y supaya
  // overlay-nya proporsional.
  // EVALMINING-001-FE-18: rentang data mentah (rawMin/rawMax, + margin headroom 1.15 spt
  // niceAxisRange lama) dipakai sbg batas atas/bawah skala SETELAH ditransform fwd() (power
  // scale) -- y(v) jadi interpolasi LINEAR di ruang fwd(), bukan di ruang nilai asli lagi.
  const allValues = rows
    .flatMap((r) => [r.income, r.profit, r.biaya?.total])
    .filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v)))
    .map(Number);
  const rawMaxData = allValues.length ? Math.max(...allValues) : 0;
  const rawMinData = allValues.length ? Math.min(...allValues) : 0;
  const max = Math.max(rawMaxData, 0) * 1.15 || 1;
  const min = Math.min(rawMinData, 0) * 1.15;
  const fMax = fwd(max);
  const fMin = fwd(min);
  const fRange = fMax - fMin || 1;
  const y = (v) => pad.t + innerH - ((fwd(v) - fMin) / fRange) * innerH;
  const x = (i) => pad.l + slot * i + slot / 2;
  const yZero = y(0);
  // AC2: ticks non-uniform dihitung OTOMATIS dari rentang data aktual (bukan hardcode) lalu
  // AC4: disaring supaya jarak piksel antar tick (hasil power-transform) >=24px (anti-overlap
  // label rotated -90deg). Dipanggil ulang tiap render krn rawMin/rawMax berubah per filter.
  const tickVals = filterTicksByPixelDistance(buildVariableTicks(min, max), y, 24);
  // EVALMINING-001-FE-15 (AC3): font label X compactAxis naik 10.5->13 -> teks lebih
  // lebar, jumlah label ditampilkan dikurangi (n/10 -> n/7) KHUSUS Mobile supaya antar
  // tanggal tidak berhimpitan. Desktop/TV (compactAxis=false) TETAP n/10, tidak berubah.
  const labelEvery = compactAxis ? Math.max(1, Math.ceil(n / 7)) : Math.max(1, Math.ceil(n / 10));

  const linePoints = (key) => rows.map((r, i) => `${x(i)},${y(r[key])}`).join(' ');

  // EVALMINING-001-FE-16: ukur ukuran render NYATA container (bukan viewBox) via
  // ResizeObserver, hanya saat compactAxis=true (Mobile) -> Desktop/TV tidak pernah
  // memanggil setRenderScale sama sekali, sehingga transform axis-nya tetap undefined
  // (identik perilaku sebelum fix ini, AC4).
  useLayoutEffect(() => {
    if (!compactAxis) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setRenderScale((prev) => {
          const sx = rect.width / W;
          const sy = rect.height / H;
          if (Math.abs(prev.sx - sx) < 0.0005 && Math.abs(prev.sy - sy) < 0.0005) return prev;
          return { sx, sy };
        });
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compactAxis, rows.length]);

  // AC1: koreksi scale non-uniform HANYA utk <text> axis (Mobile). invSx/invSy = 1/scaleX,
  // 1/scaleY -> membangun transform anchor-centered supaya glyph tetap proporsional walau
  // viewBox di-stretch non-uniform (derivasi: net visual scale jadi 1:1 di sekitar anchor,
  // lihat komentar kartu t_8f89d0b0). Bekerja utk fontSize berapapun (13 hasil FE-15,
  // bukan hardcode 10.5 lama) krn koreksi murni berdasar rasio render vs viewBox.
  const invSx = 1 / (renderScale.sx || 1);
  const invSy = 1 / (renderScale.sy || 1);
  // Teks TANPA rotasi (sumbu X Mobile): scale lokal (invSx, invSy) di sekitar anchor (ax,ay)
  // SEBELUM viewBox transform -> net scale di layar = 1 (tidak gepeng/melar).
  const axisTextTransform = (ax, ay) =>
    `translate(${ax} ${ay}) scale(${invSx} ${invSy}) translate(${-ax} ${-ay})`;
  // Teks DIROTASI -90 (sumbu Y Mobile): rotasi menukar sumbu lokal x<->y SEBELUM viewBox
  // transform menstretch, jadi faktor koreksi jg ditukar (invSy utk x, invSx utk y) supaya
  // hasil akhir tetap scale seragam meski sudah dirotasi. rotate() TETAP di luar, anchor sama.
  const axisTextTransformRotated = (ax, ay) =>
    `rotate(-90 ${ax} ${ay}) translate(${ax} ${ay}) scale(${invSy} ${invSx}) translate(${-ax} ${-ay})`;

  const showTooltip = (index, evt) => {
    const el = containerRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    setHover({ index, left: evt.clientX - box.left, top: evt.clientY - box.top });
  };
  const hideTooltip = () => setHover(null);

  const hoveredRow = hover ? rows[hover.index] : null;

  return (
    <Paper
      variant="outlined"
      sx={{ borderColor: gridColor, boxShadow: 'none', bgcolor: dark ? '#0c1a29' : theme.palette.background.paper, borderRadius: 1.5, p: 1, height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      {/* EVALMINING-001-FE-14 (owner, AC8): Paper p 1.25->1 & header mb 0.5->0.25 & title
          lineHeight dirapatkan -> memadatkan ruang vertikal non-plot (BUKAN fontSize axis)
          supaya area chart di bawah bisa lebih tinggi tanpa menyentuh font label skala. */}
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0, mb: 0.25 }}>
        <Stack spacing={0}>
          <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, lineHeight: 1.05 }}>Diagram Harian</Typography>
          <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, lineHeight: 1.05 }}>Biaya vs Pemasukan vs Profit/Loss</Typography>
          {/* EVALMINING-001-FE-18 (AC6, owner 1 Jan 2027): catatan kecil supaya user tidak
              salah tafsir jarak visual sumbu Y = proporsional nilai (skala sekarang NON-LINEAR,
              power scale -- nilai kecil diberi ruang lebih besar, nilai besar dimampatkan). */}
          <Typography sx={{ fontSize: 9.5, color: muted, fontStyle: 'italic', lineHeight: 1.1, mt: 0.15 }}>
            *Skala sumbu Y non-linear — jarak visual tidak proporsional dgn nilai
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap rowGap={0.25}>
          <LegendDot color={INCOME_LINE_COLOR} label="Pemasukan" shape="line" glow />
          <LegendDot color={PROFIT_LINE_COLOR} label="Profit/Loss" shape="line" glow />
          {COST_COMPONENTS.map((c) => (
            <LegendDot key={c.key} color={c.color} label={c.label} />
          ))}
        </Stack>
      </Stack>
      {rows.length === 0 ? (
        <Stack flex={1} alignItems="center" justifyContent="center">
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>
            Tidak ada data harian untuk rentang tanggal ini.
          </Typography>
        </Stack>
      ) : (
        <Box ref={containerRef} sx={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <Box
            component="svg"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            sx={{ width: '100%', height: '100%', display: 'block' }}
            role="img"
            aria-label="Diagram harian biaya vs pemasukan vs profit/loss"
          >
            <defs>
              <filter id="glowIncome" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowProfit" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {tickVals.map((v, i) => (
              <g key={i}>
                <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={gridColor} strokeWidth="1" />
                {/* EVALMINING-001-FE-11: compactAxis (Mobile) -> label tegak (rotate -90,
                    dibaca bottom-to-top standar chart), anchor di titik (pad.l-14, y(v))
                    supaya center vertikal pas di garis grid. Desktop/TV (compactAxis=false)
                    TETAP horizontal persis sebelumnya (tidak ada perubahan). */}
                {compactAxis ? (
                  // EVALMINING-001-FE-19 (owner 1 Jan 2027): fontSize diturunkan 11->10.
                  // Verifikasi DOM nyata (Playwright, qa_e2e_mobile, 390px): attribute &
                  // tight-glyph bbox axis vs LegendDot SUDAH identik (16px) di fontSize 11,
                  // font-family/weight computed SAMA PERSIS (Poppins 400) -- jadi selisih
                  // murni soal kesan visual SVG <text> vs HTML Typography (anti-aliasing/
                  // "chunkier" rendering SVG, bukan distorsi scale: lihat fe19_font_compare
                  // & fe19_tight hasil di kartu t_52198233). Owner minta axis TERLIHAT
                  // <= legend -> turunkan nominal fontSize 1pt (11->10) supaya ada margin
                  // aman walau bbox attribute sudah sama (AC1/AC2). Desktop/TV TIDAK disentuh.
                  <text
                    x={pad.l - 14}
                    y={y(v)}
                    textAnchor="middle"
                    fontSize="10"
                    fill={muted}
                    transform={axisTextTransformRotated(pad.l - 14, y(v))}
                  >
                    {fmtRp(v / 1e6, 0).replace('Rp ', '')} Jt
                  </text>
                ) : (
                  <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="10.5" fill={muted}>
                    {fmtRp(v / 1e6, 0).replace('Rp ', '')} Jt
                  </text>
                )}
              </g>
            ))}
            {/* garis nol tebal: batas negatif/positif (R9) */}
            <line x1={pad.l} x2={W - pad.r} y1={yZero} y2={yZero} stroke={muted} strokeWidth="1.5" />

            {/* AC7 (instruksi owner tambahan, Page 6 Mobile): grid vertikal pendamping tiap
                label tanggal yang tampil, SAMA style dgn grid horizontal Y (stroke/strokeWidth
                identik) -> "sama seperti skala pada sumbu y" secara visual. Dirender SEBELUM
                bar/garis chart supaya tetap "di belakang" (tidak menimpa warna bar). Hanya
                utk compactAxis=true -> Desktop/TV tidak berubah sama sekali. */}
            {/* EVALMINING-001-FE-17 (AC1): strokeWidth atribut SVG "1" sama persis dgn grid
                horizontal di atas, TAPI garis VERTIKAL ikut di-stretch oleh scaleX yg kecil
                (preserveAspectRatio="none", lihat renderScale dari FE-16) -> ketebalan VISUAL
                jadi jauh lebih tipis drpd grid horizontal (yg ikut scaleY besar, tetap tebal).
                Koreksi: kalikan strokeWidth dgn invSx (1/scaleX, reuse dari FE-16, TIDAK
                dihitung ulang) supaya ketebalan visual balik ke 1px asli. Garis horizontal
                (y1===y2 di atas & garis nol baris ±242) TIDAK disentuh -- sudah benar. */}
            {compactAxis &&
              rows.map((r, i) =>
                i % labelEvery === 0 ? (
                  <line
                    key={`xg${i}`}
                    x1={x(i)}
                    x2={x(i)}
                    y1={pad.t}
                    y2={H - pad.b}
                    stroke={gridColor}
                    strokeWidth={invSx}
                  />
                ) : null
              )}

            {rows.map((r, i) => {
              const biaya = r.biaya || {};
              let cum = 0;
              const segments = COST_COMPONENTS.map((c) => {
                const v = Number(biaya[c.key]) || 0;
                const yTop = y(cum + v);
                const yBottom = y(cum);
                cum += v;
                return { ...c, height: Math.max(0, yBottom - yTop), yTop };
              }).filter((s) => s.height > 0);
              return (
                <g
                  key={`b${i}`}
                  onMouseEnter={(e) => showTooltip(i, e)}
                  onMouseMove={(e) => showTooltip(i, e)}
                  onMouseLeave={hideTooltip}
                  style={{ cursor: 'pointer' }}
                >
                  {/* hit-area penuh tinggi chart supaya hover mudah walau biaya 0/kecil */}
                  <rect x={x(i) - barW / 2} y={pad.t} width={barW} height={innerH} fill="transparent" />
                  {segments.map((s) => (
                    <rect key={s.key} x={x(i) - barW / 2} y={s.yTop} width={barW} height={s.height} fill={s.color} opacity={hover && hover.index !== i ? 0.45 : 1} />
                  ))}
                </g>
              );
            })}

            <polyline
              points={linePoints('income')}
              fill="none"
              stroke={INCOME_LINE_COLOR}
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter="url(#glowIncome)"
            />
            {rows.map((r, i) => (
              <circle key={`idot${i}`} cx={x(i)} cy={y(r.income)} r="3.2" fill={INCOME_LINE_COLOR} filter="url(#glowIncome)" />
            ))}
            <polyline
              points={linePoints('profit')}
              fill="none"
              stroke={PROFIT_LINE_COLOR}
              strokeWidth="2.3"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter="url(#glowProfit)"
            />
            {rows.map((r, i) => (
              <circle key={`pdot${i}`} cx={x(i)} cy={y(r.profit)} r="3.2" fill={PROFIT_LINE_COLOR} filter="url(#glowProfit)" />
            ))}

            {rows.map((r, i) =>
              i % labelEvery === 0 ? (
                <text
                  key={`x${i}`}
                  x={x(i)}
                  y={H - 8}
                  textAnchor="middle"
                  // EVALMINING-001-FE-19: sumbu X Mobile ikut diturunkan 11->10 (konsisten
                  // dgn sumbu Y di atas, permintaan owner "samakan dgn legend"). Desktop/TV
                  // (10.5) TIDAK disentuh.
                  fontSize={compactAxis ? '10' : '10.5'}
                  fill={muted}
                  transform={compactAxis ? axisTextTransform(x(i), H - 8) : undefined}
                >
                  {compactAxis ? fmtDateNumberOnly(r.date) : fmtDateShort(r.date)}
                </text>
              ) : null
            )}
          </Box>

          {hoveredRow && (
            <DailyTooltip row={hoveredRow} left={hover.left} top={hover.top} dark={dark} gridColor={gridColor} muted={muted} />
          )}
        </Box>
      )}
    </Paper>
  );
}

function DailyTooltip({ row, left, top, dark, gridColor, muted }) {
  const biaya = row.biaya || {};
  return (
    <Box
      sx={{
        position: 'absolute',
        left: Math.max(left + 10, 4),
        top: Math.max(top - 10, 4),
        transform: left > 700 ? 'translateX(calc(-100% - 20px))' : 'none',
        bgcolor: dark ? 'rgba(8,18,30,0.96)' : 'rgba(255,255,255,0.97)',
        border: '1px solid',
        borderColor: gridColor,
        borderRadius: 1,
        p: 1,
        minWidth: 170,
        pointerEvents: 'none',
        boxShadow: '0 4px 18px rgba(0,0,0,0.35)',
        zIndex: 5
      }}
    >
      <Typography sx={{ fontSize: 11, fontWeight: 800, mb: 0.5 }}>{fmtDateShort(row.date)}</Typography>
      {COST_COMPONENTS.map((c) => (
        <Stack key={c.key} direction="row" justifyContent="space-between" spacing={2}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Box sx={{ width: 8, height: 8, bgcolor: c.color, borderRadius: 0.5, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 10.5, color: muted }}>{c.label}</Typography>
          </Stack>
          <Typography sx={{ fontSize: 10.5 }}>{fmtRp(biaya[c.key] ?? 0)}</Typography>
        </Stack>
      ))}
      <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mt: 0.5, pt: 0.5, borderTop: '1px solid', borderColor: gridColor }}>
        <Typography sx={{ fontSize: 10.5, fontWeight: 800 }}>Total Biaya</Typography>
        <Typography sx={{ fontSize: 10.5, fontWeight: 800 }}>{fmtRp(biaya.total ?? 0)}</Typography>
      </Stack>
      <Stack direction="row" justifyContent="space-between" spacing={2}>
        <Typography sx={{ fontSize: 10.5, color: muted }}>Pemasukan</Typography>
        <Typography sx={{ fontSize: 10.5 }}>{row.income === null || row.income === undefined ? '-' : fmtRp(row.income)}</Typography>
      </Stack>
      <Stack direction="row" justifyContent="space-between" spacing={2}>
        <Typography sx={{ fontSize: 10.5, color: muted }}>Profit/Loss</Typography>
        <Typography sx={{ fontSize: 10.5 }}>{row.profit === null || row.profit === undefined ? '-' : fmtRp(row.profit)}</Typography>
      </Stack>
    </Box>
  );
}

function LegendDot({ color, label, shape = 'dot', glow = false }) {
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      {shape === 'line' ? (
        <Box sx={{ width: 12, height: 2.5, bgcolor: color, borderRadius: 1, flexShrink: 0, boxShadow: glow ? `0 0 6px ${color}` : 'none' }} />
      ) : (
        <Box sx={{ width: 9, height: 9, borderRadius: 0.5, bgcolor: color, flexShrink: 0 }} />
      )}
      <Typography sx={{ fontSize: 11 }}>{label}</Typography>
    </Stack>
  );
}
