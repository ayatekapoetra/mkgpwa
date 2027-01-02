/** Data diagram dan panduan isian. Supplier, nomor PO, alamat, dan harga di sini rekaan. */
export const DIAGRAMS = {
  alur: {
    title: "Dari membuat PO sampai solar siap diterima",
    desc: "Pembuat PO mengisi form lalu mengajukannya. Penyetuju memeriksa: bila ditolak, PO kembali ke pembuat untuk diperbaiki; bila disetujui, pembuat mengunduh PDF dan mengirimkannya ke supplier. Supplier mengirim solar, lalu petugas penerima mencatat Penerimaan dari PO itu.",
    lanes: ["Pembuat PO", "Penyetuju PO", "Supplier", "Petugas penerima"],
    nodes: [
      { id: "isi", col: 0, row: 0, no: 1, title: "Isi form PO", sub: "Supplier, liter, tanggal kirim, harga, lampiran", icon: "form" },
      { id: "periksa", col: 1, row: 1, no: 2, title: "Isi PO sudah benar?", sub: "Harus orang lain, bukan pembuatnya", kind: "decision" },
      { id: "unduh", col: 2, row: 0, no: 3, title: "Kirim PDF ke supplier", sub: "Diunduh dari rincian PO", icon: "download", kind: "focus" },
      { id: "kirim", col: 3, row: 2, no: 4, title: "Solar dikirim", sub: "Sesuai tanggal dan alamat kirim di PO", icon: "truck", kind: "external" },
      { id: "terima", col: 3, row: 3, no: 5, title: "Catat Penerimaan", sub: "Pilih nomor PO ini", icon: "dipstick" },
    ],
    edges: [
      { from: "isi", to: "periksa", path: "vh", label: "Ajukan" },
      { from: "periksa", to: "isi", path: "vh", label: "Tolak", dash: true },
      { from: "periksa", to: "unduh", path: "hv", label: "Setujui" },
      { from: "unduh", to: "kirim", path: "hv" },
      { from: "kirim", to: "terima" },
    ],
  },
  status: {
    title: "Status PO dan tombol yang memindahkannya",
    desc: "Draft menjadi Menunggu persetujuan setelah diajukan. Dari situ PO menjadi Disetujui atau Ditolak; PO yang ditolak bisa diajukan lagi. PO yang disetujui bisa direvisi. Revisi yang disetujui maupun yang ditolak sama-sama kembali ke status Disetujui.",
    nodes: [
      { id: "draft", col: 0, row: 0, title: "Draft", sub: "Belum bernomor", kind: "state", tone: "default" },
      { id: "menunggu", col: 1, row: 0, title: "Menunggu persetujuan", sub: "Nomor PO keluar", kind: "state", tone: "warning" },
      { id: "setuju", col: 2, row: 0, title: "Disetujui", sub: "PDF bisa diunduh, solar bisa diterima", kind: "state", tone: "success" },
      { id: "revisi", col: 3, row: 0, title: "Revisi 1 · menunggu", sub: "PDF masih versi yang disetujui", kind: "state", tone: "warning" },
      { id: "tolak", col: 1, row: 1, title: "Ditolak", sub: "Alasannya tampil di rincian PO", kind: "state", tone: "error" },
    ],
    edges: [
      { from: "draft", to: "menunggu", label: "Ajukan" },
      { from: "menunggu", to: "setuju", label: "Setujui" },
      { from: "menunggu", to: "tolak", label: "Tolak", labelSide: "left" },
      { from: "tolak", to: "menunggu", label: "Ajukan lagi" },
      { from: "setuju", to: "revisi", label: "Ajukan Revisi" },
      { from: "revisi", to: "setuju", label: "Setujui / Tolak", labelSide: "bottom", dash: true },
    ],
    note: "Revisi yang ditolak kembali ke isi yang terakhir disetujui. Revisi yang disetujui memakai isi yang baru.",
  },
};

export const FORMS = {
  buat: {
    title: "Buat Purchase Order Solar",
    open: "Buka [[Fuel Management]] › [[Transaksi]], tab [[Purchase Order]], lalu klik [[+ Buat PO]]. Nomor PO, Dibuat oleh, dan TOP terisi sendiri dan tidak bisa diketik.",
    actions: ["Batal", "Simpan Draft", "Ajukan"],
    groups: [
      {
        fields: [
          { label: "Nomor PO", type: "readonly", sample: "Otomatis saat diajukan", need: "otomatis", half: true, how: "Nomor keluar saat PO pertama kali diajukan, misalnya 1200-270012. Selama masih draft, PO belum bernomor." },
          { label: "Tanggal PO", type: "date", sample: "05/02/2027", need: "wajib", half: true, how: "Tanggal yang tercetak di PO. Terisi hari ini (WITA) dan boleh diganti. Tanggal ini menentukan harga periode yang diambil dan dua angka tahun di nomor PO.", avoid: "mengganti tanggal setelah harga diketik sendiri. Bila ada harga periode untuk tanggal baru, ketikan Anda tertimpa." },
          { label: "Dibuat oleh", type: "readonly", sample: "Otomatis (user login)", need: "otomatis", how: "Nama akun yang sedang dipakai. Nama ini tercetak di PDF bagian Dibuat Oleh, dan orang ini tidak bisa menyetujui PO-nya sendiri." },
          { label: "Supplier BBM", type: "select", sample: "PT Contoh Energi", need: "wajib", how: "Pilih perusahaan penjual solar. Ketik sebagian kode atau namanya untuk mencari. Yang tampil hanya supplier aktif di [Master](doc:fuel-master). Setelah dipilih, TOP, harga dasar, OAT, dan tarif pajaknya ikut terisi." },
          { label: "TOP", type: "readonly", sample: "Tempo 30 hari", need: "otomatis", how: "Jangka waktu pembayaran ke supplier, diambil dari data supplier di Master. **Cash (tempo 0 hari)** berarti dibayar tunai. Bila salah, perbaiki di Master sebelum PO dibuat." },
          { label: "Nama barang", type: "text", sample: "Solar Industri", need: "wajib", how: "Nama barang yang tercetak di PO. Sudah terisi Solar Industri; ganti hanya bila supplier memakai nama lain. Paling panjang 100 huruf." },
          { label: "Qty (liter)", type: "number", unit: "L", sample: "10.000", need: "wajib", half: true, how: "Jumlah liter yang dipesan. Harus lebih dari 0, paling banyak 2 angka di belakang koma. Angka ini menjadi pembanding saat solar diterima.", example: "10000 atau 10.000 untuk sepuluh ribu liter." },
          { label: "Tanggal kirim", type: "date", sample: "08/02/2027", need: "wajib", half: true, how: "Tanggal Anda meminta solar tiba. Tercetak di PO sebagai \"Harap dikirim pada tanggal\". Tidak boleh sebelum tanggal PO." },
          { label: "Alamat kirim", type: "select", sample: "Gudang BBM Lokasi A", need: "wajib", how: "Pilih lokasi bongkar. Yang tercetak di PO adalah alamat lengkapnya. Bila hanya ada satu alamat aktif, isian ini langsung terisi. Alamat baru ditambahkan di [Master](doc:fuel-master), tab Alamat Kirim." },
        ],
      },
      {
        title: "Harga periode",
        note: "Kotak biru menyebut periode harga yang dipakai. Kotak kuning berarti harga untuk supplier dan tanggal itu belum ada di Master, jadi Anda mengetiknya sendiri.",
        fields: [
          { label: "Harga dasar (Rp/L)", type: "number", unit: "Rp", sample: "15000", need: "wajib", half: true, how: "Harga solar per liter sebelum pajak dan ongkos angkut. Terisi dari harga periode. Boleh ditimpa bila surat harga supplier berbeda; di bawahnya muncul tulisan kuning **diubah dari harga periode**. Harus lebih dari 0.", avoid: "mengetik harga yang sudah termasuk PPN. Pajaknya akan dihitung dua kali." },
          { label: "OAT / biaya angkut (Rp/L)", type: "number", unit: "Rp", sample: "500", need: "opsional", half: true, how: "Ongkos angkut per liter sebelum pajak. Terisi dari harga periode dan boleh ditimpa. Kosong berarti 0. Bila OAT tidak dicentang di data supplier, angka di sini tidak ikut dihitung." },
          { label: "Catatan", type: "textarea", sample: "Mohon hubungi petugas gudang sebelum tiba", need: "opsional", how: "Pesan untuk supplier, paling panjang 500 huruf. Catatan ikut tercetak di PO.", avoid: "menulis hal yang hanya untuk internal, misalnya alasan memilih supplier. Supplier ikut membacanya." },
        ],
      },
      {
        title: "Lampiran",
        fields: [
          { label: "+ Lampiran", type: "upload", sample: "surat-harga.pdf", need: "opsional", how: "Surat penawaran atau surat harga supplier, supaya penyetuju bisa mencocokkan angkanya. JPG, PNG, atau PDF, paling besar 10 MB per berkas dan paling banyak 10 berkas. Boleh memilih beberapa berkas sekaligus. Berkas dikirim setelah PO disimpan.", avoid: "mengajukan dulu baru melampirkan. Setelah diajukan, lampiran tidak bisa ditambah." },
        ],
      },
    ],
  },
  revisi: {
    title: "Revisi PO 1200-270012",
    open: "Buka PO berstatus Disetujui, lalu klik [[Revisi]]. Semua isian PO tampil seperti saat membuat dan bisa diubah, ditambah satu isian:",
    actions: ["Batal", "Ajukan Revisi"],
    groups: [
      {
        fields: [
          { label: "Alasan revisi", type: "textarea", sample: "Kebutuhan naik, qty dari 10.000 L menjadi 12.000 L", need: "wajib", how: "Sebutkan apa yang berubah dan kenapa. Penyetuju membacanya di kartu Riwayat. Paling panjang 400 huruf supaya terbaca utuh di sana.", avoid: "\"revisi\" atau \"perbaikan\" saja. Penyetuju tidak tahu apa yang harus diperiksa." },
        ],
      },
    ],
  },
  tolak: {
    title: "Tolak PO 1200-270012",
    open: "Buka PO yang menunggu persetujuan, lalu klik [[Tolak]].",
    actions: ["Batal", "Tolak PO"],
    groups: [
      {
        fields: [
          { label: "Alasan penolakan", type: "textarea", sample: "Harga dasar belum sesuai surat harga terbaru, seharusnya 15.200", need: "wajib", how: "Tulis apa yang salah dan angka yang benar, supaya pembuat bisa langsung memperbaikinya. Tampil di Riwayat, dan juga di kotak merah pada rincian PO bila yang ditolak bukan revisi. Paling panjang 500 huruf." },
        ],
      },
    ],
  },
  tutup: {
    title: "Tutup PO 1200-270012",
    open: "Buka PO yang disetujui, lalu klik [[Tutup PO (alasan)]] di kartu Penerimaan. Tombol yang sama ada di rincian Penerimaan solar.",
    actions: ["Batal", "Tutup PO"],
    groups: [
      {
        fields: [
          { label: "Alasan penutupan", type: "textarea", sample: "Sisa 50 L tidak dikirim lagi oleh supplier", need: "wajib", how: "Kenapa PO tidak menerima solar lagi. Tampil di kartu Penerimaan dan tidak bisa diubah. Paling panjang 500 huruf.", avoid: "menutup PO selagi ada penerimaan berstatus Menunggu. Penerimaan itu tidak bisa diverifikasi lagi." },
        ],
      },
    ],
  },
};
