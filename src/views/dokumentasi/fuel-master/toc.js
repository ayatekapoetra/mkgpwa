// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.
const toc = [
  { id: "ringkasan", title: "Apa itu Master Fuel", items: [
    { id: "ringkasan-isi", title: "1.1 Isi tiap tab dan dipakai di mana" },
    { id: "ringkasan-bukan", title: "1.2 Yang tidak diatur di sini" },
  ] },
  { id: "peran", title: "Siapa melakukan apa", items: [] },
  { id: "alur", title: "Urutan pengisian dan kapan perubahan berlaku", items: [
    { id: "alur-urutan", title: "3.1 Urutan mengisi data pertama kali" },
    { id: "alur-berlaku", title: "3.2 Kapan perubahan mulai berlaku" },
    { id: "alur-nonaktif", title: "3.3 Menonaktifkan data" },
  ] },
  { id: "form", title: "Keterangan layar dan cara mengisi form", items: [
    { id: "form-umum", title: "4.1 Bagian yang sama di semua tab" },
    { id: "form-supplier", title: "4.2 Tab Supplier" },
    { id: "form-transportir", title: "4.3 Tab Transportir" },
    { id: "form-tangki", title: "4.4 Tab Tangki" },
    { id: "form-sonding", title: "4.5 Pengaturan Sonding, di bawah tab Tangki" },
    { id: "form-rate", title: "4.6 Tab Fuel Rate" },
    { id: "form-harga", title: "4.7 Tab Harga Periode" },
    { id: "form-alamat", title: "4.8 Tab Alamat Kirim" },
    { id: "form-mitra", title: "4.9 Tab Mitra Transfer" },
    { id: "form-cabang", title: "4.10 Tab Cabang" },
  ] },
  { id: "entry", title: "Langkah entry", items: [
    { id: "entry-supplier", title: "5.1 Menyiapkan supplier sampai harganya muncul di PO" },
    { id: "entry-tangki", title: "5.2 Menyiapkan tangki baru" },
  ] },
  { id: "hitung", title: "Cara sistem menghitung", items: [
    { id: "hitung-harga", title: "6.1 Harga per liter" },
    { id: "hitung-bulat", title: "6.2 Akibat pembulatan harga satuan" },
    { id: "hitung-tangki", title: "6.3 Tera per cm atau tabel kalibrasi" },
    { id: "hitung-antara", title: "6.4 Tinggi di antara dua titik tabel" },
  ] },
  { id: "kasus", title: "Contoh kasus", items: [
    { id: "kasus-1", title: "Kasus 1: Supplier baru yang menagih ongkos angkut" },
    { id: "kasus-2", title: "Kasus 2: Harga naik di tengah bulan" },
    { id: "kasus-3", title: "Kasus 3: Supplier sudah terdaftar di Master Pemasok" },
    { id: "kasus-4", title: "Kasus 4: Tangki silinder rebah dengan tabel ukur di Excel" },
    { id: "kasus-5", title: "Kasus 5: Tera tangki salah ketik" },
  ] },
  { id: "error", title: "Pesan error dan cara mengatasinya", items: [] },
  { id: "faq", title: "Pertanyaan umum", items: [] },
];

export default toc;
