// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Solar Keluar", items: [
    { id: "ringkasan-guna", title: "1.1 Dipakai untuk apa" },
    { id: "ringkasan-bukan", title: "1.2 Yang bukan Solar Keluar" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan aturan", items: [
    { id: "alur-catat", title: "3.1 Dari mengisi unit sampai stok berkurang" },
    { id: "alur-dini-hari", title: "3.2 Pengisian lewat tengah malam" },
    { id: "alur-kunci", title: "3.3 Form terkunci karena sonding belum diisi" },
    { id: "alur-ubah", title: "3.4 Mengubah dan menghapus" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar Solar Keluar" },
    { id: "form-rincian", title: "4.2 Halaman rincian" },
    { id: "form-unit", title: "4.3 Memilih unit: scan QR atau ketik kode" },
    { id: "form-tambah", title: "4.4 Mengisi form Solar Keluar" },
    { id: "form-peringatan", title: "4.5 Peringatan kuning yang tidak menghalangi" },
    { id: "form-ubah", title: "4.6 Mengubah Solar Keluar" },
    { id: "form-hapus", title: "4.7 Menghapus Solar Keluar" },
    { id: "form-label", title: "4.8 Mencetak label QR unit" },
  ] },
  { id: "entry", title: "Langkah entry di lapangan", items: [] },
  { id: "hitung", title: "HM/KM, pekerjaan, dan pengaruh ke stok", items: [
    { id: "hitung-hm", title: "6.1 HM atau KM, dan cara membacanya" },
    { id: "hitung-selisih", title: "6.2 Selisih HM" },
    { id: "hitung-pekerjaan", title: "6.3 Arti pilihan pekerjaan" },
    { id: "hitung-stok", title: "6.4 Pengaruh ke stok tangki" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Mengisi excavator di lapangan dengan scan QR" },
    { id: "kasus-2", title: "Kasus 2: Mengisi dump truck pukul 03.00" },
    { id: "kasus-3", title: "Kasus 3: Salah mengetik liter" },
    { id: "kasus-4", title: "Kasus 4: Hour meter unit baru diganti" },
    { id: "kasus-5", title: "Kasus 5: Pengisian kemarin lupa dicatat" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
