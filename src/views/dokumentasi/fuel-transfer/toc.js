// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Transfer Solar", items: [
    { id: "ringkasan-jenis", title: "1.1 Tiga jenis transfer" },
    { id: "ringkasan-bukan", title: "1.2 Yang bukan transfer" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan aturan", items: [
    { id: "alur-catat", title: "3.1 Dari memindahkan sampai stok berubah" },
    { id: "alur-kunci", title: "3.2 Transfer terkunci karena sonding belum diisi" },
    { id: "alur-ubah", title: "3.3 Mengubah dan menghapus" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar transfer" },
    { id: "form-tambah", title: "4.2 Mengisi form transfer" },
    { id: "form-ubah", title: "4.3 Mengubah transfer" },
  ] },
  { id: "entry", title: "Langkah entry", items: [] },
  { id: "stok", title: "Pengaruh ke stok dan utang piutang mitra", items: [
    { id: "stok-tangki", title: "6.1 Stok tangki" },
    { id: "stok-mitra", title: "6.2 Utang dan piutang mitra" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Mengisi tangki lapangan dari tangki utama" },
    { id: "kasus-2", title: "Kasus 2: Meminjamkan solar ke mitra, lalu dikembalikan" },
    { id: "kasus-3", title: "Kasus 3: Salah memilih jenis transfer" },
    { id: "kasus-4", title: "Kasus 4: Memindahkan solar dini hari" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
