# PRD SIGNAGE-VIEWMODE-001 v1 — Tombol Pilihan Tampilan (TV/Desktop/Mobile) untuk Panel Signage

**Tanggal:** 21 Des 2026 WITA · **Diajukan oleh:** mkg-pm · **Owner:** Eko Januarto (Kensie)
**Status:** Menunggu persetujuan owner
**Repo:** mkgapp-fe (`/www/wwwroot/stagging.dev/nextjs`, branch `PakdeStaging`) — FE only, tidak ada perubahan backend.

## 1. Masalah / Tujuan
Browser "TV Bro" pada Google TV sering melaporkan ukuran viewport kecil (seperti HP) ke website, padahal fisik layarnya besar (TV). Akibatnya seluruh panel signage (`/panel/*`) yang memakai breakpoint responsif MUI (`useMediaQuery(theme.breakpoints.down(...))`) otomatis beralih ke tata letak mobile saat dibuka di TV — rusak secara visual untuk kebutuhan signage/kiosk. Owner ingin tombol manual untuk memaksa mode tampilan (TV / Desktop / Mobile), mengabaikan deteksi otomatis browser.

## 2. Kondisi Saat Ini (hasil audit kode, read-only)
- Seluruh panel signage ada di bawah route group `(signageboard)/panel/*`, dibungkus 1 layout bersama: `src/app/(signageboard)/layout.js` → `src/layout/SignagesLayout/index.js` (saat ini sangat sederhana, hanya loader menu, TIDAK ada logic device/viewport).
- **14 halaman panel** di bawah `/panel/*`: `breakdown`, `breakdown-today`, `driver-productivity`, `fleet-monitoring`, `kehadiran-karyawan`, `mining-dashboard`, `operator-driver-monitoring`, `production-monitoring`, `produksi-pit-cycle-time-monitoring`, `purchasing-request`, `site-monitoring`, `sparepart-used`, `timesheet`, `work-order`.
- Minimal 9 file view signage memakai `useMediaQuery(theme.breakpoints.down('sm'|'md'))` untuk switch ke tata letak mobile (`timesheet`, `work-order`, `attendance`, `purchasing-request`, dll — ditemukan via grep `useMediaQuery|isMobile` di `src/views/signages/`). Breakpoint ini bereaksi ke `window.innerWidth`/`matchMedia` ASLI yang dilaporkan browser, bukan resolusi fisik layar — inilah akar masalah.
- Panel yang sudah punya "mode presentasi" (mis. `site-monitoring`, `production-monitoring`) memakai **prop boolean manual `presentation`** (toggle Start/Stop existing) untuk ukuran font/layout slide — ini MEKANISME TERPISAH dari masalah breakpoint mobile, TIDAK bentrok dengan fitur baru ini, dan tidak perlu diubah.
- Tidak ada mekanisme "paksa viewport" apa pun saat ini di codebase.

## 3. Keputusan Desain (dikonfirmasi owner 21 Des 2026)
1. **Cakupan**: berlaku untuk SEMUA panel signage (`/panel/*`), bukan hanya satu panel — dibangun sebagai 1 komponen reusable.
2. **Posisi tombol**: di header filter bar tiap panel, sejajar dengan filter Area/Penyewa/Date/Shift/tombol Start yang sudah ada (bukan floating terpisah).
3. **Persistensi**: pilihan tersimpan otomatis di perangkat (localStorage) — TV tidak perlu pilih ulang setiap kali halaman di-refresh/reload.
4. **Default**: **TV** (bukan auto-deteksi) — karena halaman ini memang dibuat untuk signage/TV sebagai kasus utama.

## 4. Pendekatan Teknis
Daripada merefactor setiap komponen yang memakai `useMediaQuery` satu per satu (berisiko tinggi, puluhan titik di banyak file), solusi dipilih di level **viewport simulation**: mengatur ulang tag `<meta name="viewport">` secara dinamis sesuai mode yang dipilih. Browser (termasuk TV Bro) menghitung breakpoint CSS/`matchMedia` berdasarkan viewport yang DIKLAIM oleh meta tag ini, bukan resolusi fisik layar — jadi dengan memaksa `content="width=1920"` untuk mode TV, SEMUA komponen existing yang sudah pakai breakpoint MUI otomatis ikut menganggap layar besar, TANPA perlu disentuh satu-per-satu.

- **TV**: `width=1920` (match resolusi target signage 1920×1080 yang sudah dipakai mode presentasi existing).
- **Desktop**: `width=1440` (ambang breakpoint `md` MUI standar, ≥900px, representatif monitor desktop umum).
- **Mobile**: `width=390` (lebar iPhone umum, memicu breakpoint `xs`/`sm` seperti perilaku browser HP asli).

Implementasi:
1. `ViewModeProvider` (context) dipasang 1 kali di `SignagesLayout` (membungkus SEMUA `/panel/*` otomatis) — baca localStorage key `signageViewMode` (`'tv' | 'desktop' | 'mobile'`, default `'tv'` bila kosong/invalid), lalu set/update elemen `<meta name="viewport">` di `<head>` sesuai mode terpilih setiap kali berubah.
2. `ViewModeSwitcher` (komponen UI reusable, 3 tombol/segmented control: TV/Desktop/Mobile) — dipasang MANUAL di header filter bar tiap 14 halaman panel (karena tiap panel punya markup filter bar sendiri-sendiri, bukan 1 lokasi terpusat). Saat diklik, update context + localStorage + meta tag.
3. Tidak ada perubahan pada logic breakpoint/komponen existing manapun — perubahan hanya di infrastruktur viewport, pure additive.

## 5. Lingkup (Scope)
1. Buat `ViewModeProvider` + hook `useViewMode()` — baru, ditaruh di `src/layout/SignagesLayout/` atau `src/contexts/` (ikuti pola existing proyek).
2. Pasang `ViewModeProvider` di `SignagesLayout/index.js` (1 file, membungkus seluruh `/panel/*` otomatis via route group existing).
3. Buat komponen `ViewModeSwitcher` — baru, reusable, styling konsisten dark-panel (ikuti pola tombol filter existing tiap panel, bukan desain baru).
4. Sisipkan `<ViewModeSwitcher />` ke header filter bar **ke-14 halaman panel** yang terdaftar di §2 (sejajar filter Area/Penyewa/Date/Shift/Start existing tiap panel — posisi persis menyesuaikan markup masing-masing, TIDAK harus identik pixel-pixel karena tiap panel punya filter bar beda-beda).
5. Persistensi localStorage (`signageViewMode`), default `'tv'`.

### Non-goals (di luar scope PRD ini)
- Tidak mengubah logic breakpoint/komponen responsif existing manapun (hanya infrastruktur viewport baru di sekelilingnya).
- Tidak mengubah mode presentasi existing (`presentation` prop toggle Start/Stop) — tetap jalan seperti biasa, independen dari fitur ini.
- Tidak ada perubahan backend/API.
- Tidak menambah halaman/panel baru.

## 6. Acceptance Criteria (AC)
| ID | Kriteria | Tes |
|----|----------|-----|
| AC-01 | Tombol/segmented control 3 pilihan (TV/Desktop/Mobile) tampil di header filter bar pada SEMUA 14 halaman panel `/panel/*` | Visual check tiap halaman |
| AC-02 | Memilih "TV" memaksa `<meta name="viewport">` jadi `width=1920`, breakpoint MUI pada halaman itu konsisten berperilaku seperti layar besar (`md`+ aktif) terlepas dari ukuran window asli browser | DOM assert `document.querySelector('meta[name="viewport"]').content` + `window.matchMedia('(min-width:900px)').matches` |
| AC-03 | Memilih "Desktop" memaksa `width=1440`, breakpoint `md` aktif | Sama seperti AC-02 dgn nilai 1440 |
| AC-04 | Memilih "Mobile" memaksa `width=390`, breakpoint `xs`/`sm` aktif (komponen yang punya cabang `isMobile` menampilkan versi mobile-nya) | DOM assert + screenshot salah satu panel (mis. `/panel/timesheet` yang sudah punya cabang isMobile) menampilkan versi mobile |
| AC-05 | Pilihan tersimpan di localStorage key `signageViewMode`, bertahan setelah reload halaman (F5) tanpa perlu pilih ulang | Reload, assert pilihan tetap sama |
| AC-06 | Default pertama kali dibuka (localStorage kosong/belum pernah diset) adalah **TV**, bukan auto-deteksi | Clear localStorage, buka halaman, assert mode = tv |
| AC-07 | Mengganti mode pada satu panel TIDAK memengaruhi mode presentasi (Start/Stop slide) yang sudah ada di panel yang punya fitur itu (site-monitoring, production-monitoring, dst) — keduanya independen | Toggle presentation mode, ganti view mode, pastikan slide tidak reset/rusak |
| AC-08 | Tidak ada regresi tampilan desktop normal (mode default lama) pada semua 14 panel setelah perubahan — screenshot before/after sama | Regression test visual tiap panel |
| AC-09 | Perubahan ini TIDAK memengaruhi halaman non-signage (dashboard biasa di luar `/panel/*`) — `ViewModeProvider` hanya aktif di `SignagesLayout` | Spot check 1 halaman dashboard biasa tidak berubah |

## 7. Dependensi & Risiko
- **Risiko kecil — dukungan meta-viewport dinamis di TV Bro**: sebagian besar browser Android WebView (termasuk TV Bro) menghormati perubahan `<meta name="viewport">` secara runtime, tapi belum 100% dipastikan untuk versi TV Bro spesifik yang dipakai owner. Mitigasi: AC-02 diuji juga dengan DOM assert `matchMedia`, bukan hanya asumsi; jika browser TV tertentu ternyata tidak patuh, perlu fallback (CSS `zoom`/`transform: scale()`) — dilaporkan terpisah bila ditemukan saat QA di perangkat TV asli (PM TIDAK punya akses browser TV fisik, QA berbasis emulasi viewport di browser desktop/DevTools).
- **Risiko kecil — 14 halaman berarti 14 titik sisip kode**: walau mekanismenya sederhana (1 komponen, impor saja), tetap ada 14 file yang disentuh untuk menyisipkan `<ViewModeSwitcher />` — potensi variasi kecil di layout tiap panel yang perlu penyesuaian per file.
- Tidak ada dependensi ke HRIS/AkunApp. Tidak ada perubahan skema DB. FE-only.

## 8. Estimasi Pengerjaan
Dasar: fitur FE-only, mekanisme inti sederhana (1 context + 1 komponen), tapi perlu disisipkan manual ke 14 halaman panel.

| Tahap | Estimasi kerja aktif | Catatan |
|-------|----------------------|---------|
| Frontend: `ViewModeProvider`/`useViewMode` + `ViewModeSwitcher` + pasang di `SignagesLayout` | 1–1.5 jam | Inti mekanisme |
| Frontend: sisipkan switcher ke 14 halaman panel + penyesuaian kecil per filter bar | 2–3 jam | Mekanis tapi 14 titik, perlu baca tiap filter bar |
| QA independen (AC-01 s/d AC-09, termasuk regression visual 14 panel) | 1–1.5 jam | Emulasi viewport di DevTools (bukan device TV fisik) |
| Deploy staging + verifikasi visual PM | 20–30 menit | |
| Buffer revisi kecil (posisi tombol per panel, dsb) | 45 menit–1 jam | |

**Total waktu kerja aktif:** ±5.5–7.5 jam.
**Estimasi elapsed sampai siap direview:** ±4.5–6.5 jam kerja aktif + antrean dispatch (FE→QA→deploy berurutan, tidak ada paralelisasi BE karena FE-only).
**Titik mulai:** sejak PRD ini disetujui owner.
**Waktu tunggu persetujuan/review owner TIDAK dihitung** dalam estimasi di atas.
**Tingkat keyakinan:** sedang — mekanisme inti sederhana & teruji secara konsep (viewport-meta override adalah teknik umum), tapi verifikasi akhir di TV fisik sungguhan belum bisa dilakukan tim (hanya emulasi viewport); ada risiko kecil perlu 1 ronde revisi fallback jika TV Bro ternyata tidak patuh meta-viewport dinamis.

## 9. Rencana Eksekusi
1. **Frontend** (`mkg-frontend`): bangun `ViewModeProvider`+`ViewModeSwitcher`, pasang di `SignagesLayout`, sisipkan ke 14 halaman panel. ~3–4.5 jam.
2. **QA** (`mkg-qa`): verifikasi AC-01 s/d AC-09 via emulasi viewport (DevTools device toolbar/`matchMedia` override), regression visual 14 panel. ~1–1.5 jam.
3. **DevOps** (`mkg-devops`): deploy staging pada revisi QA PASS, smoke test. ~20–30 menit.
4. **PM**: verifikasi visual + **minta owner uji langsung di TV Bro fisik** sebagai validasi akhir (karena tim tidak punya akses device TV) — ini di luar kemampuan tim untuk self-verify, perlu konfirmasi owner pasca-deploy.
**Di luar rencana ini**: fallback CSS scale/zoom jika meta-viewport ternyata tidak cukup di TV Bro versi tertentu — akan dilaporkan sebagai temuan terpisah bila terjadi, bukan diasumsikan sejak awal.

## 10. Pertanyaan Terbuka
- Tidak ada — 4 keputusan desain (cakupan, posisi, persistensi, default) sudah dikonfirmasi owner 21 Des 2026 via clarify.
- **Catatan penting**: validasi akhir "benar-benar tampil benar di TV Bro fisik" baru bisa dipastikan setelah owner mencoba sendiri di perangkat TV-nya pasca-deploy — tim hanya bisa verifikasi via emulasi viewport browser desktop.

---
**Frasa persetujuan:**
```
Setujui SIGNAGE-VIEWMODE-001 versi 1
```

