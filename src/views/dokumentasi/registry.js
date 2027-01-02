import { Box1, BoxRemove, Buildings2, CalendarTick, ChartSquare, ClipboardTick, Convert, DocumentText, EmptyWallet, GasStation, Routing2, RulerPen, Setting4, TruckFast } from "iconsax-react";

import invoiceMasukanToc from "./invoice-masukan/toc";
import pettyCashExpensesToc from "./petty-cash-expenses/toc";
import sparepartSelisihKirimToc from "./sparepart-selisih-kirim/toc";
import fuelAlurToc from "./fuel-alur/toc";
import fuelMasterToc from "./fuel-master/toc";
import fuelCabangToc from "./fuel-cabang/toc";
import fuelPurchaseOrderToc from "./fuel-purchase-order/toc";
import fuelPenerimaanToc from "./fuel-penerimaan/toc";
import fuelSolarKeluarToc from "./fuel-solar-keluar/toc";
import fuelTransferToc from "./fuel-transfer/toc";
import fuelStokToc from "./fuel-stok/toc";
import fuelSondingToc from "./fuel-sonding/toc";
import fuelOpnameToc from "./fuel-opname/toc";
import fuelTutupBulanToc from "./fuel-tutup-bulan/toc";
import fuelLaporanToc from "./fuel-laporan/toc";

/**
 * Daftar dokumen mkgapp: satu-satunya sumber untuk menu samping, beranda, daftar isi, dan pencarian.
 * Menambah dokumen = tambah satu entri di sini dan di search-index.js + halaman di app/(dokumentasi)/dokumentasi/<slug>.
 * Daftar isi (toc.js) dibuat dari judul di halaman: node scripts/docs-toc.cjs (dijaga test/dokumentasi.test.cjs).
 */
export const DOCS = [
  {
    slug: "invoice-masukan",
    title: "Invoice Masukan",
    menu: "Chasier",
    icon: DocumentText,
    summary: "Mencatat tagihan dari pemasok dan mitra: alur persetujuan, arti setiap field, langkah entry, perhitungan pajak, dan contoh kasus.",
    readers: "staf finance, penyetuju, kasir, dan akuntan",
    scope: "Berlaku untuk PT MKG dan MTK",
    updated: "Desember 2026",
    links: [{ label: "Buka Invoice Masukan", href: "/invoice-eksternal" }],
    sections: invoiceMasukanToc,
  },
  {
    slug: "petty-cash-expenses",
    title: "Petty Cash Expenses",
    menu: "Chasier",
    icon: EmptyWallet,
    summary: "Mencatat pengeluaran kas kecil: alur dari nota sampai jurnal, arti setiap field, langkah entry, aturan saldo kas kecil, jurnal, dan contoh kasus.",
    readers: "kasir, admin keuangan site, dan akuntan",
    scope: "Jurnal untuk PT MKG dan MTK",
    updated: "Desember 2026",
    links: [
      { label: "Buka Petty Cash Expenses", href: "/petty-cash-expenses" },
      { label: "Buka Transfer Bank-Kas", href: "/transfer-bank-kas" },
    ],
    sections: pettyCashExpensesToc,
  },
  {
    slug: "sparepart-selisih-kirim",
    title: "Tutup Selisih Kirim",
    menu: "Warehouse",
    icon: BoxRemove,
    summary: "Menutup sisa barang pembelian (sparepart, material, dan barang PO lain) yang sudah pasti tidak akan sampai: kapan dipakai, alur persetujuan, langkah entry, jurnal, dan contoh kasus.",
    readers: "staf gudang/logistik, penyetuju dari keuangan, dan akuntan",
    scope: "Jurnal untuk PT MKG dan MTK",
    updated: "Desember 2026",
    links: [{ label: "Buka Tutup Selisih Kirim", href: "/tutup-selisih-kirim" }],
    sections: sparepartSelisihKirimToc,
  },
  {
    slug: "fuel-alur",
    title: "Alur Fuel Management",
    menu: "Fuel Management",
    path: "Fuel Management",
    icon: Routing2,
    summary: "Gambaran besar pengelolaan solar: dari persiapan data, pembelian, penerimaan, pemakaian, pengukuran tangki, sampai tutup bulan. Mulai dari sini bila baru memakai Fuel Management.",
    readers: "semua pengguna Fuel Management",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Stok Solar", href: "/fuel-management/stock" }],
    sections: fuelAlurToc,
  },
  {
    slug: "fuel-master",
    title: "Master Fuel",
    menu: "Fuel Management",
    path: "Fuel Management › Master",
    icon: Setting4,
    summary: "Menyiapkan data dasar sebelum transaksi: supplier dan harga, tangki dan tabel ukur, saldo awal, transportir, alamat, mitra, dan fuel rate.",
    readers: "admin fuel dan penanggung jawab data master",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Master", href: "/fuel-management/master" }],
    sections: fuelMasterToc,
  },
  {
    slug: "fuel-cabang",
    title: "Cabang Fuel",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Cabang",
    icon: Buildings2,
    summary: "Memilih cabang kerja, mengatur cabang mana yang boleh dibuka tiap pengguna, dan memindahkan tangki antar cabang.",
    readers: "semua pengguna Fuel Management, terutama admin cabang",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Cabang", href: "/fuel-management/branch" }],
    sections: fuelCabangToc,
  },
  {
    slug: "fuel-purchase-order",
    title: "Purchase Order Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Purchase Order",
    icon: DocumentText,
    summary: "Memesan solar ke supplier: cara mengisi form PO, hitungan harga, pajak, dan ongkos angkut, persetujuan, revisi, sampai cetak PO.",
    readers: "pembuat PO, penyetuju, dan bagian pembelian",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Purchase Order", href: "/fuel-management/purchase-orders" }],
    sections: fuelPurchaseOrderToc,
  },
  {
    slug: "fuel-penerimaan",
    title: "Penerimaan Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Penerimaan",
    icon: TruckFast,
    summary: "Mencatat solar yang datang: sonding sebelum dan sesudah bongkar, selisih dengan surat jalan, verifikasi, dan BAST.",
    readers: "petugas penerima solar, verifikator, dan bagian pembelian",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Penerimaan", href: "/fuel-management/receipts" }],
    sections: fuelPenerimaanToc,
  },
  {
    slug: "fuel-solar-keluar",
    title: "Solar Keluar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Solar Keluar",
    icon: GasStation,
    summary: "Mencatat solar yang diisikan ke unit: scan QR unit, HM/KM, jumlah liter, dan pekerjaan, sampai cetak label QR.",
    readers: "petugas pengisian solar dan admin fuel",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Solar Keluar", href: "/fuel-management/dispensing" }],
    sections: fuelSolarKeluarToc,
  },
  {
    slug: "fuel-transfer",
    title: "Transfer Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Transfer",
    icon: Convert,
    summary: "Memindahkan solar antar tangki, serta mencatat solar yang dipinjamkan ke mitra atau dipinjam dari mitra.",
    readers: "petugas tangki dan admin fuel",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Transfer", href: "/fuel-management/transfers" }],
    sections: fuelTransferToc,
  },
  {
    slug: "fuel-stok",
    title: "Stok Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Stok Solar",
    icon: Box1,
    summary: "Membaca saldo tiap tangki dan kartu stoknya: dari mana setiap liter masuk, ke mana keluar, dan kenapa ada baris koreksi.",
    readers: "petugas tangki, admin fuel, dan pengawas",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Stok Solar", href: "/fuel-management/stock" }],
    sections: fuelStokToc,
  },
  {
    slug: "fuel-sonding",
    title: "Sonding Tutup",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Sonding Tutup",
    icon: RulerPen,
    summary: "Mengukur isi tangki setiap tutup hari operasional, membandingkannya dengan stok sistem, dan membuka kunci transaksi hari berikutnya.",
    readers: "petugas sonding, petugas tangki, dan pengawas",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Sonding Tutup", href: "/fuel-management/soundings" }, { label: "Buka form sonding", href: "/fuel-management/soundings/new" }],
    sections: fuelSondingToc,
  },
  {
    slug: "fuel-opname",
    title: "Opname Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Opname Solar",
    icon: ClipboardTick,
    summary: "Menyamakan stok di sistem dengan isi tangki yang sebenarnya lewat pengajuan dan persetujuan.",
    readers: "pengaju opname, penyetuju, dan akuntan",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Opname Solar", href: "/fuel-management/opnames" }],
    sections: fuelOpnameToc,
  },
  {
    slug: "fuel-tutup-bulan",
    title: "Tutup Bulan Solar",
    menu: "Fuel Management",
    path: "Fuel Management › Transaksi › Tutup Bulan Solar",
    icon: CalendarTick,
    summary: "Mengunci transaksi solar satu bulan setelah semua pemeriksaan lulus, dan membukanya kembali bila ada koreksi.",
    readers: "admin fuel, penyetuju, dan akuntan",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Tutup Bulan Solar", href: "/fuel-management/period-close" }],
    sections: fuelTutupBulanToc,
  },
  {
    slug: "fuel-laporan",
    title: "Laporan Fuel",
    menu: "Fuel Management",
    path: "Fuel Management › Laporan",
    icon: ChartSquare,
    summary: "Memilih laporan yang tepat, mengisi filternya, membaca kolomnya, dan mengunduh hasilnya.",
    readers: "pengawas, manajemen, dan akuntan",
    scope: "Berlaku untuk semua cabang fuel",
    updated: "Januari 2027",
    links: [{ label: "Buka Laporan", href: "/fuel-management/reports" }],
    sections: fuelLaporanToc,
  },
];

export const DOCS_HOME = "/dokumentasi";
export const docHref = (slug, id) => `${DOCS_HOME}/${slug}${id ? `#${id}` : ""}`;
export const findDoc = (slug) => DOCS.find((d) => d.slug === slug) || null;
export const docFromPath = (pathname) => DOCS.find((d) => pathname === docHref(d.slug)) || null;

/** Dokumen dikelompokkan per menu aplikasi, urutan mengikuti DOCS. */
export const DOC_GROUPS = DOCS.reduce((groups, doc) => {
  const group = groups.find((g) => g.menu === doc.menu);
  if (group) group.docs.push(doc);
  else groups.push({ menu: doc.menu, docs: [doc] });
  return groups;
}, []);

export function docNeighbors(slug) {
  const i = DOCS.findIndex((d) => d.slug === slug);
  return { prev: DOCS[i - 1] || null, next: DOCS[i + 1] || null };
}
