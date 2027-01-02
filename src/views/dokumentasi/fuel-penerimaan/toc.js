// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Penerimaan Solar", items: [
    { id: "ringkasan-pakai", title: "1.1 Kapan dipakai" },
    { id: "ringkasan-bukan", title: "1.2 Yang bukan penerimaan" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-orang", title: "3.1 Dari truk datang sampai stok bertambah" },
    { id: "alur-status", title: "3.2 Arti status penerimaan" },
    { id: "alur-salah", title: "3.3 Memperbaiki data yang salah" },
    { id: "alur-batal", title: "3.4 Syarat membatalkan verifikasi" },
    { id: "alur-po", title: "3.5 Status penerimaan PO dan Tutup PO" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-daftar", title: "4.1 Daftar penerimaan" },
    { id: "form-tambah", title: "4.2 Mengisi form Terima Solar" },
    { id: "form-edit", title: "4.3 Mengubah draft atau penerimaan yang ditolak" },
    { id: "form-rincian", title: "4.4 Membaca rincian penerimaan" },
    { id: "form-verifikasi", title: "4.5 Memverifikasi" },
    { id: "form-tolak", title: "4.6 Menolak" },
    { id: "form-batal", title: "4.7 Membatalkan verifikasi" },
    { id: "form-tutup", title: "4.8 Menutup PO" },
    { id: "form-bast", title: "4.9 Mengunduh BAST" },
  ] },
  { id: "entry", title: "Langkah entry", items: [
    { id: "entry-petugas", title: "5.1 Petugas penerima" },
    { id: "entry-verifikator", title: "5.2 Verifikator" },
  ] },
  { id: "hitung", title: "Cara liter dihitung", items: [
    { id: "hitung-sonding", title: "6.1 Dari tinggi solar menjadi liter masuk" },
    { id: "hitung-penambahan", title: "6.2 Kapan Penambahan diisi" },
    { id: "hitung-selisih", title: "6.3 Selisih dengan surat jalan dan toleransi" },
    { id: "hitung-kapasitas", title: "6.4 Batas kapasitas tangki" },
    { id: "hitung-bast", title: "6.5 Jumlah yang dicetak di BAST" },
    { id: "hitung-akuntansi", title: "6.6 Pengaruh ke stok dan akuntansi" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Solar datang dan selisihnya wajar" },
    { id: "kasus-2", title: "Kasus 2: Kiriman kurang melebihi toleransi" },
    { id: "kasus-3", title: "Kasus 3: Satu PO datang dua kali" },
    { id: "kasus-4", title: "Kasus 4: Salah ketik sonding, baru ketahuan setelah diverifikasi" },
    { id: "kasus-5", title: "Kasus 5: Salah memilih PO" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
