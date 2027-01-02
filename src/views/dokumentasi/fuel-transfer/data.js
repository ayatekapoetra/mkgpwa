/** Data diagram dan panduan isian. Nama tangki, unit, dan mitra di sini rekaan. */
export const DIAGRAMS = {
  jenis: {
    title: "Tiga jenis transfer dan akibatnya",
    desc: "Antar tangki mengurangi tangki asal dan menambah tangki tujuan. Supply ke mitra mengurangi tangki asal dan menambah piutang liter ke mitra. Terima dari mitra menambah tangki tujuan dan menambah utang liter ke mitra.",
    nodes: [
      { id: "asal1", col: 0, row: 0, title: "Tangki asal", sub: "Stok berkurang", icon: "fuel" },
      { id: "t1", col: 1, row: 0, title: "Antar tangki", sub: "Solar tetap milik sendiri", icon: "transfer", kind: "focus" },
      { id: "tuj1", col: 2, row: 0, title: "Tangki tujuan", sub: "Stok bertambah", icon: "fuel" },
      { id: "asal2", col: 0, row: 1, title: "Tangki asal", sub: "Stok berkurang", icon: "fuel" },
      { id: "t2", col: 1, row: 1, title: "Supply ke mitra", sub: "Dipinjamkan ke mitra", icon: "truck" },
      { id: "m2", col: 2, row: 1, title: "Mitra", sub: "Tercatat sebagai piutang", icon: "users", kind: "external" },
      { id: "m3", col: 0, row: 2, title: "Mitra", sub: "Tercatat sebagai utang", icon: "users", kind: "external" },
      { id: "t3", col: 1, row: 2, title: "Terima dari mitra", sub: "Dipinjam dari mitra", icon: "truck" },
      { id: "tuj3", col: 2, row: 2, title: "Tangki tujuan", sub: "Stok bertambah", icon: "fuel" },
    ],
    edges: [
      { from: "asal1", to: "t1", label: "keluar" }, { from: "t1", to: "tuj1", label: "masuk" },
      { from: "asal2", to: "t2", label: "keluar" }, { from: "t2", to: "m2", dash: true, label: "dikirim" },
      { from: "m3", to: "t3", dash: true, label: "dikirim" }, { from: "t3", to: "tuj3", label: "masuk" },
    ],
  },
  alur: {
    title: "Alur mencatat satu transfer",
    desc: "Petugas memindahkan solar lalu mengisi form. Sistem memeriksa apakah sonding tutup hari sebelumnya sudah diisi; bila belum, petugas mengisi sonding dulu. Bila sudah, transfer tersimpan, mendapat nomor TRF, dan kartu stok berubah saat itu juga.",
    lanes: ["Petugas tangki", "Sistem"],
    nodes: [
      { id: "isi", col: 0, row: 0, title: "Isi form Transfer", sub: "Jenis, tanggal, tangki, dan liter yang dipindahkan", icon: "form" },
      { id: "sonding", col: 2, row: 0, title: "Isi sonding dulu", sub: "Hari operasional sebelumnya", icon: "dipstick" },
      { id: "cek", col: 1, row: 1, title: "Sonding kemarin sudah ada?", kind: "decision" },
      { id: "simpan", col: 2, row: 1, title: "Transfer tersimpan", sub: "Dapat nomor TRF-YYMM-NNNN", icon: "ok", kind: "focus" },
      { id: "kartu", col: 3, row: 1, title: "Kartu stok berubah", sub: "Langsung, tanpa persetujuan", icon: "layer", kind: "data" },
    ],
    edges: [
      { from: "isi", to: "cek", path: "vh", label: "Simpan" },
      { from: "cek", to: "simpan", label: "Sudah" },
      { from: "cek", to: "sonding", path: "vh", label: "Belum", dash: true },
      { from: "sonding", to: "isi", path: "over", label: "lalu simpan lagi", dash: true },
      { from: "simpan", to: "kartu" },
    ],
  },
};

const TANGGAL = { label: "Tanggal", type: "date", sample: "05/02/2027", need: "wajib", half: true, how: "Tanggal solar dipindahkan. Terisi hari ini (WITA) dan tidak boleh melewati hari ini.", avoid: "mengisi tanggal Anda mengetik bila solarnya dipindahkan kemarin. Stok tiap hari akan salah." };

export const FORMS = {
  tambah: {
    title: "Transfer Solar",
    open: "Buka [[Transfer]], lalu klik [[+ Transfer]]. Isian yang tampil mengikuti jenis transfer: contoh di bawah memakai **Antar tangki**.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        title: "Data transfer",
        fields: [
          { label: "Jenis transfer", type: "toggle", options: ["Antar tangki", "Supply ke mitra", "Terima dari mitra"], sample: "Antar tangki", need: "wajib", how: "**Antar tangki** untuk memindahkan solar sendiri. **Supply ke mitra** bila solar Anda dipinjamkan ke pihak lain. **Terima dari mitra** bila Anda meminjam solar mereka.", avoid: "salah memilih jenis. Jenis tidak bisa diubah setelah disimpan; transfernya harus dihapus lalu dibuat ulang." },
          TANGGAL,
          { label: "Jam", type: "time", sample: "14:30", need: "opsional", half: true, how: "Jam solar dipindahkan. Isi bila pindahnya dini hari: jam sebelum 07.00 dihitung sebagai hari operasional sebelumnya. Bila kosong, transfer dihitung pada tanggal yang dipilih.", example: "pukul 03.00 tanggal 6 masuk ke hari operasional tanggal 5." },
          { label: "Jumlah", type: "number", unit: "L", sample: "2.500", need: "wajib", how: "Liter yang benar-benar pindah, dari meter pompa. Harus lebih dari 0, paling banyak 2 angka di belakang koma.", example: "1250,5 untuk seribu dua ratus lima puluh setengah liter." },
        ],
      },
      {
        title: "Dari dan ke mana",
        note: "Sebelum menyimpan, baca kotak biru di bawah form. Isinya menunjukkan stok mana yang akan berkurang dan bertambah, misalnya **Kartu stok TK-01 −2.500 L, TK-02 +2.500 L**.",
        fields: [
          { label: "Tangki asal", type: "toggle", options: ["TK-01", "TK-02", "TK-03"], sample: "TK-01", need: "bersyarat", when: "jenisnya Antar tangki atau Supply ke mitra", how: "Klik kode tangki yang solarnya berkurang. Yang tampil hanya tangki di cabang yang sedang Anda buka. Saldo tangki saat ini muncul di bawahnya." },
          { label: "Tangki tujuan", type: "toggle", options: ["TK-02", "TK-03", "TK-11"], sample: "TK-02", need: "bersyarat", when: "jenisnya Antar tangki atau Terima dari mitra", how: "Klik kode tangki yang solarnya bertambah. Untuk Antar tangki, tangki cabang lain boleh dipilih; tangki asal tidak muncul di daftar ini." },
          { label: "Mitra", type: "toggle", options: ["—"], sample: "—", need: "bersyarat", when: "jenisnya Supply ke mitra atau Terima dari mitra", how: "Klik kode pihak yang meminjam atau meminjamkan solar. Daftarnya dari [Mitra Transfer di Master Fuel](doc:fuel-master). Tidak tampil untuk Antar tangki." },
          { label: "Catatan", type: "textarea", sample: "Isi tangki lapangan untuk shift malam", need: "opsional", how: "Keterangan singkat supaya orang lain paham alasannya, paling panjang 255 huruf." },
        ],
      },
    ],
  },
  ubah: {
    title: "Ubah Transfer",
    open: "Buka transfernya, lalu klik [[Ubah]]. Isiannya sama dengan saat membuat, ditambah satu isian:",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Alasan perubahan", type: "textarea", sample: "Salah baca meter pompa, seharusnya 2.300 L", need: "wajib", how: "Kenapa data diubah, paling panjang 500 huruf. Alasan ini tampil di bagian Riwayat dan ikut tertulis di baris koreksi kartu stok.", avoid: "alasan yang tidak menjelaskan apa-apa, seperti \"salah\" atau \"revisi\"." },
        ],
      },
    ],
  },
};
