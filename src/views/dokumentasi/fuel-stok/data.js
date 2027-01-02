/** Data diagram dan panduan isian. Kode tangki, nomor, dan angka di sini rekaan. */
export const DIAGRAMS = {
  sumber: {
    title: "Yang menambah dan mengurangi stok tangki",
    desc: "Saldo awal menjadi baris pertama kartu stok. Penerimaan yang sudah diverifikasi dan transfer masuk menambah stok. Solar Keluar dan transfer keluar mengurangi stok saat disimpan. Opname yang disetujui bisa menambah atau mengurangi stok.",
    nodes: [
      { id: "saldo", col: 0, row: 0, title: "Saldo awal", sub: "Baris pertama, diisi sekali", icon: "flag" },
      { id: "terima", col: 0, row: 1, title: "Penerimaan", sub: "Setelah diverifikasi", icon: "truck" },
      { id: "masuk", col: 0, row: 2, title: "Transfer masuk", sub: "Dari tangki lain atau mitra", icon: "transfer" },
      { id: "kartu", col: 1, row: 1, title: "Kartu stok tangki", sub: "Saldo terakhirnya tampil di kartu saldo", icon: "layer", kind: "focus" },
      { id: "keluar", col: 2, row: 0, title: "Solar Keluar", sub: "Saat disimpan", icon: "fuel" },
      { id: "trf", col: 2, row: 1, title: "Transfer keluar", sub: "Ke tangki lain atau mitra", icon: "transfer" },
      { id: "opname", col: 2, row: 2, title: "Opname", sub: "Setelah disetujui, menambah atau mengurangi", icon: "check" },
    ],
    edges: [
      { from: "saldo", to: "kartu", path: "hv", label: "titik mulai" },
      { from: "terima", to: "kartu", label: "menambah" },
      { from: "masuk", to: "kartu", path: "hv", label: "menambah" },
      { from: "kartu", to: "keluar", path: "vh", label: "mengurangi" },
      { from: "kartu", to: "trf", label: "mengurangi" },
      { from: "opname", to: "kartu", path: "hv", label: "menyesuaikan", dash: true },
    ],
  },
  saldo: {
    title: "Keadaan saldo awal satu tangki",
    desc: "Tangki baru belum punya saldo awal. Setelah saldo awal disimpan, angkanya masih bisa diubah selama belum ada transaksi lain. Begitu ada transaksi pertama, saldo awal terkunci.",
    nodes: [
      { id: "belum", col: 0, row: 0, title: "Belum ada saldo awal", sub: "Solar Keluar dan Transfer ditolak", kind: "state", tone: "warning" },
      { id: "ada", col: 1, row: 0, title: "Sudah ada", sub: "Masih bisa diubah", kind: "state", tone: "info" },
      { id: "kunci", col: 2, row: 0, title: "Terkunci", sub: "Tidak bisa diubah lagi", kind: "state", tone: "warning" },
    ],
    edges: [
      { from: "belum", to: "ada", label: "Simpan saldo awal" },
      { from: "ada", to: "kunci", label: "transaksi pertama" },
    ],
  },
};

export const FORMS = {
  awal: {
    title: "Saldo Awal",
    open: "Buka [[Stok Solar]], lalu tab [[Saldo Awal]]. Pilih tangkinya dulu, baru isian lain tampil. Yang muncul hanya salah satu dari **Sonding (cm)** atau **Liter (langsung)**, tergantung tangkinya.",
    actions: ["Simpan saldo awal"],
    groups: [
      {
        fields: [
          { label: "Tangki", type: "select", sample: "TK-01 · Tangki Utama", need: "wajib", how: "Pilih tangki di cabang yang sedang Anda buka. Tulisan **belum ada** atau **sudah ada** di belakang namanya menunjukkan apakah saldo awalnya pernah diisi. Kotak di bawahnya menyebut angka yang tersimpan." },
          { label: "Tanggal", type: "date", sample: "01/02/2027", need: "wajib", how: "Hari pertama stok tangki ini dicatat. Terisi 01-12-2026, yaitu tanggal paling awal yang boleh dipakai, jadi ganti ke tanggal Anda mengukur. Solar Keluar dan Transfer bertanggal sebelum ini akan ditolak.", avoid: "memakai tanggal yang akan datang. Semua transaksi sebelum tanggal itu tidak bisa disimpan." },
          { label: "Sonding (cm)", type: "number", unit: "cm", sample: "54", need: "bersyarat", when: "tangkinya punya tera atau tabel ukur", how: "Tinggi solar di tangki, hasil celupan tongkat ukur sebelum transaksi pertama. Boleh 0 bila tangkinya kosong. Liternya langsung tampil di bawah isian sebagai pratinjau.", example: "tera 150 L per cm dan tinggi 54 cm menjadi 8.100 L.", avoid: "angka yang lebih tinggi dari tangkinya. Liternya berhenti di kapasitas tangki tanpa peringatan." },
          { label: "Liter (langsung)", type: "number", unit: "L", sample: "", need: "bersyarat", when: "tangkinya tidak punya tera maupun tabel ukur, misalnya fuel truck", how: "Jumlah liter di dalam tangki, dari meter pompa atau perkiraan terbaik Anda. Boleh 0. Sistem tidak membandingkannya dengan kapasitas, jadi periksa angkanya sendiri." },
          { label: "Keterangan", type: "text", sample: "Diukur pukul 06.30, tongkat ukur baru", need: "opsional", how: "Cara atau waktu mengukur, paling panjang 255 huruf. Tulisan ini tampil di kolom Keterangan pada baris **Saldo awal** kartu stok." },
        ],
      },
    ],
  },
  ubah: {
    title: "Mengubah saldo awal",
    open: "Buka tab [[Saldo Awal]], lalu pilih tangki yang bertanda **sudah ada**. Isian terisi angka yang tersimpan. Bila muncul tulisan **Terkunci**, semua isian tidak bisa diubah.",
    actions: ["Ubah saldo awal"],
    groups: [
      {
        fields: [
          { label: "Tangki", type: "select", sample: "TK-01 · Tangki Utama", need: "wajib", how: "Pilih tangki yang saldo awalnya salah. Kotak di bawahnya menampilkan liter, sonding, dan tanggal yang tersimpan sekarang." },
          { label: "Tanggal", type: "date", sample: "01/02/2027", need: "wajib", how: "Ganti bila tanggal mulainya keliru. Pilih tanggal yang lebih awal bila transaksi lama ditolak karena mendahului saldo awal, dan pastikan angkanya memang isi tangki pada tanggal itu." },
          { label: "Sonding (cm)", type: "number", unit: "cm", sample: "54", need: "bersyarat", when: "tangkinya punya tera atau tabel ukur", how: "Ketik tinggi yang benar. Liternya dihitung ulang dengan tera tangki saat ini, jadi simpan ulang juga bila yang keliru adalah tera di Master Fuel." },
          { label: "Liter (langsung)", type: "number", unit: "L", sample: "", need: "bersyarat", when: "tangkinya tidak punya tera maupun tabel ukur", how: "Ketik jumlah liter yang benar, bukan selisihnya. Angka ini menggantikan angka lama." },
          { label: "Keterangan", type: "text", sample: "Salah baca tongkat ukur, diukur ulang", need: "opsional", how: "Sistem tidak menanyakan alasan perubahan, jadi tulis sebabnya di sini supaya orang lain yang membaca kartu stok paham." },
        ],
      },
    ],
  },
};
