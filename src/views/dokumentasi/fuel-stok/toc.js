// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Stok Solar", items: [
    { id: "ringkasan-layar", title: "1.1 Isi layar" },
    { id: "ringkasan-bukan", title: "1.2 Yang tidak dilakukan di sini" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Dari mana stok berasal", items: [
    { id: "alur-sumber", title: "3.1 Yang mengubah stok" },
    { id: "alur-koreksi", title: "3.2 Baris kartu stok tidak pernah dihapus" },
    { id: "alur-saldo-awal", title: "3.3 Saldo awal hanya bisa diubah sebelum ada transaksi" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-saldo", title: "4.1 Kartu saldo tangki" },
    { id: "form-filter", title: "4.2 Filter Kartu Stok" },
    { id: "form-saldo-awal", title: "4.3 Mengisi saldo awal tangki" },
    { id: "form-ubah-saldo", title: "4.4 Mengubah saldo awal" },
  ] },
  { id: "entry", title: "Langkah mengisi saldo awal", items: [] },
  { id: "baca", title: "Cara membaca kartu stok", items: [
    { id: "baca-contoh", title: "6.1 Contoh satu hari" },
    { id: "baca-kolom", title: "6.2 Arti tiap kolom" },
    { id: "baca-jenis", title: "6.3 Arti tiap jenis baris" },
  ] },
  { id: "telusur", title: "Menelusuri selisih", items: [
    { id: "telusur-langkah", title: "7.1 Langkahnya" },
    { id: "telusur-pola", title: "7.2 Menebak penyebab dari pola selisih" },
    { id: "telusur-hari", title: "7.3 Saldo kartu stok berbeda dengan stok sistem di Sonding" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Saldo tangki minus" },
    { id: "kasus-2", title: "Kasus 2: Selisih 200 L yang terbawa tiga hari" },
    { id: "kasus-3", title: "Kasus 3: Saldo awal salah dan belum ada transaksi" },
    { id: "kasus-4", title: "Kasus 4: Saldo awal salah dan sudah terkunci" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
