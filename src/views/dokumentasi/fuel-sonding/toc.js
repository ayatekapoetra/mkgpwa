// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Sonding Tutup", items: [
    { id: "ringkasan-guna", title: "1.1 Kenapa diukur setiap hari" },
    { id: "ringkasan-bukan", title: "1.2 Yang bukan Sonding Tutup" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-harian", title: "3.1 Dari mengukur sampai kunci terbuka" },
    { id: "alur-waktu", title: "3.2 Kapan sonding satu hari bisa diisi" },
    { id: "alur-status", title: "3.3 Arti status" },
    { id: "alur-kunci", title: "3.4 Kunci transaksi hari berikutnya" },
    { id: "alur-ubah", title: "3.5 Kapan sonding masih bisa diubah" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Tab Sonding: keadaan satu hari" },
    { id: "form-input", title: "4.2 Mengisi semua tangki sekaligus" },
    { id: "form-gagal", title: "4.3 Bila sebagian tangki gagal disimpan" },
    { id: "form-harian", title: "4.4 Mengisi satu tangki dari daftar" },
    { id: "form-ubah", title: "4.5 Mengubah sonding" },
    { id: "form-rincian", title: "4.6 Rincian satu sonding" },
    { id: "form-rekap", title: "4.7 Tab Rekap: beberapa hari sekaligus" },
    { id: "form-pengaturan", title: "4.8 Pengaturan Sonding" },
  ] },
  { id: "entry", title: "Langkah entry", items: [] },
  { id: "hitung", title: "Cara sistem menghitung", items: [
    { id: "hitung-liter", title: "6.1 Dari cm menjadi liter" },
    { id: "hitung-stok", title: "6.2 Stok sistem sebagai pembanding" },
    { id: "hitung-selisih", title: "6.3 Selisih dan toleransi" },
    { id: "hitung-telusur", title: "6.4 Menelusuri status SELISIH" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Sonding pagi untuk tiga tangki" },
    { id: "kasus-2", title: "Kasus 2: SELISIH karena Solar Keluar belum dicatat" },
    { id: "kasus-3", title: "Kasus 3: Tangki terlanjur dipakai sebelum diukur" },
    { id: "kasus-4", title: "Kasus 4: Solar Keluar ditolak karena sonding hari libur kosong" },
    { id: "kasus-5", title: "Kasus 5: Sinyal hilang di tengah penyimpanan" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
