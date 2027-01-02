/** Data diagram dan panduan isian. Nama tangki, unit, dan angka di sini rekaan. */
export const DIAGRAMS = {
  orang: {
    title: "Dari sonding sampai stok disamakan",
    desc: "Petugas sonding mengukur tangki. Pengaju memilih tangki dan mengajukan opname. Penyetuju memeriksa selisihnya. Bila wajar, opname disetujui dan stok disamakan. Bila tidak, opname ditolak, pengaju memperbaiki sumber kesalahannya, lalu mengajukan lagi.",
    nodeW: 164,
    lanes: ["Petugas sonding", "Pengaju", "Penyetuju"],
    nodes: [
      { id: "ukur", col: 0, row: 0, no: 1, title: "Isi Sonding Tutup", sub: "Hasil ukur hari itu", icon: "dipstick" },
      { id: "ajukan", col: 1, row: 1, no: 2, title: "Ajukan opname", sub: "Angka terisi sendiri, pilih tangkinya", icon: "send" },
      { id: "baiki", col: 2, row: 1, title: "Perbaiki sumbernya", sub: "Transaksi atau sonding yang salah", icon: "edit" },
      { id: "periksa", col: 2, row: 2, no: 3, title: "Selisihnya wajar?", kind: "decision" },
      { id: "setuju", col: 3, row: 2, title: "Stok disamakan", sub: "Transaksi sampai hari itu terkunci", icon: "ok", kind: "focus" },
    ],
    edges: [
      { from: "ukur", to: "ajukan", path: "vh" },
      { from: "ajukan", to: "periksa", path: "vh", label: "diajukan" },
      { from: "periksa", to: "setuju", label: "Ya" },
      { from: "periksa", to: "baiki", label: "Tidak", dash: true },
      { from: "baiki", to: "ajukan", label: "ulangi", dash: true },
    ],
  },
  status: {
    title: "Status opname dan tombol yang memindahkannya",
    desc: "Opname yang diajukan berstatus Menunggu persetujuan. Dari situ bisa disetujui, ditolak, atau dibatalkan. Opname yang sudah disetujui masih bisa dibatalkan. Setelah ditolak atau dibatalkan, opname baru bisa diajukan untuk tangki dan hari yang sama.",
    nodes: [
      { id: "siap", col: 0, row: 0, title: "Sonding sudah ada", sub: "Hari operasional selesai", icon: "dipstick" },
      { id: "menunggu", col: 1, row: 0, title: "Menunggu persetujuan", sub: "Stok belum berubah", kind: "state", tone: "warning" },
      { id: "disetujui", col: 2, row: 0, title: "Disetujui", sub: "Stok sudah disamakan", kind: "state", tone: "success" },
      { id: "ditolak", col: 0, row: 1, title: "Ditolak", sub: "Stok tidak berubah", kind: "state", tone: "error" },
      { id: "dibatalkan", col: 2, row: 1, title: "Dibatalkan", sub: "Opname tidak berlaku lagi", kind: "state", tone: "default" },
    ],
    edges: [
      { from: "siap", to: "menunggu", label: "Ajukan" },
      { from: "menunggu", to: "disetujui", label: "Setujui" },
      { from: "menunggu", to: "ditolak", path: "vh", label: "Tolak" },
      { from: "menunggu", to: "dibatalkan", path: "vh", label: "Batalkan" },
      { from: "disetujui", to: "dibatalkan", label: "Batalkan" },
      { from: "ditolak", to: "siap", label: "ajukan lagi", dash: true },
    ],
  },
};

export const FORMS = {
  ajukan: {
    title: "Ajukan Opname Solar",
    open: "Buka [[Opname Solar]], lalu klik [[+ Ajukan Opname]]. Tidak ada liter yang diketik: Anda memilih hari dan tangki, sistem mengisi angkanya. Contoh di bawah menunjukkan satu baris tangki.",
    actions: ["Batal", "Ajukan 2 Tangki"],
    groups: [
      {
        title: "Hari opname",
        fields: [
          { label: "Hari operasional", type: "date", sample: "28/02/2027", need: "wajib", how: "Hari yang stoknya disamakan. Harinya harus sudah selesai, yaitu lewat pukul 07.00 keesokan harinya. Tanggal 1 sampai 10, isian ini menunjuk hari terakhir bulan lalu karena itulah yang dibutuhkan Tutup Bulan. Selebihnya menunjuk kemarin.", example: "opname akhir Februari memakai 28/02/2027, dan bisa diajukan mulai 1 Maret pukul 07.00." },
        ],
      },
      {
        title: "Satu baris untuk tiap tangki",
        fields: [
          { label: "Tangki", type: "check", sample: "TK-02", need: "wajib", how: "Kotak centang di depan kode tangki. Tangki yang siap sudah tercentang. Hapus centang tangki yang belum ingin diajukan. Kotaknya mati bila sondingnya belum ada, atau bila tertulis **Sudah diajukan: OPN-…**." },
          { label: "Stock (L)", type: "readonly", sample: "3.200,00", unit: "L", need: "otomatis", half: true, how: "Stok tangki menurut catatan transaksi pada penutupan hari itu. Merah bila minus; periksa kartu stoknya sebelum mengajukan." },
          { label: "Nilai Sonding (L)", type: "readonly", sample: "2.900,00", unit: "L", need: "otomatis", half: true, how: "Hasil ukur dari [Sonding Tutup](doc:fuel-sonding) hari itu. Bila belum ada, di sini muncul tautan [[Isi sonding]] yang membuka formnya untuk tangki dan tanggal yang tepat. Salah ukur dibetulkan di Sonding Tutup, bukan di sini." },
          { label: "Selisih (L)", type: "readonly", sample: "−300,00", unit: "L", need: "otomatis", how: "Nilai sonding dikurangi stock. Minus berarti isi tangki lebih sedikit dari catatan. Merah berarti melewati toleransi, dan toleransinya tertulis di bawahnya. Tetap bisa diajukan, tetapi telusuri dulu penyebabnya." },
        ],
      },
    ],
  },
  tolak: {
    title: "Tolak opname OPN-2702-0001",
    open: "Di rincian opname, klik [[Tolak]]. Tombol ini tampil untuk pengguna dengan hak akses Setujui selama statusnya Menunggu persetujuan.",
    actions: ["Kembali", "Tolak"],
    groups: [
      {
        fields: [
          { label: "Alasan", type: "textarea", sample: "Solar Keluar DT-101 tanggal 28 sore belum dicatat", need: "wajib", how: "Sebutkan yang harus diperbaiki, 10 sampai 255 huruf. Alasan ini tampil merah di rincian dan dibaca pengaju.", avoid: "alasan yang tidak bisa ditindaklanjuti, seperti \"angkanya salah\"." },
        ],
      },
    ],
  },
  batal: {
    title: "Batalkan opname OPN-2702-0001",
    open: "Di rincian opname, klik [[Batalkan]]. Dialognya menyebut akibatnya. Untuk opname yang sudah disetujui tertulis bahwa selisihnya dihapus dari kartu stok.",
    actions: ["Kembali", "Batalkan opname"],
    groups: [
      {
        fields: [
          { label: "Alasan", type: "textarea", sample: "Solar Keluar 200 L tanggal 28 belum tercatat saat opname", need: "wajib", how: "Kenapa opname dibatalkan, 10 sampai 255 huruf. Tersimpan di Riwayat bersama nama Anda. Untuk opname yang sudah disetujui, alasan ini juga tertulis di kartu stok." },
        ],
      },
    ],
  },
};
