// SITEMON-001 R45 — verifikasi numerik root cause & fix, replikasi skenario owner.
import { paginatePit, HEADER_COST } from '../src/views/signages/fleet-monitoring/slides.js';

// DESKTOP_HEADER_COST (hasil kalkulasi persis spt di FleetStatusBoardCard.js R45)
const ROW_VW = 1.6 + 0.32; // BOX_H_VW + GAP_VW
const RATIO = 1.57;
const SAFETY = 0.05;
const DESKTOP_HEADER_COST = {
  category: (0.85 * RATIO + 0.2 + SAFETY) / ROW_VW,
  status: (0.7 * RATIO + 0.15 + SAFETY) / ROW_VW,
  kind: (0.62 * RATIO + 0.15 + SAFETY) / ROW_VW,
  section: (0.32 + SAFETY) / ROW_VW,
  additive: true
};
console.log('DESKTOP_HEADER_COST =', DESKTOP_HEADER_COST);

// Bangun pit tiruan: kategori "Tanpa Kategori" -> penyewa "Nusantara Energi Contractor" ->
// 2 lokasi (status) masing2 1 kind DT dgn 1 unit (persis skenario temuan PM).
function unit(code) { return { item_id: code, equipment_nama: code, kode: code }; }

const pit = {
  key: 'tanpa-kategori',
  name: 'Tanpa Kategori',
  categories: [
    {
      key: 'nusantara-energi-contractor',
      label: 'Nusantara Energi Contractor',
      statuses: [
        {
          key: 'kendari-workshop',
          label: '[Kendari] Workshop',
          total: 1,
          kinds: [{ key: 'dt', label: 'DT', total: 1, units: [unit('DT 8122')] }]
        },
        {
          key: 'laroenai-workshop',
          label: '[Laroenai] Workshop',
          total: 1,
          kinds: [{ key: 'dt', label: 'DT', total: 1, units: [unit('DT 8112')] }]
        }
      ]
    }
  ]
};

// Dari ukuran live staging (lihat task): capacityRows yang membuat baris ke-2 nyaris pas-pasan.
// Kita sweep capacityRows dari 1.2 s/d 3.0 (step 0.05) dan laporkan capacityRows MINIMUM yang
// (a) dgn HEADER_COST lama (XOR, tanpa section) mengira MASIH MUAT 1 halaman (bug: unit terpotong)
// (b) dgn DESKTOP_HEADER_COST baru (additive+section) SUDAH memindah ke halaman ke-2 (fix: aman).
function run(headerCost, capacityRows) {
  return paginatePit(pit, { cols: 10, capacityRows, headerCost });
}

console.log('\n--- Sweep capacityRows 1.0..3.0 ---');
for (let cr = 1.0; cr <= 3.0; cr += 0.1) {
  const crR = Math.round(cr * 100) / 100;
  const oldPages = run(HEADER_COST, crR);
  const newPages = run(DESKTOP_HEADER_COST, crR);
  const oldRows2ndLoc = oldPages[0] && oldPages[0].sections.some((s) => s.status.key === 'laroenai-workshop');
  const newRows2ndLoc = newPages[0] && newPages[0].sections.some((s) => s.status.key === 'laroenai-workshop');
  console.log(`capacityRows=${crR} | OLD pageCount=${oldPages.length} loc2-in-page1=${oldRows2ndLoc} | NEW pageCount=${newPages.length} loc2-in-page1=${newRows2ndLoc}`);
}

// Skenario spesifik yang DIKONFIRMASI owner: box DT 8112 terpotong (artinya dirender TAPI overflow
// visual) — ini terjadi saat OLD formula bilang "masih muat" (1 halaman) padahal secara px asli
// SUDAH melebihi clientHeight. Nilai capacityRows real diukur dari rect bottom 975.77 vs panel —
// kita tunjukkan titik potong (crossover) di mana OLD vs NEW mulai berbeda keputusan.
let crossover = null;
for (let cr = 1.0; cr <= 3.0; cr += 0.01) {
  const crR = Math.round(cr * 100) / 100;
  const oldPages = run(HEADER_COST, crR);
  const newPages = run(DESKTOP_HEADER_COST, crR);
  if (oldPages.length === 1 && newPages.length === 2 && !crossover) crossover = crR;
}
console.log('\nCrossover capacityRows (OLD=1 halaman / NEW=2 halaman):', crossover);

console.log('\n--- Sweep capacityRows 2.5..6.0 (range lebih realistis) ---');
for (let cr = 2.5; cr <= 6.0; cr += 0.1) {
  const crR = Math.round(cr * 100) / 100;
  const oldPages = run(HEADER_COST, crR);
  const newPages = run(DESKTOP_HEADER_COST, crR);
  console.log(`capacityRows=${crR} | OLD pageCount=${oldPages.length} | NEW pageCount=${newPages.length}`);
}
