// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Petty Cash Expenses", items: [
    { id: "ringkasan-posisi", title: "1.1 Posisi dalam siklus kas kecil" },
    { id: "ringkasan-hasil", title: "1.2 Yang terjadi saat diajukan" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Alur dan status", items: [
    { id: "alur-status", title: "3.1 Status dokumen" },
    { id: "alur-akuntansi", title: "3.2 Status di akuntansi" },
    { id: "alur-batal", title: "3.3 Membatalkan dokumen yang sudah Diajukan" },
  ] },
  { id: "form", title: "Keterangan layar", items: [
    { id: "form-daftar", title: "4.1 Daftar" },
    { id: "form-buat", title: "4.2 Form buat / ubah draf" },
    { id: "form-detail", title: "4.3 Detail dokumen" },
  ] },
  { id: "entry", title: "Cara entry data", items: [] },
  { id: "saldo", title: "Saldo kas kecil", items: [
    { id: "saldo-sumber", title: "6.1 Sumber saldo" },
    { id: "saldo-aturan", title: "6.2 Aturan pemeriksaan" },
    { id: "saldo-kurang", title: "6.3 Bila saldo kurang" },
  ] },
  { id: "jurnal", title: "Perhitungan dan jurnal", items: [
    { id: "jurnal-hitung", title: "7.1 Perhitungan" },
    { id: "jurnal-bentuk", title: "7.2 Jurnal di mkgkeu" },
    { id: "jurnal-batal", title: "7.3 Saat dibatalkan" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Belanja konsumsi dan ATK dalam satu nota" },
    { id: "kasus-2", title: "Kasus 2: Saldo kas kecil tidak cukup" },
    { id: "kasus-3", title: "Kasus 3: Dua pengajuan berturut-turut" },
    { id: "kasus-4", title: "Kasus 4: Salah nominal setelah diajukan" },
  ] },
  { id: "error", title: "Pesan error", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
