/** Data diagram dan panduan isian. Nama tangki, unit, dan angka di sini rekaan. */
export const DIAGRAMS = {
  alur: {
    title: "Dari mengukur tangki sampai kunci terbuka",
    desc: "Petugas sonding mengukur isi tangki lalu mengisi hasilnya. Begitu tersimpan, Solar Keluar dan Transfer hari itu bisa dicatat. Sistem membandingkan hasil ukur dengan stok sistem; bila selisihnya melewati toleransi, pengawas menelusuri penyebabnya.",
    lanes: ["Petugas pengisian", "Petugas sonding", "Sistem", "Pengawas"],
    nodes: [
      { id: "ukur", col: 0, row: 1, no: 1, title: "Ukur isi tangki", sub: "Sebelum pengisian pertama pagi itu", icon: "dipstick" },
      { id: "isi", col: 1, row: 1, no: 2, title: "Isi form sonding", sub: "Semua tangki sekaligus", icon: "form", kind: "focus" },
      { id: "buka", col: 2, row: 0, no: 3, title: "Kunci hari ini terbuka", sub: "Solar Keluar dan Transfer bisa dicatat", icon: "unlock" },
      { id: "cek", col: 1, row: 2, title: "Selisih dalam toleransi?", kind: "decision" },
      { id: "ok", col: 2, row: 2, title: "OK", sub: "Selesai", kind: "state", tone: "success" },
      { id: "telusuri", col: 2, row: 3, title: "SELISIH", sub: "Telusuri ukuran dan transaksinya", kind: "state", tone: "error" },
    ],
    edges: [
      { from: "ukur", to: "isi" },
      { from: "isi", to: "buka", path: "vh", label: "tersimpan" },
      { from: "isi", to: "cek" },
      { from: "cek", to: "ok", label: "Ya" },
      { from: "cek", to: "telusuri", path: "vh", label: "Tidak" },
    ],
  },
  selisih: {
    title: "Yang diperiksa saat statusnya SELISIH",
    desc: "Periksa hasil ukurnya dulu. Bila salah, ubah sondingnya. Bila hasil ukur benar, periksa apakah semua transaksi hari itu sudah dicatat. Bila semuanya benar dan selisihnya tetap ada, ajukan Opname Solar.",
    nodes: [
      { id: "mulai", col: 0, row: 0, title: "SELISIH", sub: "Melewati toleransi", kind: "state", tone: "error" },
      { id: "ukuran", col: 1, row: 0, title: "Hasil ukurnya benar?", kind: "decision" },
      { id: "transaksi", col: 2, row: 0, title: "Semua transaksi sudah benar?", kind: "decision" },
      { id: "opname", col: 3, row: 0, title: "Ajukan Opname Solar", sub: "Selisihnya memang nyata", icon: "check", kind: "focus", href: "/dokumentasi/fuel-opname" },
      { id: "ubah", col: 1, row: 1, title: "Ubah sonding", sub: "Selama belum terkunci", icon: "edit" },
      { id: "catat", col: 2, row: 1, title: "Lengkapi transaksinya", sub: "Selisih dihitung ulang sendiri", icon: "form" },
    ],
    edges: [
      { from: "mulai", to: "ukuran" },
      { from: "ukuran", to: "transaksi", label: "Ya" },
      { from: "transaksi", to: "opname", label: "Ya" },
      { from: "ukuran", to: "ubah", label: "Tidak" },
      { from: "transaksi", to: "catat", label: "Belum" },
    ],
  },
};

export const FORMS = {
  input: {
    title: "Input Sonding",
    open: "Buka [[Sonding Tutup]], lalu klik [[+ Input Sonding]]. Semua tangki cabang yang sedang Anda buka tampil sekaligus. Cukup isi tangki yang sudah diukur; tangki yang dikosongkan dilewati.",
    actions: ["Batal", "Simpan (2 tangki)"],
    groups: [
      {
        title: "Hari yang ditutup",
        fields: [
          { label: "Hari operasional ditutup", type: "date", sample: "05/02/2027", need: "wajib", how: "Hari yang baru selesai, **bukan** tanggal Anda mengukur. Terisi sendiri dengan hari terakhir yang masih ada tangki belum diukur, dicari sampai 7 hari ke belakang. Tombol [[‹]] dan [[›]] memindahkan satu hari. Periodenya tertulis di samping, misalnya 05-02-2027 07.00 – 06-02-2027 06.59 WITA.", example: "mengukur tanggal 6 Februari pagi berarti memilih 5 Februari.", avoid: "mengganti tanggal setelah mulai mengisi. Semua isian yang belum disimpan akan kosong lagi." },
        ],
      },
      {
        title: "Satu baris untuk tiap tangki",
        note: "Di ponsel, tiap tangki tampil sebagai satu kartu. Kolom **Sonding** di sana tertulis **Tinggi sonding (cm)** atau **Liter sonding**.",
        fields: [
          { label: "Tangki", type: "readonly", sample: "TK-01", need: "otomatis", half: true, how: "Kode dan nama tangki. Cocokkan dengan kode di badan tangki sebelum mengetik angkanya." },
          { label: "Kapasitas", type: "readonly", sample: "20.000", unit: "L", need: "otomatis", half: true, how: "Isi penuh tangki menurut Master Fuel. Dipakai untuk menghitung toleransi." },
          { label: "Sonding", type: "number", sample: "82", unit: "cm", need: "wajib", how: "Hasil ukur Anda. Satuan di ujung kotak mengikuti tangki: **cm** untuk tangki yang punya tera atau tabel ukur, **L** untuk tangki yang belum punya keduanya. Tangki kosong diisi 0. Koma dipakai untuk pecahan.", example: "82,5 untuk delapan puluh dua setengah cm.", avoid: "mengetik liter di tangki yang satuannya cm, atau sebaliknya." },
          { label: "Liter", type: "readonly", sample: "12.300,00", unit: "L", need: "otomatis", half: true, how: "Isi tangki dalam liter, dihitung dari cm beberapa saat setelah Anda berhenti mengetik. Bila angkanya tidak masuk akal, periksa lagi cm yang diketik." },
          { label: "Stok sistem", type: "readonly", sample: "12.360,00", unit: "L", need: "otomatis", half: true, how: "Stok tangki menurut catatan transaksi, pada penutupan hari operasional yang dipilih." },
          { label: "Selisih", type: "readonly", sample: "−60,00", unit: "L", need: "otomatis", half: true, how: "Liter dikurangi Stok sistem. Minus berarti isi tangki lebih sedikit dari catatan." },
          { label: "Status", type: "readonly", sample: "OK", need: "otomatis", half: true, how: "Perkiraan sebelum disimpan: **OK** atau **SELISIH**. Angka resminya dihitung ulang saat disimpan. Keduanya tetap bisa disimpan." },
          { label: "Catatan / hasil", type: "text", sample: "Diukur setelah pengisian DT-101 pukul 06.20", need: "opsional", how: "Hal yang perlu diketahui pemeriksa, paling panjang 500 huruf. Catatan hanya bisa diisi di form ini dan tidak bisa diganti setelah disimpan. Bila tangki itu diopname, catatan ini ikut tampil di opnamenya. Setelah [[Simpan]], hasil tiap tangki muncul di kolom yang sama." },
          { label: "Foto", type: "upload", sample: "foto-tk01.jpg", need: "opsional", how: "Foto tongkat ukur sebagai bukti. Di ponsel, tombol ini membuka kamera. Satu foto per tangki, format JPG atau PNG, paling besar 10 MB. Setelah dipilih, tombolnya berubah menjadi [[Foto dipilih]].", avoid: "menunda foto. Foto hanya bisa ditambahkan saat sonding pertama kali disimpan." },
        ],
      },
    ],
  },
  harian: {
    title: "Sonding Tutup: satu baris di tab Sonding",
    open: "Pakai cara ini bila hanya satu atau dua tangki yang perlu diisi. Kotak isian muncul di baris tangki yang belum disonding, selama harinya sudah bisa diisi dan Anda punya hak akses Tambah.",
    actions: ["Simpan"],
    groups: [
      {
        fields: [
          { label: "Hari operasional ditutup", type: "date", sample: "05/02/2027", need: "wajib", how: "Terisi sendiri dengan hari operasional kemarin. Pilih tanggal lain untuk melihat atau mengisi hari sebelumnya." },
          { label: "Input sonding", type: "number", sample: "82", unit: "cm", need: "wajib", half: true, how: "Hasil ukur dalam cm atau liter, sesuai satuan di ujung kotak. Kolom Liter di sampingnya ikut terisi. Di ponsel isian ini tertulis **Tinggi sonding (cm)** atau **Liter sonding**." },
          { label: "Foto", type: "upload", sample: "Foto dipilih", need: "opsional", half: true, how: "Pilih fotonya sebelum klik [[Simpan]] di baris itu, karena tombolnya hilang setelah sonding tersimpan. Catatan tidak bisa diisi dari sini; pakai [[+ Input Sonding]] bila perlu catatan." },
        ],
      },
    ],
  },
  ubah: {
    title: "Ubah sonding TK-01",
    open: "Di tab [[Sonding]], klik [[Ubah]] pada baris tangkinya. Tombol ini hanya tampil bila Anda punya hak akses Ubah dan sondingnya belum terkunci oleh transaksi hari berikutnya.",
    actions: ["Batal", "Simpan perubahan"],
    groups: [
      {
        fields: [
          { label: "Tinggi sonding (cm)", type: "number", sample: "82", unit: "cm", need: "wajib", how: "Terisi angka yang lama. Ganti dengan hasil ukur yang benar. Untuk tangki tanpa tera, isian ini tertulis **Liter sonding**." },
          { label: "Alasan perubahan", type: "textarea", sample: "Salah ketik, tertulis 28 cm padahal di tongkat ukur 82 cm", need: "wajib", how: "Kenapa angkanya diubah, paling panjang 500 huruf. Nilai lama, nilai baru, alasan, dan nama Anda tersimpan di Riwayat.", avoid: "mengubah angka supaya selisihnya nol. Ubah hanya bila hasil ukurnya memang salah dicatat." },
        ],
      },
    ],
  },
  pengaturan: {
    title: "Pengaturan Sonding",
    open: "Buka [[Master]], pilih tab [[Tangki]], lalu gulir ke kartu **Pengaturan Sonding** di bawah tabel. Yang bisa mengubah hanya pengguna dengan hak akses Ubah di menu Master. Pengaturan ini berlaku untuk **semua cabang**.",
    actions: ["Simpan"],
    groups: [
      {
        fields: [
          { label: "Toleransi (% kapasitas)", type: "number", sample: "0,5", need: "wajib", half: true, how: "Batas selisih sonding yang dianggap wajar, dihitung dari kapasitas tangki. Isi 0 sampai 100. Status semua sonding, termasuk yang lama, langsung mengikuti angka baru.", example: "0,5% dari tangki 20.000 L = ±100 L." },
          { label: "Wajib sonding mulai hari operasional", type: "date", sample: "01/02/2027", need: "opsional", half: true, how: "Hari pertama yang wajib disonding. Sejak itu, Solar Keluar dan Transfer ditolak bila sonding hari sebelumnya belum diisi. Dikosongkan berarti kunci belum aktif.", example: "diisi 1 Februari, maka transaksi 2 Februari butuh sonding 1 Februari.", avoid: "mengisi tanggal yang sudah lewat sebelum sondingnya lengkap. Tangki yang sonding kemarinnya kosong langsung terkunci." },
          { label: "Toleransi penerimaan (%)", type: "number", sample: "0,3", need: "wajib", half: true, how: "Batas kekurangan saat solar diterima, dihitung dari liter surat jalan. Isi 0 sampai 5, paling banyak 2 angka di belakang koma. Dipakai di BAST dan tidak menambah stok. Persennya dikunci pada tiap [penerimaan](doc:fuel-penerimaan) saat diverifikasi, jadi penerimaan lama tidak ikut berubah.", example: "0,3% dari surat jalan 8.000 L = 24 L." },
          { label: "Ongkos angkut solar", type: "select", sample: "Masuk harga stok solar", need: "wajib", half: true, how: "Cara ongkos angkut dibukukan: **Masuk harga stok solar** atau **Langsung jadi beban**. Berlaku untuk penerimaan yang diverifikasi setelah pilihan ini diubah.", avoid: "mengubahnya tanpa persetujuan akuntan, karena harga stok solar ikut berubah." },
          { label: "Alasan perubahan (opsional)", type: "text", sample: "Sesuai hasil rapat cabang Februari", need: "opsional", how: "Kenapa pengaturan diubah, paling panjang 500 huruf. Tampil di tabel Riwayat perubahan di bawah kartu, bersama nama Anda." },
        ],
      },
    ],
  },
};
