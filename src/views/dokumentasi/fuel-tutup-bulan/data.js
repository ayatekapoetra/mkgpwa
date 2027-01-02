/** Data diagram dan panduan isian. Nama tangki, cabang, dan angka di sini rekaan. */
export const DIAGRAMS = {
  alur: {
    title: "Alur menutup satu bulan",
    desc: "Admin fuel membereskan transaksi dan sonding bulan itu, lalu penyetuju menyetujui opname hari terakhir. Bila semua pemeriksaan lulus, admin menutup bulan dan liternya dikirim ke akuntan. Bila belum, admin memperbaiki dulu.",
    lanes: ["Admin fuel", "Penyetuju", "Akuntan"],
    nodes: [
      { id: "beres", col: 0, row: 0, title: "Bereskan transaksi", sub: "Penerimaan, Solar Keluar, dan sonding", icon: "form" },
      { id: "opname", col: 1, row: 1, title: "Setujui opname", sub: "Hari terakhir bulan itu, semua tangki", icon: "check" },
      { id: "cek", col: 2, row: 0, title: "Semua sudah lulus?", kind: "decision" },
      { id: "tutup", col: 3, row: 0, title: "Tutup Bulan", sub: "Transaksi terkunci", icon: "lock", kind: "focus" },
      { id: "hpp", col: 3, row: 2, title: "Hitung biaya solar", sub: "Proses HPP BBM di mkgkeu", icon: "calc" },
    ],
    edges: [
      { from: "beres", to: "opname", path: "vh", label: "ajukan opname" },
      { from: "opname", to: "cek", path: "hv", label: "disetujui" },
      { from: "cek", to: "tutup", label: "Ya" },
      { from: "cek", to: "beres", path: "over", label: "Belum, perbaiki", dash: true },
      { from: "tutup", to: "hpp", label: "liter dikirim" },
    ],
    note: "Liter baru dikirim ke mkgkeu sejak integrasi akuntansi dinyalakan. Sebelum itu, menutup bulan hanya mengunci transaksi.",
  },
  status: {
    title: "Status bulan dan tombol yang mengubahnya",
    desc: "Bulan berjalan menjadi Belum ditutup setelah bulan berganti. Tombol Tutup Bulan mengubahnya menjadi Ditutup, tombol Buka Lagi mengubahnya menjadi Dibuka lagi, lalu bulan itu harus ditutup kembali.",
    nodeW: 160,
    nodes: [
      { id: "jalan", col: 0, row: 0, title: "Bulan berjalan", sub: "Belum bisa ditutup", kind: "state", tone: "info" },
      { id: "belum", col: 1, row: 0, title: "Belum ditutup", sub: "Transaksi masih bisa diubah", kind: "state", tone: "default" },
      { id: "tutup", col: 2, row: 0, title: "Ditutup", sub: "Transaksi terkunci", kind: "state", tone: "success" },
      { id: "buka", col: 3, row: 0, title: "Dibuka lagi", sub: "Sedang dikoreksi", kind: "state", tone: "warning" },
    ],
    edges: [
      { from: "jalan", to: "belum", label: "ganti bulan" },
      { from: "belum", to: "tutup", label: "Tutup Bulan" },
      { from: "tutup", to: "buka", label: "Buka Lagi" },
      { from: "buka", to: "tutup", label: "Tutup Bulan", labelSide: "bottom" },
    ],
  },
  koreksi: {
    title: "Memperbaiki transaksi di bulan yang sudah ditutup",
    desc: "Bila biaya solar sudah dijurnal, akuntan membatalkan Proses HPP BBM dulu. Penyetuju membuka bulan dan membatalkan opname, admin memperbaiki transaksi, lalu opname diulang dan bulan ditutup lagi.",
    lanes: ["Admin fuel", "Penyetuju", "Akuntan"],
    nodes: [
      { id: "salah", col: 0, row: 0, title: "Ada transaksi salah", sub: "Bulannya sudah ditutup", icon: "warning" },
      { id: "hpp", col: 0, row: 2, title: "Batalkan proses HPP BBM", sub: "Di mkgkeu, hanya bila biayanya sudah dijurnal", icon: "undo" },
      { id: "buka", col: 1, row: 1, no: 1, title: "Buka Lagi", sub: "Isi alasannya", icon: "unlock", kind: "focus" },
      { id: "batal", col: 2, row: 1, no: 2, title: "Batalkan opname", sub: "Semua opname sesudah tanggal transaksi", icon: "reject" },
      { id: "baiki", col: 2, row: 0, no: 3, title: "Perbaiki transaksi", sub: "Ubah atau hapus dengan alasan", icon: "edit" },
      { id: "ulang", col: 3, row: 1, no: 4, title: "Setujui opname baru", sub: "Diajukan admin", icon: "check" },
      { id: "tutup", col: 3, row: 0, no: 5, title: "Tutup Bulan lagi", icon: "lock" },
    ],
    edges: [
      { from: "salah", to: "buka", path: "vh" },
      { from: "salah", to: "hpp", dash: true },
      { from: "hpp", to: "buka", path: "hv", dash: true },
      { from: "buka", to: "batal" },
      { from: "batal", to: "baiki" },
      { from: "baiki", to: "ulang", path: "hvh" },
      { from: "ulang", to: "tutup" },
    ],
  },
};

export const FORMS = {
  buka: {
    title: "Buka lagi Februari 2027?",
    open: "Buka rincian bulan yang sudah ditutup, lalu klik [[Buka Lagi]] di kanan atas. Tombol ini hanya tampil bila Anda punya hak akses Setujui. Jendela yang muncul hanya punya satu isian:",
    actions: ["Kembali", "Buka Lagi"],
    groups: [
      {
        fields: [
          { label: "Alasan", type: "textarea", sample: "Solar Keluar SK-2702-0113 salah liter, seharusnya 250 L", need: "wajib", how: "Kenapa bulan ini perlu dibuka, 10 sampai 255 huruf. Alasan ini tampil di kotak kuning pada rincian bulan dan tersimpan di [[Riwayat]] bersama nama Anda.", example: "sebut nomor transaksi yang akan diperbaiki, supaya orang lain tahu apa yang berubah.", avoid: "alasan umum seperti \"ada koreksi data\"." },
        ],
      },
    ],
  },
};
