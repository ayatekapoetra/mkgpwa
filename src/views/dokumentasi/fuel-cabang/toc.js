// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Cabang Fuel", items: [
    { id: "ringkasan-tempat", title: "1.1 Dua layar yang mengatur cabang" },
    { id: "ringkasan-saring", title: "1.2 Yang mengikuti cabang aktif" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan aturan", items: [
    { id: "alur-kerja", title: "3.1 Dari cabang dibuat sampai dipakai" },
    { id: "alur-aturan", title: "3.2 Yang tidak bisa diubah lagi" },
    { id: "alur-nonaktif", title: "3.3 Cabang nonaktif atau izin dicabut" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-pilih", title: "4.1 Memilih cabang kerja" },
    { id: "form-ringkasan", title: "4.2 Membaca ringkasan cabang" },
    { id: "form-daftar", title: "4.3 Daftar cabang di Master" },
    { id: "form-cabang", title: "4.4 Form cabang" },
    { id: "form-user", title: "4.5 Mengatur pengguna yang diizinkan" },
    { id: "form-pindah", title: "4.6 Memindahkan tangki ke cabang lain" },
    { id: "form-riwayat", title: "4.7 Riwayat cabang sebuah tangki" },
  ] },
  { id: "entry", title: "Langkah entry", items: [
    { id: "entry-baru", title: "5.1 Membuka cabang baru" },
    { id: "entry-pindah", title: "5.2 Memindahkan tangki ke cabang lain" },
  ] },
  { id: "pengaruh", title: "Pengaruh pindah cabang pada stok dan transaksi", items: [
    { id: "pengaruh-tangki", title: "6.1 Yang terjadi saat tangki pindah" },
    { id: "pengaruh-beda", title: "6.2 Pindah cabang atau Transfer" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Petugas baru tidak menemukan cabangnya" },
    { id: "kasus-2", title: "Kasus 2: Solar Keluar tercatat di cabang yang salah" },
    { id: "kasus-3", title: "Kasus 3: Tangki dibawa ke site lain" },
    { id: "kasus-4", title: "Kasus 4: Ada catatan cabang lama yang tertinggal" },
    { id: "kasus-5", title: "Kasus 5: Awalan PO salah ketik" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
