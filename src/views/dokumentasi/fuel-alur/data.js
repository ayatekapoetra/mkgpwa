/** Data diagram. Nama tangki dan angka di panduan ini rekaan. */
export const DIAGRAMS = {
  peta: {
    title: "Peta alur solar: klik kotak untuk membuka panduannya",
    desc: "Purchase Order yang disetujui menjadi dasar Penerimaan. Penerimaan yang diverifikasi menambah stok tangki, Solar Keluar menguranginya, dan Transfer memindahkannya. Sonding membandingkan stok dengan isi tangki, Opname menyesuaikan stok, lalu Tutup Bulan mengunci data.",
    nodes: [
      { id: "po", col: 0, row: 0, title: "Purchase Order", sub: "Pesan solar ke supplier", icon: "doc", href: "/dokumentasi/fuel-purchase-order" },
      { id: "terima", col: 1, row: 0, title: "Penerimaan", sub: "Ukur solar yang datang", icon: "truck", href: "/dokumentasi/fuel-penerimaan" },
      { id: "transfer", col: 2, row: 0, title: "Transfer", sub: "Antar tangki dan mitra", icon: "transfer", href: "/dokumentasi/fuel-transfer" },
      { id: "keluar", col: 3, row: 0, title: "Solar Keluar", sub: "Isi solar ke unit", icon: "fuel", href: "/dokumentasi/fuel-solar-keluar" },
      { id: "stok", col: 2, row: 1, title: "Stok Solar", sub: "Kartu stok tiap tangki", icon: "layer", kind: "focus", href: "/dokumentasi/fuel-stok" },
      { id: "sonding", col: 1, row: 2, title: "Sonding Tutup", sub: "Ukur isi tangki tiap hari", icon: "dipstick", href: "/dokumentasi/fuel-sonding" },
      { id: "opname", col: 2, row: 2, title: "Opname Solar", sub: "Samakan stok dengan isi tangki", icon: "check", href: "/dokumentasi/fuel-opname" },
      { id: "tutup", col: 3, row: 2, title: "Tutup Bulan", sub: "Kunci transaksi sebulan", icon: "lock", href: "/dokumentasi/fuel-tutup-bulan" },
    ],
    edges: [
      { from: "po", to: "terima", label: "disetujui" },
      { from: "terima", to: "stok", path: "vh", label: "menambah", focus: true },
      { from: "transfer", to: "stok", label: "memindahkan" },
      { from: "stok", to: "keluar", path: "hv", label: "berkurang" },
      { from: "sonding", to: "stok", path: "vh", label: "mencocokkan", labelSeg: 0, labelSide: "left", dash: true },
      { from: "sonding", to: "opname", label: "bila selisih" },
      { from: "opname", to: "stok", label: "menyesuaikan" },
      { from: "opname", to: "tutup" },
    ],
  },
  persiapan: {
    title: "Urutan menyiapkan data sebelum transaksi pertama",
    desc: "Cabang dan akses pengguna dibuat dulu, lalu supplier beserta periode harganya dan tangki. Saldo awal diisi terakhir. Tanpa saldo awal, tangki tidak bisa dipakai untuk Solar Keluar dan Transfer.",
    nodes: [
      { id: "cabang", col: 0, row: 0, no: 1, title: "Cabang dan akses", sub: "Siapa boleh membuka cabang mana", icon: "building" },
      { id: "supplier", col: 1, row: 0, no: 2, title: "Supplier dan harga", sub: "Pajak dan periode harga", icon: "shop" },
      { id: "tangki", col: 2, row: 0, no: 3, title: "Tangki", sub: "Kapasitas dan tabel ukur", icon: "fuel" },
      { id: "saldo", col: 3, row: 0, no: 4, title: "Saldo awal tangki", sub: "Diisi di Stok Solar", icon: "layer", kind: "focus" },
      { id: "lain", col: 1, row: 1, no: 5, title: "Transportir dan alamat kirim", sub: "Untuk Penerimaan dan PO", icon: "truck" },
      { id: "rate", col: 2, row: 1, no: 6, title: "Mitra dan fuel rate", sub: "Dipakai di Transfer dan Laporan", icon: "users" },
      { id: "siap", col: 3, row: 1, title: "Siap transaksi", icon: "ok" },
    ],
    edges: [
      { from: "cabang", to: "supplier" }, { from: "supplier", to: "tangki" }, { from: "tangki", to: "saldo" },
      { from: "saldo", to: "siap" }, { from: "lain", to: "rate" }, { from: "rate", to: "siap" },
    ],
  },
  harian: {
    title: "Pekerjaan satu hari, dibagi per petugas",
    desc: "Pagi hari petugas sonding mengukur semua tangki untuk hari kemarin. Setelah itu petugas pengisian bisa mencatat Solar Keluar, dan petugas penerima mencatat solar yang datang. Verifikator memeriksa penerimaan, barulah stok bertambah.",
    lanes: ["Petugas sonding", "Petugas pengisian", "Petugas penerima", "Verifikator"],
    nodes: [
      { id: "ukur", col: 0, row: 0, no: 1, title: "Isi Sonding Tutup kemarin", sub: "Mulai pukul 06.00", icon: "dipstick", kind: "focus" },
      { id: "isi", col: 1, row: 1, no: 2, title: "Catat Solar Keluar", sub: "Setiap kali mengisi unit", icon: "fuel" },
      { id: "terima", col: 1, row: 2, no: 3, title: "Catat Penerimaan", sub: "Sonding sebelum dan sesudah bongkar", icon: "truck" },
      { id: "stok", col: 2, row: 1, title: "Stok berkurang", sub: "Langsung saat disimpan", icon: "layer", kind: "data" },
      { id: "periksa", col: 2, row: 3, no: 4, title: "Verifikasi", sub: "Cocokkan liter, foto, dan surat jalan", icon: "approve" },
      { id: "tambah", col: 3, row: 3, title: "Stok bertambah", sub: "Setelah diverifikasi", icon: "layer", kind: "data" },
    ],
    edges: [
      { from: "ukur", to: "isi", path: "vh", label: "kunci terbuka", labelSide: "right" },
      { from: "isi", to: "stok" },
      { from: "terima", to: "periksa", path: "vh", label: "diajukan" },
      { from: "periksa", to: "tambah", label: "sesuai" },
      { from: "periksa", to: "terima", path: "vh", label: "ditolak", dash: true },
    ],
  },
  bulanan: {
    title: "Urutan akhir bulan",
    desc: "Semua penerimaan diverifikasi, sonding hari terakhir diisi, opname diajukan dan disetujui, lalu bulan ditutup. Bila ada pemeriksaan yang belum lulus, perbaiki dulu lalu coba tutup lagi.",
    nodes: [
      { id: "verif", col: 0, row: 0, no: 1, title: "Verifikasi semua penerimaan", icon: "approve" },
      { id: "sonding", col: 1, row: 0, no: 2, title: "Sonding hari terakhir", icon: "dipstick" },
      { id: "opname", col: 2, row: 0, no: 3, title: "Opname disetujui", sub: "Semua tangki", icon: "check" },
      { id: "periksa", col: 2, row: 1, no: 4, title: "Semua sudah lulus?", kind: "decision" },
      { id: "tutup", col: 3, row: 1, title: "Bulan ditutup", sub: "Transaksi terkunci", icon: "lock", kind: "focus" },
      { id: "baiki", col: 1, row: 1, title: "Perbaiki yang belum lulus", sub: "Layar menyebut penyebabnya", icon: "edit" },
    ],
    edges: [
      { from: "verif", to: "sonding" }, { from: "sonding", to: "opname" }, { from: "opname", to: "periksa" },
      { from: "periksa", to: "tutup", label: "Ya" },
      { from: "periksa", to: "baiki", label: "Belum", dash: true },
      { from: "baiki", to: "verif", path: "hv", label: "ulangi", dash: true },
    ],
  },
};

export const FORMS = {};
