// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Gambaran besar", items: [
    { id: "ringkasan-peta", title: "1.1 Peta alur" },
    { id: "ringkasan-menu", title: "1.2 Semua layar dan panduannya" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [
    { id: "peran-dua-orang", title: "2.1 Pekerjaan yang harus dilakukan dua orang" },
    { id: "peran-akses", title: "2.2 Arti hak akses" },
  ] },
  { id: "persiapan", title: "Persiapan sekali di awal", items: [] },
  { id: "harian", title: "Rutinitas harian", items: [
    { id: "harian-petugas", title: "4.1 Siapa mengerjakan apa dalam satu hari" },
    { id: "harian-operasional", title: "4.2 Hari operasional berganti pukul 07.00" },
    { id: "harian-kunci", title: "4.3 Kenapa sonding harus diisi lebih dulu" },
  ] },
  { id: "bulanan", title: "Rutinitas akhir bulan", items: [] },
  { id: "stok", title: "Bagaimana stok dihitung", items: [] },
  { id: "status", title: "Arti status dokumen", items: [] },
  { id: "istilah", title: "Istilah yang sering dipakai", items: [
    { id: "istilah-sonding", title: "8.1 Dari cm menjadi liter" },
  ] },
  { id: "error", title: "Pesan error yang bisa muncul di semua layar", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
