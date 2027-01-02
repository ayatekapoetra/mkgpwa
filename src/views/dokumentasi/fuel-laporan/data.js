/** Data diagram dan panduan filter. Nama tangki, unit, dan supplier di sini rekaan. */
export const DIAGRAMS = {
  sumber: {
    title: "Satu catatan Solar Keluar, tiga laporan",
    desc: "Catatan Solar Keluar tampil langsung di laporan Solar Keluar. Digabung dengan standar di Fuel Rate dan jumlah ritase, catatan itu menjadi laporan Efisiensi Unit. Digabung dengan ritase per pit dan material, menjadi laporan Pemakaian per Pit.",
    nodes: [
      { id: "sk", col: 0, row: 1, title: "Catatan Solar Keluar", sub: "Unit, liter, HM/KM, dan pekerjaan", icon: "fuel", kind: "focus" },
      { id: "lsk", col: 1, row: 0, title: "Solar Keluar", sub: "Laporan: berapa liter, untuk apa", icon: "chart" },
      { id: "ef", col: 1, row: 1, title: "Efisiensi Unit", sub: "Laporan: boros atau sesuai standar", icon: "chart" },
      { id: "pit", col: 1, row: 2, title: "Pemakaian per Pit", sub: "Laporan: habis di pit dan material apa", icon: "chart" },
      { id: "rate", col: 2, row: 0, title: "Fuel Rate", sub: "Standar per model, diisi di Master Fuel", icon: "setting", kind: "data" },
      { id: "rit", col: 2, row: 2, title: "Ritase produksi", sub: "Dari catatan ritase harian", icon: "unit", kind: "data" },
    ],
    edges: [
      { from: "sk", to: "lsk", path: "vh" }, { from: "sk", to: "ef", label: "liter dan HM" }, { from: "sk", to: "pit", path: "vh" },
      { from: "rate", to: "ef", path: "vh", label: "standar", labelSeg: 0, labelSide: "right" },
      { from: "rit", to: "ef", path: "vh", label: "ritase DT", labelSeg: 0, labelSide: "right" },
      { from: "rit", to: "pit", label: "pit, material" },
    ],
  },
};

const TANGKI = { label: "Tangki", type: "select", sample: "Semua", need: "opsional", how: "Menampilkan satu tangki saja. Pilihannya tangki aktif milik cabang yang sedang Anda buka di tab Cabang, bukan cabang di filter. Pilih **Semua** untuk menghitung semua tangki." };
const SUPPLIER = { label: "Supplier", type: "select", sample: "Semua", need: "opsional", how: "Menampilkan satu supplier saja. Pilihannya supplier aktif di [Master Fuel](doc:fuel-master)." };
const KATEGORI = { label: "Kategori", type: "select", sample: "Semua", need: "opsional", how: "**Dump Truck (DT)** untuk unit berkategori DT. **Alat Berat (AB)** untuk semua unit selain DT, jadi kendaraan ringan juga masuk AB." };

export const FORMS = {
  umum: {
    title: "Filter semua laporan",
    open: "Filter ada tepat di bawah deretan tab. Perubahan filter baru berlaku setelah [[Terapkan]] diklik. Contoh di bawah ini untuk melihat Februari 2027.",
    actions: ["Unduh Excel", "Cetak PDF", "Terapkan"],
    groups: [
      {
        fields: [
          { label: "Dari", type: "date", sample: "01/02/2027", need: "wajib", half: true, how: "Hari pertama yang dihitung. Terisi tanggal 1 bulan berjalan. Yang dipakai hari operasional, jadi 1 Februari mulai pukul 07.00 WITA." },
          { label: "Sampai", type: "date", sample: "28/02/2027", need: "wajib", half: true, how: "Hari terakhir yang dihitung, termasuk hari itu. Terisi hari operasional berjalan, khusus Rekonsiliasi Sonding terisi kemarin. Rentang Dari sampai Sampai paling panjang 366 hari." },
          { label: "Cabang", type: "select", sample: "Semua", need: "opsional", how: "**Semua** menjumlahkan semua cabang yang boleh Anda buka. Pilih satu cabang untuk melihat cabang itu saja. Filter ini tidak mengikuti cabang yang sedang Anda buka di tab Cabang.", avoid: "membandingkan dua orang tanpa memeriksa filter ini. Arti **Semua** bisa berbeda karena izin cabangnya berbeda." },
        ],
      },
    ],
  },
  pembelian: {
    title: "Filter Pembelian",
    open: "Filter tambahan di tab Pembelian:",
    groups: [
      {
        fields: [
          SUPPLIER,
          { label: "Status PO", type: "select", sample: "Disetujui", need: "wajib", how: "Terisi **Disetujui**, yaitu PO yang benar-benar dipesan. Pilih **Draft**, **Menunggu**, atau **Ditolak** untuk melihat PO pada tahap itu. **Semua** menjumlahkan semuanya, termasuk yang ditolak.", avoid: "memakai **Semua** untuk menghitung nilai pembelian. PO yang ditolak ikut terjumlah." },
          { label: "Jenis", type: "select", sample: "Semua", need: "opsional", how: "**Cash** untuk PO tanpa tempo bayar. **Kredit** untuk PO dengan tempo bayar 1 hari atau lebih." },
        ],
      },
    ],
  },
  penerimaan: {
    title: "Filter Penerimaan",
    open: "Filter tambahan di tab Penerimaan:",
    groups: [
      {
        fields: [
          SUPPLIER,
          TANGKI,
          { label: "Status", type: "select", sample: "Terverifikasi saja", need: "wajib", how: "**Terverifikasi saja** menampilkan penerimaan yang sudah menambah stok. **Sertakan menunggu verifikasi** menambahkan penerimaan yang belum diperiksa ke tabel. Angka di kartu tetap hanya menghitung yang terverifikasi." },
        ],
      },
    ],
  },
  keluar: {
    title: "Filter Solar Keluar",
    open: "Filter tambahan di tab Solar Keluar:",
    groups: [
      {
        fields: [
          TANGKI,
          { label: "Pekerjaan", type: "select", sample: "Mining", need: "opsional", how: "Menampilkan satu pekerjaan: Mining, Operation, Barging, Eksplorasi, atau Rental. Diambil dari pekerjaan yang dipilih petugas saat mencatat Solar Keluar." },
          KATEGORI,
          { label: "Kelompok", type: "select", sample: "Harian", need: "wajib", how: "Mengatur tabel kedua. **Harian** menampilkan satu baris per hari per tangki. **Bulanan** menampilkan satu baris per bulan per tangki, cocok untuk rentang panjang." },
        ],
      },
    ],
  },
  mutasi: {
    title: "Filter Mutasi Stok",
    open: "Filter tambahan di tab Mutasi Stok:",
    groups: [
      {
        fields: [
          TANGKI,
          { label: "Tampilan", type: "select", sample: "Ringkas", need: "wajib", how: "**Ringkas** menampilkan satu baris per tangki untuk seluruh rentang. **Harian** menambahkan tabel kedua berisi stok awal dan akhir setiap hari. Pakai Harian untuk mencari hari mulai terjadinya selisih." },
        ],
      },
    ],
  },
  mitra: {
    title: "Filter Utang/Piutang Mitra",
    open: "Filter tambahan di tab Utang/Piutang Mitra:",
    groups: [
      {
        fields: [
          { label: "Mitra", type: "select", sample: "MITRA-A", need: "opsional", how: "Menampilkan satu mitra saja. Pilihannya mitra aktif di [Master Fuel](doc:fuel-master), tab Mitra Transfer." },
        ],
      },
    ],
  },
  efisiensi: {
    title: "Filter Efisiensi Unit",
    open: "Filter tambahan di tab Efisiensi Unit:",
    groups: [{ fields: [KATEGORI] }],
  },
  pit: {
    title: "Filter Pemakaian per Pit",
    open: "Filter tambahan di tab Pemakaian per Pit:",
    groups: [
      {
        fields: [
          { label: "Material", type: "select", sample: "Saprolite", need: "opsional", how: "Menampilkan satu kelompok material: Saprolite, Limonite, OB, atau Lainnya. Pilih **Tanpa ritase** untuk melihat solar unit yang tidak punya ritase pada hari pengisiannya." },
        ],
      },
    ],
  },
  sonding: {
    title: "Filter Rekonsiliasi Sonding",
    open: "Filter tambahan di tab Rekonsiliasi Sonding:",
    groups: [
      {
        fields: [
          TANGKI,
          { label: "Status", type: "select", sample: "SELISIH", need: "opsional", how: "**OK** untuk hari yang selisihnya masih dalam toleransi, **SELISIH** untuk yang melewati toleransi, **BELUM SONDING** untuk hari yang tidak diukur.", avoid: "membaca **% OK** saat filter ini dipakai. Hari dengan status lain tidak ikut dihitung, jadi persennya selalu 0 atau 100. Kembalikan ke **Semua** dulu." },
        ],
      },
    ],
  },
};
