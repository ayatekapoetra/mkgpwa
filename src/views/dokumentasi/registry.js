import { BoxRemove, DocumentText, EmptyWallet } from "iconsax-react";

/**
 * Daftar dokumen mkgapp: satu-satunya sumber untuk menu samping, beranda, daftar isi, dan pencarian.
 * Menambah dokumen = tambah satu entri di sini + halaman di app/(dokumentasi)/dokumentasi/<slug>.
 * Judul bagian harus sama dengan DocSection/SubTitle/CaseCard di views/dokumentasi/<slug>
 * (dijaga test/dokumentasi.test.cjs).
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
    sections: [
      {
        id: "ringkasan", title: "Apa itu Invoice Masukan", items: [
          { id: "ringkasan-jenis", title: "1.1 Jenis invoice" },
          { id: "ringkasan-beda", title: "1.2 Perbedaan utama Purchase Order dan jenis mitra" },
          { id: "ringkasan-jenis-mitra", title: "1.3 Perbedaan Sewa Dump Truck, Sewa Alat Berat, Sewa Kendaraan, dan Hutang Lain-lain" },
          { id: "ringkasan-pd", title: "1.4 Jenis Pengajuan Dana (PD metode Kredit)" },
        ]
      },
      { id: "peran", title: "Siapa melakukan apa", items: [] },
      {
        id: "alur", title: "Alur bisnis", items: [
          { id: "alur-status", title: "3.1 Status invoice" },
          { id: "alur-setuju", title: "3.2 Apa yang terjadi saat invoice disetujui" },
          { id: "alur-batal", title: "3.3 Membatalkan invoice yang sudah disetujui" },
          { id: "alur-ujung", title: "3.4 Gambaran ujung ke ujung" },
        ]
      },
      {
        id: "form", title: "Keterangan form", items: [
          { id: "form-umum", title: "4.1 Jenis invoice (semua jenis)" },
          { id: "form-po", title: "4.2 Jenis Purchase Order" },
          { id: "form-mitra", title: "4.3 Jenis Sewa dan Hutang Lain-lain (mitra)" },
          { id: "form-pajak", title: "4.4 Bagian pajak" },
          { id: "form-lampiran", title: "4.5 Lampiran" },
          { id: "form-pd", title: "4.6 Jenis Pengajuan Dana" },
        ]
      },
      {
        id: "entry", title: "Cara entry data", items: [
          { id: "entry-po", title: "5.1 Invoice pembelian dari pemasok (PO)" },
          { id: "entry-mitra", title: "5.2 Invoice sewa unit dari mitra" },
          { id: "entry-setuju", title: "5.3 Memeriksa dan menyetujui" },
          { id: "entry-pajak", title: "5.4 Faktur pajak yang datang belakangan" },
          { id: "entry-batal", title: "5.5 Mengubah atau membatalkan" },
        ]
      },
      {
        id: "hitung", title: "Perhitungan dan akun", items: [
          { id: "hitung-rumus", title: "6.1 Rumus" },
          { id: "hitung-pajak", title: "6.2 Tarif pajak" },
          { id: "hitung-akun-po", title: "6.3 Akun hutang faktur PO (kategori pemasok)" },
          { id: "hitung-akun-mitra", title: "6.4 Jurnal invoice mitra" },
        ]
      },
      {
        id: "kasus", title: "Contoh kasus", items: [
          { id: "kasus-1", title: "Kasus 1: Invoice pemasok sesuai PO" },
          { id: "kasus-2", title: "Kasus 2: Harga di invoice beda dengan PO" },
          { id: "kasus-3", title: "Kasus 3: Pemasok hanya menagih sebagian item" },
          { id: "kasus-4", title: "Kasus 4: Sewa dump truck dengan PPh 23" },
          { id: "kasus-5", title: "Kasus 5: Faktur pajak belum diterima" },
          { id: "kasus-6", title: "Kasus 6: Sewa gudang dari perorangan, PPh 4(2)" },
          { id: "kasus-7", title: "Kasus 7: Invoice dikembalikan, lalu invoice dobel ditolak" },
          { id: "kasus-8", title: "Kasus 8: Membatalkan invoice yang sudah disetujui" },
          { id: "kasus-9", title: "Kasus 9: Invoice pemasok atas Pengajuan Dana kredit" },
        ]
      },
      { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
      { id: "faq", title: "Pertanyaan yang sering muncul", items: [] },
    ],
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
    sections: [
      {
        id: "ringkasan", title: "Apa itu Petty Cash Expenses", items: [
          { id: "ringkasan-posisi", title: "1.1 Posisi dalam siklus kas kecil" },
          { id: "ringkasan-hasil", title: "1.2 Yang terjadi saat diajukan" },
        ]
      },
      { id: "peran", title: "Siapa melakukan apa", items: [] },
      {
        id: "alur", title: "Alur dan status", items: [
          { id: "alur-status", title: "3.1 Status dokumen" },
          { id: "alur-akuntansi", title: "3.2 Status di akuntansi" },
          { id: "alur-batal", title: "3.3 Membatalkan dokumen yang sudah Diajukan" },
        ]
      },
      {
        id: "form", title: "Keterangan layar", items: [
          { id: "form-daftar", title: "4.1 Daftar" },
          { id: "form-buat", title: "4.2 Form buat / ubah draf" },
          { id: "form-detail", title: "4.3 Detail dokumen" },
        ]
      },
      { id: "entry", title: "Cara entry data", items: [] },
      {
        id: "saldo", title: "Saldo kas kecil", items: [
          { id: "saldo-sumber", title: "6.1 Sumber saldo" },
          { id: "saldo-aturan", title: "6.2 Aturan pemeriksaan" },
          { id: "saldo-kurang", title: "6.3 Bila saldo kurang" },
        ]
      },
      {
        id: "jurnal", title: "Perhitungan dan jurnal", items: [
          { id: "jurnal-hitung", title: "7.1 Perhitungan" },
          { id: "jurnal-bentuk", title: "7.2 Jurnal di mkgkeu" },
          { id: "jurnal-batal", title: "7.3 Saat dibatalkan" },
        ]
      },
      {
        id: "kasus", title: "Contoh kasus", items: [
          { id: "kasus-1", title: "Kasus 1: Belanja konsumsi dan ATK dalam satu nota" },
          { id: "kasus-2", title: "Kasus 2: Saldo kas kecil tidak cukup" },
          { id: "kasus-3", title: "Kasus 3: Dua pengajuan berturut-turut" },
          { id: "kasus-4", title: "Kasus 4: Salah nominal setelah diajukan" },
        ]
      },
      { id: "error", title: "Pesan error", items: [] },
      { id: "faq", title: "Pertanyaan umum", items: [] },
    ],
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
    sections: [
      {
        id: "ringkasan", title: "Apa itu Tutup Selisih Kirim", items: [
          { id: "ringkasan-kenapa", title: "1.1 Kenapa perlu ditutup" },
          { id: "ringkasan-tahap", title: "1.2 Dua jenis selisih (Tahap)" },
          { id: "ringkasan-disposisi", title: "1.3 Disposisi: siapa menanggung kerugian" },
          { id: "ringkasan-mode", title: "1.4 PO cara lama dan PO cara baru" },
        ]
      },
      { id: "peran", title: "Siapa melakukan apa", items: [] },
      {
        id: "alur", title: "Alur dan status", items: [
          { id: "alur-status", title: "3.1 Status dokumen" },
          { id: "alur-setuju", title: "3.2 Apa yang terjadi saat disetujui" },
          { id: "alur-tidak-berubah", title: "3.3 Yang tidak berubah" },
          { id: "alur-ujung", title: "3.4 Gambaran ujung ke ujung" },
        ]
      },
      {
        id: "form", title: "Keterangan layar", items: [
          { id: "form-daftar", title: "4.1 Daftar dokumen" },
          { id: "form-buat", title: "4.2 Form Buat Tutup Selisih Kirim" },
          { id: "form-detail", title: "4.3 Jendela detail" },
        ]
      },
      {
        id: "entry", title: "Cara entry data", items: [
          { id: "entry-siapkan", title: "5.1 Sebelum membuat dokumen" },
          { id: "entry-buat", title: "5.2 Pembuat (gudang/logistik)" },
          { id: "entry-setuju", title: "5.3 Penyetuju (keuangan/akunting)" },
          { id: "entry-akuntan", title: "5.4 Akuntan (mkgkeu)" },
        ]
      },
      {
        id: "akuntansi", title: "Perhitungan dan jurnal", items: [
          { id: "akuntansi-nilai", title: "6.1 Nilai DPP per item" },
          { id: "akuntansi-jurnal", title: "6.2 Jurnal per disposisi" },
          { id: "akuntansi-tanggal", title: "6.3 Tanggal jurnal" },
          { id: "akuntansi-urutan", title: "6.4 Urutan dengan jurnal DO" },
        ]
      },
      {
        id: "kasus", title: "Contoh kasus", items: [
          { id: "kasus-1", title: "Kasus 1: Ban hilang di perjalanan, klaim ke ekspedisi" },
          { id: "kasus-2", title: "Kasus 2: Sisa DO tidak jadi dikirim pemasok" },
          { id: "kasus-3", title: "Kasus 3: Semen rusak, tidak ada pihak yang bisa ditagih" },
          { id: "kasus-4", title: "Kasus 4: Ditolak karena disposisi salah" },
        ]
      },
      { id: "error", title: "Pesan error", items: [] },
      { id: "faq", title: "Pertanyaan umum", items: [] },
    ],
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
