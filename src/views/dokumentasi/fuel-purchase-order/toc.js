// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Purchase Order Solar", items: [
    { id: "ringkasan-guna", title: "1.1 Kapan dipakai" },
    { id: "ringkasan-bukan", title: "1.2 Yang bukan PO Solar" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-orang", title: "3.1 Dari membuat PO sampai siap diterima" },
    { id: "alur-status", title: "3.2 Status PO" },
    { id: "alur-nomor", title: "3.3 Nomor PO" },
    { id: "alur-revisi", title: "3.4 Mengubah PO yang sudah disetujui" },
    { id: "alur-terima", title: "3.5 Status terima dan Tutup PO" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar PO" },
    { id: "form-buat", title: "4.2 Membuat PO" },
    { id: "form-timpa", title: "4.3 Kapan harga boleh ditimpa" },
    { id: "form-edit", title: "4.4 Mengubah draft atau PO yang ditolak" },
    { id: "form-revisi", title: "4.5 Mengajukan revisi" },
    { id: "form-lampiran", title: "4.6 Aturan lampiran" },
    { id: "form-rincian", title: "4.7 Rincian PO" },
    { id: "form-tolak", title: "4.8 Menolak PO atau revisi" },
    { id: "form-tutup", title: "4.9 Menutup PO" },
    { id: "form-pdf", title: "4.10 Mencetak PO" },
  ] },
  { id: "entry", title: "Langkah entry", items: [
    { id: "entry-buat", title: "5.1 Untuk pembuat PO" },
    { id: "entry-setuju", title: "5.2 Untuk penyetuju" },
  ] },
  { id: "hitung", title: "Cara harga dihitung", items: [
    { id: "hitung-komponen", title: "6.1 Komponen harga per liter" },
    { id: "hitung-contoh", title: "6.2 Contoh hitungan" },
    { id: "hitung-istilah", title: "6.3 Nama yang berbeda untuk angka yang sama" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Pesanan biasa memakai harga periode" },
    { id: "kasus-2", title: "Kasus 2: Harga supplier berbeda dari harga periode" },
    { id: "kasus-3", title: "Kasus 3: Jumlah pesanan naik setelah PO disetujui" },
    { id: "kasus-4", title: "Kasus 4: Revisi harga ditolak" },
    { id: "kasus-5", title: "Kasus 5: Sisa pesanan tidak dikirim lagi" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
