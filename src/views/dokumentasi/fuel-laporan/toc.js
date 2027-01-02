// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Laporan Fuel", items: [
    { id: "ringkasan-pilih", title: "1.1 Mau tahu apa, buka laporan mana" },
    { id: "ringkasan-sumber", title: "1.2 Dari mana angka pemakaian berasal" },
    { id: "ringkasan-bukan", title: "1.3 Yang tidak ada di sini" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "form", title: "Membaca layar Laporan", items: [
    { id: "form-susunan", title: "3.1 Susunan layar" },
    { id: "form-filter", title: "3.2 Filter yang ada di semua tab" },
    { id: "form-jendela", title: "3.3 Hari ini, MTD, YTD, dan Rentang dipilih" },
    { id: "form-hari", title: "3.4 Tanggal memakai hari operasional" },
    { id: "form-abdt", title: "3.5 AB dan DT" },
  ] },
  { id: "isi", title: "Isi tiap laporan", items: [
    { id: "isi-pembelian", title: "4.1 Pembelian" },
    { id: "isi-penerimaan", title: "4.2 Penerimaan" },
    { id: "isi-keluar", title: "4.3 Solar Keluar" },
    { id: "isi-mutasi", title: "4.4 Mutasi Stok" },
    { id: "isi-mitra", title: "4.5 Utang/Piutang Mitra" },
    { id: "isi-efisiensi", title: "4.6 Efisiensi Unit" },
    { id: "isi-pit", title: "4.7 Pemakaian per Pit" },
    { id: "isi-sonding", title: "4.8 Rekonsiliasi Sonding" },
  ] },
  { id: "entry", title: "Langkah membuka dan mengunduh laporan", items: [
    { id: "entry-langkah", title: "5.1 Langkahnya" },
    { id: "entry-berkas", title: "5.2 Excel atau PDF" },
  ] },
  { id: "hitung", title: "Cara menghitung angka turunan", items: [
    { id: "hitung-ab", title: "6.1 Efisiensi alat berat" },
    { id: "hitung-dt", title: "6.2 Efisiensi dump truck" },
    { id: "hitung-pit", title: "6.3 Membagi solar ke pit dan material" },
    { id: "hitung-tempo", title: "6.4 Jatuh tempo PO kredit" },
    { id: "hitung-ok", title: "6.5 Persen OK sonding" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Mencari hari mulai terjadinya selisih stok" },
    { id: "kasus-2", title: "Kasus 2: Excavator terlihat boros karena rentangnya pendek" },
    { id: "kasus-3", title: "Kasus 3: Dua orang mendapat angka Solar Keluar yang berbeda" },
    { id: "kasus-4", title: "Kasus 4: Mencocokkan pinjaman dengan mitra di akhir bulan" },
    { id: "kasus-5", title: "Kasus 5: Dump truck tidak punya nilai efektivitas" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
