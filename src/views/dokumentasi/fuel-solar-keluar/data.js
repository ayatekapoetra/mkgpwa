/** Data diagram dan panduan isian. Kode tangki, unit, dan angka di sini rekaan. */
export const DIAGRAMS = {
  alur: {
    title: "Dari mengisi unit sampai stok berkurang",
    desc: "Petugas mengisi solar ke unit lalu mengisi form. Saat disimpan, sistem memeriksa apakah sonding tutup hari operasional sebelumnya sudah ada. Bila belum, petugas mengisi sonding dulu. Bila sudah, catatan mendapat nomor SK dan stok tangki langsung berkurang.",
    lanes: ["Petugas pengisian", "Sistem"],
    nodes: [
      { id: "isi", col: 0, row: 0, title: "Isi solar ke unit", sub: "Catat liter dan angka HM/KM", icon: "fuel" },
      { id: "form", col: 1, row: 0, title: "Isi form Solar Keluar", sub: "Scan QR unit, lalu isi sisanya", icon: "scan" },
      { id: "sonding", col: 3, row: 0, title: "Isi sonding dulu", sub: "Hari operasional sebelumnya", icon: "dipstick" },
      { id: "cek", col: 2, row: 1, title: "Sonding kemarin sudah ada?", kind: "decision" },
      { id: "simpan", col: 3, row: 1, title: "Solar Keluar tersimpan", sub: "Dapat nomor SK, stok tangki langsung berkurang", icon: "ok", kind: "focus" },
    ],
    edges: [
      { from: "isi", to: "form" },
      { from: "form", to: "cek", path: "vh", label: "Simpan" },
      { from: "cek", to: "simpan", label: "Sudah" },
      { from: "cek", to: "sonding", path: "vh", label: "Belum", dash: true },
      { from: "sonding", to: "form", path: "over", label: "lalu isi form lagi", dash: true },
    ],
  },
  unit: {
    title: "Dua cara memilih unit",
    desc: "Bila label QR di unit ada dan terbaca, pakai Scan QR Unit. Bila tidak, ketik kode unit lalu pilih dari daftar. Keduanya memunculkan kotak hijau berisi kode, nama, dan HM atau KM terakhir. Setelah unitnya dipastikan benar, lanjut ke isian berikutnya.",
    nodes: [
      { id: "ada", col: 0, row: 0, title: "Label QR ada dan terbaca?", kind: "decision" },
      { id: "scan", col: 1, row: 0, title: "Klik Scan QR Unit", sub: "Arahkan kamera ke label", icon: "scan" },
      { id: "ketik", col: 1, row: 1, title: "Ketik kode unit", sub: "Minimal 2 huruf, lalu pilih dari daftar", icon: "search" },
      { id: "kotak", col: 2, row: 0, title: "Kotak hijau muncul", sub: "Kode, nama, dan HM/KM terakhir", icon: "unit", kind: "focus" },
      { id: "lanjut", col: 3, row: 0, title: "Lanjut isi form", sub: "Jam, tangki, HM/KM, liter", icon: "form" },
    ],
    edges: [
      { from: "ada", to: "scan", label: "Ya" },
      { from: "ada", to: "ketik", path: "vh", label: "Tidak" },
      { from: "scan", to: "kotak" },
      { from: "ketik", to: "kotak", path: "hv" },
      { from: "kotak", to: "lanjut", label: "unit benar" },
    ],
  },
};

export const FORMS = {
  tambah: {
    title: "Solar Keluar",
    open: "Buka [[Solar Keluar]], lalu klik [[+ Solar Keluar]]. Di ponsel semua isian tersusun satu kolom dari atas ke bawah. Di laptop isiannya sama, hanya berdampingan.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        title: "Unit",
        fields: [
          { label: "Scan QR Unit", type: "scan", sample: "Scan QR Unit", need: "opsional", how: "Klik untuk membuka kamera, lalu arahkan ke label QR yang menempel di unit. Begitu terbaca, kamera menutup sendiri dan isian **Unit** terisi. Di laptop tombolnya bernama [[Scan QR]]." },
          { label: "Unit", type: "select", sample: "EX-001 · Excavator", need: "wajib", how: "Terisi sendiri setelah scan. Tanpa scan: ketik minimal 2 huruf kode atau nama unit, lalu pilih dari daftar. Daftarnya dari Master Equipment, hanya unit yang aktif. Pastikan kotak hijau di bawahnya menyebut unit yang benar.", avoid: "mengetik kode tanpa memilihnya dari daftar. Unit dianggap belum terisi." },
          { label: "Tanggal", type: "date", sample: "05/02/2027", need: "wajib", half: true, how: "Tanggal kalender saat solar diisikan. Terisi hari ini (WITA) dan tidak boleh melewati hari ini. Tanggal ini menentukan stok hari mana yang berkurang.", avoid: "memakai tanggal kemarin untuk pengisian lewat tengah malam." },
          { label: "Jam", type: "time", sample: "14:10", need: "wajib", half: true, how: "Jam solar diisikan, bukan jam mengetik. Terisi jam sekarang, jadi ubah bila Anda mencatat belakangan. Jam sebelum 07.00 otomatis dihitung ke hari operasional sebelumnya." },
        ],
      },
      {
        title: "Pengisian",
        note: "Sebelum menyimpan, baca tulisan kecil di dekat tombol [[Simpan]], misalnya **Langsung masuk kartu stok TK-01 (−330 L).** Tulisan itu menyebut tangki dan liter yang akan dikurangi.",
        fields: [
          { label: "Tangki sumber", type: "toggle", options: ["TK-01", "TK-02", "TK-03"], sample: "TK-01", need: "wajib", how: "Klik kode tangki atau fuel truck yang solarnya dipakai. Yang tampil hanya tangki aktif di cabang yang sedang Anda buka. Saldo tangki saat ini muncul di bawahnya." },
          { label: "HM/KM unit", type: "number", unit: "HM", sample: "4218,0", need: "wajib", how: "Angka yang tertera di meter unit saat diisi, lebih dari 0, paling banyak 2 angka di belakang koma. Satuannya berganti sendiri menjadi HM atau KM mengikuti jenis unit. Di bawahnya muncul selisih sejak isi terakhir.", example: "HM terakhir 4.210,5 dan Anda mengisi 4218. Tertulis **Selisih HM 7,5 sejak isi terakhir**.", avoid: "mengarang angka atau menyalin HM pengisian sebelumnya. Hitungan solar per jam akan salah." },
          { label: "Jumlah", type: "number", unit: "L", sample: "330", need: "wajib", how: "Liter yang masuk ke unit, dari meter pompa. Lebih dari 0, paling banyak 2 angka di belakang koma. Pakai koma untuk pecahan.", example: "330,5 untuk tiga ratus tiga puluh setengah liter.", avoid: "memakai titik sebagai koma. 330.125 dibaca tiga ratus tiga puluh ribu liter lebih." },
          { label: "Pekerjaan", type: "toggle", options: ["Mining", "Operation", "Barging", "Eksplorasi", "Rental"], sample: "Mining", need: "wajib", how: "Klik pekerjaan unit saat solar ini dipakai, pilih satu. Pilihan ini mengelompokkan pemakaian solar di laporan dan, sejak integrasi akuntansi dinyalakan, beban solarnya." },
          { label: "Catatan", type: "textarea", sample: "Operator shift malam, isi di lapangan", need: "opsional", how: "Keterangan yang perlu diketahui orang lain, paling panjang 255 huruf. Form ini tidak punya isian nama operator, jadi tulis di sini bila diperlukan." },
        ],
      },
    ],
  },
  ubah: {
    title: "Ubah Solar Keluar",
    open: "Klik [[Ubah]] di daftar atau di halaman rincian. Semua isian di atas tampil dengan data lama dan boleh diganti, ditambah satu isian:",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Alasan perubahan", type: "textarea", sample: "Salah baca meter pompa, seharusnya 300 L", need: "wajib", how: "Kenapa data diubah, paling panjang 500 huruf. Alasan ini tampil di bagian Riwayat dan ikut tertulis di baris koreksi kartu stok.", avoid: "alasan yang tidak menjelaskan apa-apa, seperti \"salah\" atau \"revisi\"." },
        ],
      },
    ],
  },
  hapus: {
    title: "Hapus Solar Keluar?",
    open: "Buka rinciannya lewat [[Lihat]], lalu klik [[Hapus]]. Muncul kotak dengan satu isian:",
    actions: ["Batal", "Hapus"],
    groups: [
      {
        fields: [
          { label: "Alasan", type: "textarea", sample: "Tercatat dua kali, yang benar SK-2702-0021", need: "wajib", how: "Kenapa catatan ini dihapus, paling panjang 500 huruf. Bila terhapus karena tercatat dua kali, sebutkan nomor yang benar supaya mudah ditelusuri." },
        ],
      },
    ],
  },
  label: {
    title: "Label QR Unit",
    open: "Buka [[Stok Solar]], lalu tab [[Label QR Unit]].",
    actions: ["Unduh PDF label (2)"],
    groups: [
      {
        fields: [
          { label: "Cari unit (kode / nama)", type: "select", sample: "DT-101 · Dump Truck", need: "wajib", how: "Ketik minimal 2 huruf, lalu klik unitnya. Unit masuk ke daftar di bawah isian ini. Ulangi untuk unit lain, paling banyak 200 unit sekali unduh. Klik tanda silang pada unit untuk mengeluarkannya dari daftar.", example: "pilih 8 unit sekaligus supaya satu lembar A4 terpakai penuh." },
        ],
      },
    ],
  },
};
