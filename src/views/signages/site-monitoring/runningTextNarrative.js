// SITEMON-001 FIX R43: running text/banner Site Monitoring diperluas dari HANYA breakdown alert
// (liveAlert.js) menjadi 6 KONTEN NARATIF bergantian (instruksi owner 24 Des 2026 + koreksi scope
// PM: berlaku SEMUA mode TV/Desktop/Mobile). Fungsi murni (tanpa React) di sini DIPAKAI BERSAMA
// oleh TV/Desktop (index.js) & Mobile (MobileSiteMonitoringView.js) via 1 computasi `daily`/`equip`
// yang sudah di-fetch di index.js (lihat index.js — hooks useMobileDailyProduction/
// useMobileEquipmentTotals DIANGKAT ke index.js supaya hasilnya bisa dipakai utk ticker + diteruskan
// sbg props ke MobileSiteMonitoringView, TIDAK fetch ulang 2x di situ). DailyProductionCard.js
// (TV/Desktop) TETAP fetch sendiri secara internal (komponen itu TIDAK disentuh) — 1 extra network
// call utk `daily` dari useMobileDailyProduction di index.js adalah trade-off yang disengaja supaya
// komponen asli TV/Desktop tidak perlu diubah sama sekali (lihat laporan kartu R43).
//
// Konten (urutan TETAP, sesuai instruksi owner persis):
//   1. Daily Ore/OB hari ini (data sama dgn Page 2 Mobile / DailyProductionCard TV-Desktop)
//   2. Kesimpulan chart Ore/OB hari ini (data sama dgn Page 3 Mobile / chart TV-Desktop)
//   3. HE Status & Standby HE (data sama dgn Page 4 Mobile / EquipmentCard TV-Desktop)
//   4. DT Status & Standby DT (data sama dgn Page 5 Mobile / EquipmentCard TV-Desktop)
//   5. Narasi kegiatan HE & DT per lokasi (top-2 lokasi breakdown terbanyak, dari Fleet Status
//      Board rows — SAMA fleetStatus.fleetStatus yang sudah di-fetch di index.js, bukan fetch baru)
//   6. Solar keluar & Stock (data sama dgn Page 7 Mobile / LiveAlertCard-SolarCard TV-Desktop)

import { fmtNum } from '../production-monitoring/prodmonTransform';

const numberFormatter = new Intl.NumberFormat('id-ID');

function slide1DailyOreOb(daily) {
  if (!daily?.data) return 'Memuat ringkasan produksi Ore/OB hari ini...';
  const { ore, ob } = daily.data.hourly;
  return (
    `PRODUKSI HARI INI — Ore: ${fmtNum(ore.actual)} MT dari target ${fmtNum(ore.targetToNow)} MT ` +
    `(${fmtNum(ore.achievementPct)}% tercapai) · OB: ${fmtNum(ob.actual)} MT dari target ${fmtNum(ob.targetToNow)} MT ` +
    `(${fmtNum(ob.achievementPct)}% tercapai)`
  );
}

function sumTonnageByShift(slots, shiftId) {
  return slots.filter((s) => s.shift === shiftId).reduce((sum, s) => sum + (s.tonnage || 0), 0);
}

function slide2ChartConclusion(daily) {
  if (!daily?.data) return 'Memuat kesimpulan chart Ore/OB hari ini...';
  const { ore, ob, elapsed } = daily.data.hourly;
  const shift1Total = sumTonnageByShift(ore.slots, 1) + sumTonnageByShift(ob.slots, 1);
  const shift2Total = sumTonnageByShift(ore.slots, 2) + sumTonnageByShift(ob.slots, 2);
  const betterShift =
    shift1Total === shift2Total
      ? 'Shift 1 & Shift 2 seimbang'
      : shift1Total > shift2Total
        ? 'Shift 1 (07:00-18:00) lebih produktif'
        : 'Shift 2 (19:00-06:00) lebih produktif';

  const lastIdx = Math.max(0, Math.min(23, elapsed - 1));
  const actualCum = (ore.slots[lastIdx]?.cumulative || 0) + (ob.slots[lastIdx]?.cumulative || 0);
  const targetCum = (ore.slots[lastIdx]?.target_cumulative || 0) + (ob.slots[lastIdx]?.target_cumulative || 0);
  const status = actualCum >= targetCum ? 'DI ATAS target kumulatif' : 'DI BAWAH target kumulatif';

  return (
    `KESIMPULAN CHART — ${betterShift} (Ore+OB Shift1 ${fmtNum(shift1Total)} MT vs Shift2 ${fmtNum(shift2Total)} MT) · ` +
    `Akumulasi aktual Ore+OB ${fmtNum(actualCum)} MT ${status} (target kumulatif ${fmtNum(targetCum)} MT)`
  );
}

function slide3HeStatus(equip) {
  if (!equip) return 'Memuat status HE...';
  return (
    `HE STATUS — Beroperasi: ${equip.heData.beroperasi} unit · Standby: ${equip.heData.standby} unit · ` +
    `Breakdown: ${equip.heData.breakdown} unit · Standby HE (alasan khusus): ${equip.shdTotal} unit`
  );
}

function slide4DtStatus(equip) {
  if (!equip) return 'Memuat status DT...';
  return (
    `DT STATUS — Beroperasi: ${equip.dtData.beroperasi} unit · Standby: ${equip.dtData.standby} unit · ` +
    `Breakdown: ${equip.dtData.breakdown} unit · Standby DT (alasan khusus): ${equip.sddTotal} unit`
  );
}

function unitKindKey(item) {
  const raw = String(item.ctgunit || item.equipment_kategori || '').trim().toUpperCase();
  return raw === 'HE' || raw === 'DT' ? raw : 'LAINNYA';
}

function locationLabel(item) {
  return String(item.lokasi_pit_nama || '').trim() || 'Lokasi Tanpa Nama';
}

// Narasi per lokasi: ambil TOP-2 lokasi dengan jumlah breakdown terbanyak (instruksi owner: jangan
// sepanjang 1 halaman, cukup 1-2 lokasi paling signifikan). Kalau tidak ada breakdown sama sekali,
// tampilkan kalimat "normal" (bukan daftar kosong).
function slide5LocationNarrative(fleetRows) {
  // fleetRows === null/undefined -> belum selesai fetch (lihat useGetSiteMonitoringFleetStatus:
  // fleetStatus bernilai null SELAMA loading, [] setelah fetch sukses TAPI memang tidak ada unit).
  // Array kosong BUKAN berarti masih loading — harus tampil kalimat "normal", bukan "Memuat...".
  if (fleetRows == null) return 'Memuat narasi kegiatan HE & DT per lokasi...';
  const rows = Array.isArray(fleetRows) ? fleetRows : [];

  const byLocation = new Map();
  rows.forEach((item) => {
    if (String(item?.status || '').trim().toLowerCase() !== 'breakdown') return;
    const loc = locationLabel(item);
    if (!byLocation.has(loc)) byLocation.set(loc, { he: 0, dt: 0, lainnya: 0, total: 0 });
    const entry = byLocation.get(loc);
    const kind = unitKindKey(item);
    if (kind === 'HE') entry.he += 1;
    else if (kind === 'DT') entry.dt += 1;
    else entry.lainnya += 1;
    entry.total += 1;
  });

  const ranked = [...byLocation.entries()].sort((a, b) => b[1].total - a[1].total);
  if (!ranked.length) {
    return 'NARASI LOKASI — Seluruh HE & DT di semua lokasi beroperasi normal, tidak ada unit breakdown.';
  }

  const top = ranked.slice(0, 2).map(([name, c]) => {
    const parts = [];
    if (c.he) parts.push(`${c.he} HE`);
    if (c.dt) parts.push(`${c.dt} DT`);
    if (c.lainnya) parts.push(`${c.lainnya} unit lain`);
    return `[${name}] ${c.total} unit breakdown (${parts.join(', ')})`;
  });

  return `NARASI LOKASI — ${top.join(' · ')}`;
}

function slide6SolarStock(fuelSummary) {
  if (!fuelSummary) return 'Memuat data solar & stock...';
  const dispensing = fuelSummary.dispensingTodayLiter || 0;
  const stock = fuelSummary.stockTotalLiter || 0;
  return `SOLAR & STOCK — Solar keluar hari ini: ${numberFormatter.format(dispensing)} L · Stock tersisa (semua tangki): ${numberFormatter.format(stock)} L`;
}

/**
 * @param {object} input
 * @param {{data: object|null, kind: 'ore'|'ob'}} input.daily hasil useMobileDailyProduction(filters)
 * @param {object} input.equip hasil useMobileEquipmentTotals(...)
 * @param {Array<object>} input.fleetRows fleetStatus.fleetStatus (rows matrix Fleet Status Board)
 * @param {object} input.fuelSummary fuelSummary.fuelSummary
 * @returns {string[]} selalu 6 string, urutan TETAP sesuai instruksi owner.
 */
export function buildRunningTextSlides({ daily, equip, fleetRows, fuelSummary } = {}) {
  return [
    slide1DailyOreOb(daily),
    slide2ChartConclusion(daily),
    slide3HeStatus(equip),
    slide4DtStatus(equip),
    slide5LocationNarrative(fleetRows),
    slide6SolarStock(fuelSummary)
  ];
}
