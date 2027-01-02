/** Data diagram dan panduan isian. Nama cabang, tangki, dan pengguna di sini rekaan. */
export const DIAGRAMS = {
  kerja: {
    title: "Dari cabang dibuat sampai bisa dipakai bekerja",
    desc: "Admin fuel membuat cabang di Master, lalu mencentang pengguna yang boleh membukanya. Pengguna memilih cabang itu di tab Cabang, dan sejak saat itu Purchase Order, Solar Keluar, Stok, dan tab lain hanya menampilkan data cabang tersebut.",
    lanes: ["Admin fuel", "Pengguna"],
    nodes: [
      { id: "buat", col: 0, row: 0, no: 1, title: "Buat cabang", sub: "Kode, nama, dan awalan nomor PO", icon: "building" },
      { id: "izin", col: 1, row: 0, no: 2, title: "Centang pengguna", sub: "Siapa yang boleh membuka cabang", icon: "users" },
      { id: "pilih", col: 2, row: 1, no: 3, title: "Pilih cabang aktif", sub: "Sekali saja, diingat untuk akun Anda", icon: "user", kind: "focus" },
      { id: "kerja", col: 3, row: 1, no: 4, title: "Semua tab tersaring", sub: "Hanya data cabang aktif yang tampil", icon: "search", kind: "data" },
    ],
    edges: [
      { from: "buat", to: "izin" },
      { from: "izin", to: "pilih", path: "hv", label: "cabang diizinkan" },
      { from: "pilih", to: "kerja" },
    ],
  },
  pindah: {
    title: "Tangki TK-02 pindah cabang mulai 10 Februari",
    desc: "Sampai hari operasional 9 Februari semua transaksi TK-02 tercatat di cabang Utara. Mulai tanggal efektif 10 Februari transaksinya tercatat di cabang Selatan. Isi tangki ikut pindah tanpa perlu dicatat sebagai transfer.",
    nodes: [
      { id: "lama", col: 0, row: 0, title: "Cabang Utara", sub: "Transaksi sampai 9 Februari tetap di sini", icon: "building" },
      { id: "efektif", col: 1, row: 0, title: "Tanggal efektif", sub: "Hari operasional 10 Februari, mulai pukul 07.00", icon: "calendar", kind: "focus" },
      { id: "baru", col: 2, row: 0, title: "Cabang Selatan", sub: "Transaksi mulai 10 Februari masuk ke sini", icon: "building" },
      { id: "stok", col: 1, row: 1, title: "Isi tangki", sub: "Ikut pindah, liternya tidak berubah", icon: "fuel", kind: "data" },
    ],
    edges: [
      { from: "lama", to: "efektif" },
      { from: "efektif", to: "baru" },
      { from: "efektif", to: "stok" },
    ],
  },
};

export const FORMS = {
  pilih: {
    title: "Cabang",
    open: "Buka [[Fuel Management]], lalu tab [[Cabang]], tab pertama di menu Transaksi. Tidak ada tombol simpan: pilihan Anda langsung tersimpan dan muncul pemberitahuan \"Cabang aktif diubah.\"",
    groups: [
      {
        fields: [
          { label: "Cabang transaksi aktif", type: "select", sample: "Utara (awalan PO 9001)", need: "wajib", how: "Pilih cabang tempat Anda bekerja. Yang tampil hanya cabang yang diizinkan untuk Anda. Pilihan ini diingat untuk akun Anda di semua perangkat, sampai Anda menggantinya.", avoid: "mulai mencatat sebelum memeriksa isian ini. Tab lain tidak menampilkan nama cabang aktif." },
        ],
      },
    ],
  },
  cabang: {
    title: "Tambah Cabang",
    open: "Buka [[Master]], tab [[Cabang]], lalu klik [[+ Cabang]]. Untuk memperbaiki data, klik [[Ubah]] pada baris cabangnya.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Kode", type: "text", sample: "UTR", need: "wajib", half: true, how: "Singkatan 2 sampai 10 huruf: huruf, angka, atau tanda hubung. Otomatis menjadi huruf besar dan tidak boleh sama dengan cabang lain." },
          { label: "Nama cabang", type: "text", sample: "Utara", need: "wajib", half: true, how: "Nama yang dilihat petugas saat memilih cabang, 2 sampai 100 huruf." },
          { label: "Awalan PO (4 digit, unik)", type: "text", sample: "9001", need: "wajib", half: true, how: "Empat angka di depan nomor PO cabang ini. Tidak boleh sama dengan cabang lain. Terkunci begitu cabang ini punya PO, termasuk yang masih Draft, jadi pastikan dulu sebelum menyimpan.", example: "awalan 9001 menghasilkan nomor PO 9001-270001." },
          { label: "Alamat kirim default", type: "select", sample: "Site Contoh", need: "opsional", half: true, how: "Lokasi bongkar yang biasa dipakai cabang ini, dari tab Alamat Kirim di [Master Fuel](doc:fuel-master). Hanya keterangan di daftar cabang: alamat di form PO tetap dipilih sendiri." },
          { label: "PT pemilik solar", type: "select", sample: "PT Contoh Tambang", need: "opsional", how: "Perusahaan yang membeli dan memiliki solar di cabang ini. Stok, utang, dan biaya solarnya dicatat di buku PT ini. Sejak integrasi akuntansi dinyalakan, isian ini harus terisi sebelum penerimaan bisa diverifikasi dan bulan bisa ditutup. Terkunci setelah ada penerimaan yang dijurnal.", avoid: "menebak. Tanyakan ke tim akunting, karena salah PT berarti utangnya masuk ke buku perusahaan lain." },
          { label: "Aktif", type: "check", sample: "Aktif", need: "opsional", how: "Hilangkan centangnya bila cabang tidak dipakai lagi. Cabang nonaktif tidak bisa dipilih untuk transaksi, tetapi datanya masih bisa dilihat di Laporan." },
        ],
      },
    ],
  },
  user: {
    title: "User cabang Utara",
    open: "Di [[Master]], tab [[Cabang]], klik [[User]] pada baris cabangnya. Daftarnya berisi pengguna aktif yang punya hak akses ke salah satu menu Fuel.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Centang user yang boleh memilih cabang ini", type: "check", sample: "petugas01: petugas solar", need: "opsional", how: "Centang setiap orang yang bekerja di cabang ini dan hilangkan centang orang yang sudah pindah. Jumlahnya tertulis di kiri bawah. Satu orang boleh punya lebih dari satu cabang. Pengguna bertanda **(semua cabang)** selalu boleh, dicentang maupun tidak." },
        ],
      },
    ],
  },
  pindah: {
    title: "Pindah cabang tangki",
    open: "Di [[Master]], tab [[Tangki]], klik [[Pindah cabang]]. Selesaikan dulu semua catatan tangki itu di cabang lama; daftar periksanya ada di bagian 5.2.",
    actions: ["Batal", "Pindahkan"],
    groups: [
      {
        fields: [
          { label: "Tangki", type: "select", sample: "TK-02 — sekarang Utara", need: "wajib", half: true, how: "Pilih tangki yang dipindah. Yang tampil hanya tangki di tabel yang sedang terbuka. Bila tidak ada, kosongkan pencarian atau pindah halaman tabel dulu." },
          { label: "Cabang tujuan", type: "select", sample: "Selatan", need: "wajib", half: true, how: "Cabang aktif yang akan memakai tangki itu. Anda harus punya izin di cabang tujuan." },
          { label: "Tanggal efektif", type: "date", sample: "10/02/2027", need: "wajib", half: true, how: "Hari operasional pertama tangki dipakai cabang baru, dihitung sejak pukul 07.00. Terisi hari ini. Boleh tanggal yang akan datang, tidak boleh yang sudah lewat.", avoid: "memilih hari ini bila masih ada catatan cabang lama yang belum masuk." },
          { label: "Alasan (wajib)", type: "text", sample: "Tangki dipinjamkan ke site Selatan mulai 10 Februari", need: "wajib", half: true, how: "Kenapa tangki dipindah, paling panjang 500 huruf. Tersimpan di riwayat cabang tangki bersama nama Anda." },
        ],
      },
    ],
  },
};
