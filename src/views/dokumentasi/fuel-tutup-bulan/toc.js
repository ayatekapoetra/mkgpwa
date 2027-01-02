// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Tutup Bulan Solar", items: [
    { id: "ringkasan-kapan", title: "1.1 Kapan dipakai" },
    { id: "ringkasan-kunci", title: "1.2 Yang terkunci dan yang tidak" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-tutup", title: "3.1 Dari membereskan transaksi sampai bulan ditutup" },
    { id: "alur-status", title: "3.2 Status bulan" },
    { id: "alur-buka", title: "3.3 Membuka kembali untuk koreksi" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar bulan" },
    { id: "form-rincian", title: "4.2 Rincian satu bulan" },
    { id: "form-kirim", title: "4.3 Status kiriman ke mkgkeu" },
    { id: "form-tutup", title: "4.4 Jendela konfirmasi Tutup Bulan" },
    { id: "form-buka", title: "4.5 Membuka bulan kembali" },
  ] },
  { id: "periksa", title: "Arti setiap pemeriksaan dan cara membereskannya", items: [
    { id: "periksa-baca", title: "5.1 Cara membaca daftarnya" },
    { id: "periksa-selalu", title: "5.2 Pemeriksaan yang selalu ada" },
    { id: "periksa-tertentu", title: "5.3 Pemeriksaan yang muncul pada keadaan tertentu" },
    { id: "periksa-peringatan", title: "5.4 Pemeriksaan yang hanya peringatan" },
  ] },
  { id: "entry", title: "Langkah menutup bulan", items: [] },
  { id: "liter", title: "Membaca ringkasan liter", items: [
    { id: "liter-ringkasan", title: "7.1 Ringkasan liter satu cabang" },
    { id: "liter-tangki", title: "7.2 Liter per tangki" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Menutup bulan yang datanya sudah lengkap" },
    { id: "kasus-2", title: "Kasus 2: Ada penerimaan Draft yang terlupa" },
    { id: "kasus-3", title: "Kasus 3: Tangki kosong membuat bulan tidak bisa ditutup" },
    { id: "kasus-4", title: "Kasus 4: Salah liter baru ketahuan setelah bulan ditutup" },
    { id: "kasus-5", title: "Kasus 5: Solar Keluar dini hari tanggal 1 ditolak" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
