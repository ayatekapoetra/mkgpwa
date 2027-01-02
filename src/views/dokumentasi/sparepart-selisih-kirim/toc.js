// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Tutup Selisih Kirim", items: [
    { id: "ringkasan-kenapa", title: "1.1 Kenapa perlu ditutup" },
    { id: "ringkasan-tahap", title: "1.2 Dua jenis selisih (Tahap)" },
    { id: "ringkasan-disposisi", title: "1.3 Disposisi: siapa menanggung kerugian" },
    { id: "ringkasan-mode", title: "1.4 PO cara lama dan PO cara baru" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-status", title: "3.1 Status dokumen" },
    { id: "alur-setuju", title: "3.2 Apa yang terjadi saat disetujui" },
    { id: "alur-tidak-berubah", title: "3.3 Yang tidak berubah" },
    { id: "alur-ujung", title: "3.4 Gambaran ujung ke ujung" },
  ] },
  { id: "form", title: "Keterangan layar", items: [
    { id: "form-daftar", title: "4.1 Daftar dokumen" },
    { id: "form-buat", title: "4.2 Form Buat Tutup Selisih Kirim" },
    { id: "form-detail", title: "4.3 Jendela detail" },
  ] },
  { id: "entry", title: "Cara entry data", items: [
    { id: "entry-siapkan", title: "5.1 Sebelum membuat dokumen" },
    { id: "entry-buat", title: "5.2 Pembuat (gudang/logistik)" },
    { id: "entry-setuju", title: "5.3 Penyetuju (keuangan/akunting)" },
    { id: "entry-akuntan", title: "5.4 Akuntan (mkgkeu)" },
  ] },
  { id: "akuntansi", title: "Perhitungan dan jurnal", items: [
    { id: "akuntansi-nilai", title: "6.1 Nilai DPP per item" },
    { id: "akuntansi-jurnal", title: "6.2 Jurnal per disposisi" },
    { id: "akuntansi-tanggal", title: "6.3 Tanggal jurnal" },
    { id: "akuntansi-urutan", title: "6.4 Urutan dengan jurnal DO" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Ban hilang di perjalanan, klaim ke ekspedisi" },
    { id: "kasus-2", title: "Kasus 2: Sisa DO tidak jadi dikirim pemasok" },
    { id: "kasus-3", title: "Kasus 3: Semen rusak, tidak ada pihak yang bisa ditagih" },
    { id: "kasus-4", title: "Kasus 4: Ditolak karena disposisi salah" },
  ] },
  { id: "error", title: "Pesan error", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
