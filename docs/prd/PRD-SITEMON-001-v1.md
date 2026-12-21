# PRD SITEMON-001 v1 — Redesign Panel Site Monitoring per Site

**Tanggal:** 21 Des 2026 WITA · **Diajukan oleh:** mkg-pm · **Owner:** Eko Januarto (Kensie)
**Status:** Menunggu persetujuan owner
**Repo:** mkgapp-fe (`/www/wwwroot/stagging.dev/nextjs`, branch `PakdeStaging`) + mkgapp-be (`/www/wwwroot/stagging.dev/be`)
**Mockup disetujui owner:** `docs/prd/site-monitoring-mockup.html` (render final: `reports/site-monitoring-MOCKUP-v18-FINAL.png`) — owner: "kurang lebih seperti ini yang saya inginkan team"

## 1. Masalah / Tujuan
Panel `/panel/site-monitoring` saat ini menampilkan kartu MTD, Man Power (ringkasan), Purchase Request, dan Purchase Order yang owner nilai kurang representatif menggambarkan kondisi operasional riil tiap site. Owner ingin redesign agar panel ini lebih informatif: hapus kartu yang kurang relevan, tambah data solar (keluar & stock), ubah kartu Daily jadi gaya chart per-jam seperti Production Monitoring, dan ubah Man Power jadi papan status unit per lokasi seperti Fleet Status Board — lengkap dengan running text alert kondisi real-time.

## 2. Kondisi Saat Ini (hasil audit kode, read-only)
- View: `src/views/signages/site-monitoring/index.js` (1222 baris) + `mock-data.js`. Route: `src/app/(signageboard)/panel/site-monitoring`.
- Hooks data (`src/api/site-monitoring.js`): `useGetSiteMonitoringProduction` (MTD & Daily production), `useGetSiteMonitoringHeStatus`, `useGetSiteMonitoringStandbyHeDetail`, `useGetSiteMonitoringDumpTruckStatus`, `useGetSiteMonitoringStandbyDtDetail`, `useGetSiteMonitoringPrStatus`, `useGetSiteMonitoringPoStockStatus`, `useGetManPowerPerSite`, `useGetDailyAttendance`, `useGetSiteMonitoringFilterOptions`.
- Endpoint publik existing (BE): `/public/signage/site-monitoring/{he-status,standby-he-detail,dump-truck-status,standby-dt-detail,pr-status,po-stock-status,man-power,daily-attendance}` + `/public/ritase/signage/site-monitoring/production`.
- **TIDAK ADA** endpoint publik untuk solar/fuel di site-monitoring. Modul Fuel Management (dashboard, bukan signage) sudah punya `GET /fuel-management/stock` (`fetchStockBalances`) dan `DISPENSING_BASE = /fuel-management/dispensing` (data solar keluar) — ini endpoint **autentikasi dashboard**, BUKAN publik signage. Perlu endpoint publik baru beragregasi dari sumber yang sama.
- Panel Production Monitoring (`src/views/signages/production-monitoring/`) sudah punya slide "Ore per Jam & Akumulasi Harian" (index 2 / slide ke-3) dan "OB per Jam & Akumulasi Harian" (index 3 / slide ke-4) di `prodmonTransform.js`: `SLOT_HOURS` 24 jam (07→06), `SLIDE_INTERVAL_SECONDS=15`, `DEFAULT_TARGET_PER_HOUR=375`, kontrak `GET /production-monitoring/summary`. Komponen chart combo (bar+garis dual-axis) ada di `components/Slides.js`.
- Panel Fleet Monitoring (`src/views/signages/fleet-monitoring/`) sudah punya seluruh komponen "neon-glow unit card" yang jadi acuan Fleet Status Board: `unitCardStyle.js` (`getUnitCardSx`, `getUnitCardVisual`, `getNeon`, `getRivetSx` — status aware + dark/light mode), `groupFleetBoard.js` (`groupFleetBoard`, `STATUS_ORDER=['beroperasi','standby','breakdown','nostatus']`, `STATUS_LABELS`), `slides.js` (`SLIDE_COLUMNS=10`, `SLIDE_INTERVAL_SECONDS=15`, `summarizePit`, `paginatePit`, `buildSlides`, `pitPosition`, `resolveActiveIndex`), `breakdownInfo.js` (info breakdown aktif, `DAILY_BREAKDOWN_NOTE`).
- Kartu Man Power saat ini (`useGetManPowerPerSite`) dan Daily Attendance (`useGetDailyAttendance`) adalah data personil (jumlah hadir/jadwal), BUKAN daftar unit alat — berbeda sumber data dari Fleet Status Board (unit HE/DT per status, dari Fleet Assignment / Daily Activity + Daily Breakdown, lihat PRD-FLEETMON-002).

## 3. Lingkup (Scope)
### 3.1 Hapus kartu
Hapus kartu **MTD**, **Purchase Request**, **Purchase Order** dari panel site-monitoring. Ruang yang kosong dipakai untuk slide/kartu baru di bawah (lihat 3.2–3.4). Hook `useGetSiteMonitoringPrStatus`/`useGetSiteMonitoringPoStockStatus` dan endpoint BE terkait **tidak dihapus** dari kode (masih dipakai modul lain / untuk referensi historis) — hanya tidak lagi dipanggil dari view site-monitoring.

### 3.2 Kartu "Daily" → gaya Production Monitoring Slide 3/4
Kartu Daily (Ore per Jam & Akumulasi) diubah total mengikuti **persis** gaya slide "Ore per Jam & Akumulasi Harian" (prodmon slide index 2) dari Production Monitoring: 4 KPI box (Aktual Hari Ini, Target s/d Jam Ini, Pencapaian %, Jam Tertinggi), combo chart bar+2 garis dual-axis (Aktual per jam, Target per jam garis putus merah, Aktual Kumulatif garis hijau, Target Kumulatif garis putus kuning), 24 slot jam (07:00→06:00, `SLOT_HOURS`), label Shift 1/Shift 2. Setiap **15 detik** kartu ini otomatis berganti ke gaya slide "OB per Jam & Akumulasi Harian" (prodmon slide index 3), lalu kembali ke Ore, berulang — TANPA mengubah slide asli di Production Monitoring (reuse logic/komponen, bukan duplikasi kode baru).

### 3.3 Kartu "Equipment & Spare Part" (gabungan HE Status + DT Status + Standby Detail)
Kartu Equipment Status existing diganti jadi 1 kartu "Equipment & Spare Part" berisi 4 donut chart dalam grid 2×2: HE Status, Dump Truck Status (masing-masing 3 segmen: Operasi/Breakdown/Standby, angka total unit di tengah donut, legend vertikal di kanan), Standby HE Detail, Standby DT Detail (masing-masing 8 kategori alasan standby: No Opr/Drv, No Job, Fuel, Hujan, Jalan Licin, Public, Arahan, Commissioning). Sumber data: hooks existing (`useGetSiteMonitoringHeStatus`, `useGetSiteMonitoringDumpTruckStatus`, `useGetSiteMonitoringStandbyHeDetail`, `useGetSiteMonitoringStandbyDtDetail`) — **tidak perlu endpoint baru**, hanya re-render jadi gaya 4-donut gabungan menggantikan tampilan lama.

### 3.4 Kartu baru "Solar Keluar & Stock" (BARU)
Kartu baru menampilkan 2 angka: Solar Keluar Hari Ini (liter, total dispensing hari berjalan di site terkait) dan Stock Tersisa (liter, total seluruh tangki aktif di site terkait) + progress bar visual. **Butuh endpoint publik BARU** di BE (lihat 3.7) karena endpoint fuel-management existing (`/fuel-management/stock`, `/fuel-management/dispensing`) adalah endpoint dashboard berautentikasi, bukan publik signage.

### 3.5 Kartu "Man Power" + "Daily Attendance" → "Fleet Status Board"
Kedua kartu lama (Man Power ringkasan + Daily Attendance) **dihapus dan digantikan** satu kartu baru "Fleet Status Board" (diperpanjang mengisi area keduanya) berisi daftar unit HE & DT yang bekerja per lokasi (pit), style **identik** dengan kartu Fleet Status Board di `/panel/fleet-monitoring` (neon-glow unit card sesuai status: hijau=Beroperasi, kuning=Standby, merah=Breakdown, abu=Tanpa Status), lengkap label lokasi mini di tiap unit card. Auto-rotate per lokasi (pit) setiap **15 detik**, dengan indikator pagination dots. **Reuse penuh** komponen `unitCardStyle.js`, `groupFleetBoard.js`, `slides.js` dari modul fleet-monitoring — BUKAN membangun ulang logic baru. Sumber data: service yang sama dengan `/panel/fleet-monitoring` (Fleet Assignment + Daily Breakdown merge, lihat PRD-FLEETMON-002), difilter ke site/area yang dipilih di site-monitoring.

### 3.6 Kartu baru "Live Alert" (running text / marquee)
Kartu baru berisi **1 baris** teks berjalan (marquee horizontal, font besar ~17px bold italic, border+glow merah) berisi ringkasan kondisi kritis Fleet Status Board saat ini: jumlah & unit breakdown aktif, jumlah & unit standby "no operator", jumlah unit tanpa status — dipisah bullet "•", looping terus-menerus. Konten dihitung otomatis dari data Fleet Status Board yang sama (3.5), BUKAN teks statis/hardcoded. Posisi: di kanan, sejajar tinggi dengan kartu Fleet Status Board (bukan strip penuh di bawah).

### 3.7 Perubahan Backend
- **Endpoint baru**: `GET /public/signage/site-monitoring/fuel-summary` — mengembalikan `{ dispensing_today_liter, stock_total_liter, stock_by_tank: [...] }`.
  - **KOREKSI pasca-audit BA 21 Des 2026** (lihat kartu `t_a08c33ff`): ruang ID site Fuel (`fuel_branches`, FK `fuel_tanks.branch_id` + time-sliced `fuel_tank_branch_history`) **terpisah total** dari `mas_cabangs` yang dipakai filter Area/Penyewa existing site-monitoring. Saat ini `fuel_branches` baru 1 baris (KLD). **Keputusan v1 (PM, non-bisnis/teknis, tidak mengubah scope user-facing)**: endpoint `fuel-summary` v1 **mengabaikan filter Area/Penyewa**, selalu agregat SEMUA cabang Fuel aktif — aman karena hanya 1 cabang Fuel saat ini. AC-13 untuk kartu Solar dikecualikan dari kewajiban filter Area/Penyewa sampai ada pemetaan `fuel_branches`↔`mas_cabangs` (future work, PRD terpisah bila dibutuhkan).
- **Endpoint wrapper publik baru untuk Fleet Status Board (KOREKSI pasca-audit BA)**: `FleetAssignmentService.matrix()`/`.summary()` yang dipakai `/panel/fleet-monitoring` SUDAH menerima parameter filter yang semantiknya identik (`area`, `lokasi_site_id`, `shift_id`, `date_ops`) — TIDAK perlu penyesuaian parameter. TAPI endpoint asli (`/api/operation/fleet-assignment/matrix|summary`) wajib JWT auth, sedangkan `/panel/site-monitoring` adalah halaman publik tanpa login. Backend perlu membuat **endpoint publik tipis baru** `GET /public/signage/site-monitoring/fleet-status` yang memanggil service yang SAMA di server side (controller publik tanpa auth, TANPA logic bisnis baru) — konsisten dengan prinsip "tidak ada logic Fleet Assignment baru", hanya exposure publik setara data HE/DT status lain yang sudah publik di panel ini.
- **Tidak ada DDL/skema database baru** teridentifikasi di scope ini — murni agregasi dari tabel yang sudah ada.

### Non-goals (di luar scope PRD ini)
- Tidak mengubah logika apa pun di panel Production Monitoring atau Fleet Monitoring asli — hanya reuse fungsi/komponen murni yang sudah teruji di sana.
- Tidak mengubah data historis solar/fuel, fleet assignment, atau breakdown.
- Tidak membuat ulang modul Fuel Management dashboard — hanya menambah 1 endpoint publik agregasi baru untuk kebutuhan signage.
- Hook/endpoint PR Status & PO Stock Status TIDAK dihapus dari kode, hanya tidak lagi ditampilkan di panel ini.

## 4. Acceptance Criteria (AC)
| ID | Kriteria | Tes |
|----|----------|-----|
| AC-01 | Kartu MTD, Purchase Request, Purchase Order tidak lagi tampil di `/panel/site-monitoring` | Visual + grep komponen di DOM |
| AC-02 | Kartu "Daily" menampilkan 4 KPI + combo chart bar+2garis dual-axis, 24 slot jam, identik struktur visual slide "Ore per Jam & Akumulasi Harian" Production Monitoring | Screenshot comparison + DOM geometry |
| AC-03 | Kartu "Daily" otomatis berganti dari gaya Ore ke gaya OB setiap 15 detik lalu kembali berulang, tanpa interaksi manual | Timer test, `getComputedStyle`/DOM assert pada 2 titik waktu berjarak 15 detik |
| AC-04 | Slide asli Production Monitoring (Ore & OB) TIDAK mengalami regresi setelah reuse komponen | Regression test manual di `/panel/production-monitoring` |
| AC-05 | Kartu "Equipment & Spare Part" menampilkan 4 donut (HE Status, DT Status, Standby HE Detail, Standby DT Detail) dengan angka total di tengah + legend di kanan sesuai kategori yang ditentukan | Cross-check angka donut vs response API |
| AC-06 | Kartu "Solar Keluar & Stock" menampilkan angka dispensing hari ini & stock total liter, sesuai filter site/area aktif | Cross-check vs query SQL manual pada tabel stock/dispensing |
| AC-07 | Endpoint publik baru `fuel-summary` TIDAK mengekspos field sensitif (harga beli, data supplier, kredensial) — hanya field agregat liter | Recursive key scan response API |
| AC-08 | Kartu "Fleet Status Board" menggantikan Man Power + Daily Attendance, menampilkan unit HE/DT per status dgn neon-glow card identik `/panel/fleet-monitoring`, label lokasi mini per unit | Screenshot comparison 2 panel berdampingan |
| AC-09 | Fleet Status Board auto-rotate per lokasi (pit) setiap 15 detik dengan pagination dots, mengikuti pola `slides.js`/`buildSlides` existing | Timer test + DOM assert pit aktif berubah |
| AC-10 | Kartu "Live Alert" menampilkan 1 baris teks berjalan (marquee) berisi ringkasan breakdown aktif + standby no-operator + unit tanpa status, dihitung otomatis dari data Fleet Status Board yang sama (BUKAN teks hardcoded) | Ubah data sintetis test (tambah 1 breakdown), verifikasi teks ticker ikut berubah |
| AC-11 | Kartu "Live Alert" posisinya di kanan, tinggi sejajar dengan kartu "Fleet Status Board" (bukan strip penuh di bawah semua kartu) | DOM `getBoundingClientRect()` kedua kartu, top & bottom harus sama |
| AC-12 | Seluruh panel tetap tampil penuh 1920×1080 tanpa overflow/scroll pada mode presentasi | `document.documentElement.scrollHeight` ≤ viewport height |
| AC-13 | Filter Area/Penyewa/Reporting Date/Shift existing tetap berfungsi dan ikut memfilter kartu Equipment, Fleet Status Board, Live Alert. **Pengecualian v1**: kartu Solar Keluar & Stock TIDAK ikut filter Area/Penyewa (agregat semua cabang Fuel aktif) karena ruang ID `fuel_branches` terpisah dari `mas_cabangs` — lihat §3.7 | Ganti filter, verifikasi kartu selain Solar re-fetch sesuai filter; Solar tetap tampil agregat semua cabang |
| AC-14 | Tidak ada regresi pada panel Fleet Monitoring asli setelah reuse komponen `unitCardStyle.js`/`groupFleetBoard.js`/`slides.js` | Regression test manual di `/panel/fleet-monitoring` |

## 5. Dependensi & Risiko
- **Dependensi lintas panel**: fitur ini reuse komponen dari Production Monitoring (3.2) dan Fleet Monitoring (3.5) — developer wajib membaca & mengekstrak fungsi murni (bukan copy-paste logic berbeda), agar AC-04 dan AC-14 (no regresi) realistis diuji.
- **Risiko kecil — kolom filter site pada data fuel**: BA perlu konfirmasi apakah tabel `tanks`/dispensing punya kolom cabang_id/site_id yang konsisten dengan filter Area/Penyewa existing di site-monitoring, sebelum BE menulis query endpoint `fuel-summary`.
- **Risiko kecil — filter site pada Fleet Assignment service**: perlu dikonfirmasi apakah service yang dipakai `/panel/fleet-monitoring` sudah menerima parameter filter Area/Penyewa yang sama dengan site-monitoring, atau perlu penyesuaian kecil.
- Tidak ada dependensi ke HRIS atau AkunApp untuk fitur ini.
- Tidak ada perubahan skema DB (DDL) yang teridentifikasi sejauh ini — murni agregasi/reuse data existing.

## 6. Estimasi Pengerjaan
Dasar: scope FE lebih besar dari biasanya (4 kartu diubah/ditambah dalam 1 panel) tapi sebagian besar REUSE komponen matang (Production Monitoring, Fleet Monitoring), bukan membangun ulang dari nol. Kapasitas 2 worker berat bersamaan (1 backend + 1 frontend paralel).

| Tahap | Estimasi kerja aktif | Catatan |
|-------|----------------------|---------|
| BA: konfirmasi kolom filter site pada tabel fuel/tanks + Fleet Assignment filter | 20–30 menit | Read-only, paralel dengan backend mulai |
| Backend: endpoint `fuel-summary` (agregasi stock+dispensing) + cek/tambah parameter filter site di service Fleet Assignment | 1.5–2 jam | Termasuk unit test + AC-07 (no field sensitif) |
| Frontend: hapus 3 kartu lama, ekstrak & reuse komponen chart Production Monitoring utk kartu Daily, bangun kartu Equipment 4-donut, kartu Solar, kartu Fleet Status Board (reuse fleet-monitoring), kartu Live Alert marquee | 4–6 jam | Scope terbesar — 5 kartu berubah/baru dalam 1 panel, reuse signifikan tapi integrasi lintas-modul makan waktu |
| QA independen (AC-01 s/d AC-14, termasuk regression 2 panel sumber) | 1–1.5 jam | Mencakup verifikasi geometri DOM (bukan vision saja, per pengalaman BRKDWN-REFRESH-001) |
| Deploy staging + verifikasi visual PM | 30–45 menit | |
| Buffer revisi visual (pola historis: beberapa ronde kecil per kartu) | 1.5–2.5 jam | Berdasarkan pengalaman mockup — iterasi warna/posisi/font cukup sering terjadi |

**Total waktu kerja aktif:** ±9–13 jam (backend & frontend berjalan paralel; QA menunggu keduanya selesai → fan-in).
**Estimasi elapsed sampai siap direview** (BE+FE paralel lalu QA+deploy berurutan): ±6–8.5 jam kerja aktif + antrean dispatch, BUKAN penjumlahan semua baris di atas secara berurutan.
**Titik mulai:** sejak PRD ini disetujui owner DAN BA konfirmasi kolom filter site selesai.
**Waktu tunggu persetujuan/review owner TIDAK dihitung** dalam estimasi di atas.
**Tingkat keyakinan:** sedang — reuse komponen signifikan menurunkan risiko, tapi integrasi 5 kartu sekaligus dalam 1 panel (termasuk endpoint baru) adalah scope yang cukup besar; buffer revisi visual realistis berdasarkan pola PRD sejenis sebelumnya (BRKDWN-REFRESH-001 perlu 3 ronde bugfix visual pasca-deploy).

## 7. Rencana Eksekusi
1. **BA** (`mkg-ba`, read-only): konfirmasi kolom filter site pada tabel fuel/tanks/dispensing + parameter filter Fleet Assignment service. ~20–30 menit, paralel dengan mulai backend.
2. **Backend** (`mkg-backend`): endpoint `fuel-summary` + penyesuaian filter Fleet Assignment. Mulai setelah BA selesai (atau paralel dgn asumsi sementara, dikoreksi bila BA temuan berbeda). ~1.5–2 jam.
3. **Frontend** (`mkg-frontend`): paralel dengan backend — hapus kartu lama, bangun 4 kartu baru/berubah (mock data dulu bila backend belum selesai, lalu sambung ke endpoint asli). ~4–6 jam.
4. **QA** (`mkg-qa`): fan-in, menunggu BE+FE `done` pada revisi yang sama. AC-01 s/d AC-14. ~1–1.5 jam.
5. **DevOps** (`mkg-devops`): deploy staging pada revisi QA PASS yang sama, smoke test. ~30–45 menit.
6. **PM**: verifikasi visual final + kirim link review ke owner.
**Di luar rencana ini**: perubahan skema DB, migrasi production, dan setiap scope tambahan yang muncul di luar 3.1–3.7 butuh PRD/approval terpisah.

## 8. Pertanyaan Terbuka
- Tidak ada pertanyaan bisnis terbuka saat ini — seluruh keputusan desain sudah dikonfirmasi lewat iterasi mockup (lihat riwayat chat & mockup final v18).
- Nama endpoint final `fuel-summary` dan parameter filter persis akan dikonfirmasi BA/backend saat implementasi dimulai (tidak mengubah scope, hanya detail teknis).

---
**Frasa persetujuan:**
```
Setujui SITEMON-001 versi 1
```

