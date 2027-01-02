// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Opname Solar", items: [
    { id: "ringkasan-beda", title: "1.1 Bedanya dengan Sonding Tutup" },
    { id: "ringkasan-kapan", title: "1.2 Kapan dipakai dan kapan tidak" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-orang", title: "3.1 Siapa bergantian dengan siapa" },
    { id: "alur-status", title: "3.2 Arti status" },
    { id: "alur-syarat", title: "3.3 Syarat supaya bisa disetujui" },
    { id: "alur-ulang", title: "3.4 Kenapa diminta memeriksa atau mengajukan ulang" },
    { id: "alur-batal", title: "3.5 Membatalkan opname yang sudah disetujui" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar opname" },
    { id: "form-ajukan", title: "4.2 Mengajukan opname" },
    { id: "form-periksa", title: "4.3 Memeriksa dan menyetujui" },
    { id: "form-tolak", title: "4.4 Menolak opname" },
    { id: "form-batal", title: "4.5 Membatalkan opname" },
  ] },
  { id: "entry", title: "Langkah entry", items: [
    { id: "entry-pengaju", title: "5.1 Pengaju" },
    { id: "entry-penyetuju", title: "5.2 Penyetuju" },
  ] },
  { id: "stok", title: "Pengaruh ke stok dan transaksi", items: [
    { id: "stok-sesuai", title: "6.1 Penyesuaian stok" },
    { id: "stok-sekarang", title: "6.2 Stok sekarang ikut bergeser" },
    { id: "stok-kunci", title: "6.3 Yang terkunci setelah disetujui" },
    { id: "stok-akuntansi", title: "6.4 Hubungannya dengan tutup bulan dan akuntansi" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Opname akhir bulan untuk dua tangki" },
    { id: "kasus-2", title: "Kasus 2: Stok berubah saat opname masih menunggu" },
    { id: "kasus-3", title: "Kasus 3: Salah ketik sonding ketahuan saat diperiksa" },
    { id: "kasus-4", title: "Kasus 4: Transaksi tertinggal setelah opname disetujui" },
    { id: "kasus-5", title: "Kasus 5: Tidak bisa disetujui karena penerimaan belum diverifikasi" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
