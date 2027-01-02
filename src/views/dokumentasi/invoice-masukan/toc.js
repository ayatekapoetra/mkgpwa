// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Invoice Masukan", items: [
    { id: "ringkasan-jenis", title: "1.1 Jenis invoice" },
    { id: "ringkasan-beda", title: "1.2 Perbedaan utama Purchase Order dan jenis mitra" },
    { id: "ringkasan-jenis-mitra", title: "1.3 Perbedaan Sewa Dump Truck, Sewa Alat Berat, Sewa Kendaraan, dan Hutang Lain-lain" },
    { id: "ringkasan-pd", title: "1.4 Jenis Pengajuan Dana (PD metode Kredit)" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur bisnis", items: [
    { id: "alur-status", title: "3.1 Status invoice" },
    { id: "alur-setuju", title: "3.2 Apa yang terjadi saat invoice disetujui" },
    { id: "alur-batal", title: "3.3 Membatalkan invoice yang sudah disetujui" },
    { id: "alur-ujung", title: "3.4 Gambaran ujung ke ujung" },
  ] },
  { id: "form", title: "Keterangan form", items: [
    { id: "form-umum", title: "4.1 Jenis invoice (semua jenis)" },
    { id: "form-po", title: "4.2 Jenis Purchase Order" },
    { id: "form-mitra", title: "4.3 Jenis Sewa dan Hutang Lain-lain (mitra)" },
    { id: "form-pajak", title: "4.4 Bagian pajak" },
    { id: "form-lampiran", title: "4.5 Lampiran" },
    { id: "form-pd", title: "4.6 Jenis Pengajuan Dana" },
  ] },
  { id: "entry", title: "Cara entry data", items: [
    { id: "entry-po", title: "5.1 Invoice pembelian dari pemasok (PO)" },
    { id: "entry-mitra", title: "5.2 Invoice sewa unit dari mitra" },
    { id: "entry-setuju", title: "5.3 Memeriksa dan menyetujui" },
    { id: "entry-pajak", title: "5.4 Faktur pajak yang datang belakangan" },
    { id: "entry-batal", title: "5.5 Mengubah atau membatalkan" },
  ] },
  { id: "hitung", title: "Perhitungan dan akun", items: [
    { id: "hitung-rumus", title: "6.1 Rumus" },
    { id: "hitung-pajak", title: "6.2 Tarif pajak" },
    { id: "hitung-akun-po", title: "6.3 Akun hutang faktur PO (kategori pemasok)" },
    { id: "hitung-akun-mitra", title: "6.4 Jurnal invoice mitra" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Invoice pemasok sesuai PO" },
    { id: "kasus-2", title: "Kasus 2: Harga di invoice beda dengan PO" },
    { id: "kasus-3", title: "Kasus 3: Pemasok hanya menagih sebagian item" },
    { id: "kasus-4", title: "Kasus 4: Sewa dump truck dengan PPh 23" },
    { id: "kasus-5", title: "Kasus 5: Faktur pajak belum diterima" },
    { id: "kasus-6", title: "Kasus 6: Sewa gudang dari perorangan, PPh 4(2)" },
    { id: "kasus-7", title: "Kasus 7: Invoice dikembalikan, lalu invoice dobel ditolak" },
    { id: "kasus-8", title: "Kasus 8: Membatalkan invoice yang sudah disetujui" },
    { id: "kasus-9", title: "Kasus 9: Invoice pemasok atas Pengajuan Dana kredit" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan yang sering muncul", items: [] },
];

export default toc;
