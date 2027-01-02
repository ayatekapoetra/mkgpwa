/** Data diagram dan panduan isian. Nama supplier, tangki, nomor, dan angka di sini rekaan. */
export const DIAGRAMS = {
  alur: {
    title: "Alur satu penerimaan, dibagi per petugas",
    desc: "Petugas mengukur tangki sebelum dan sesudah bongkar, mengisi form, lalu mengajukan. Sistem menghitung liter dan selisihnya. Verifikator memeriksa: bila cocok, stok tangki bertambah; bila tidak, penerimaan ditolak, diperbaiki petugas, lalu diajukan lagi.",
    lanes: [{ label: "Petugas penerima", rows: 2 }, "Sistem", "Verifikator"],
    nodes: [
      { id: "awal", col: 0, row: 0, no: 1, title: "Ukur tangki sebelum bongkar", sub: "Sonding awal (cm)", icon: "dipstick" },
      { id: "akhir", col: 1, row: 0, no: 2, title: "Bongkar, lalu ukur lagi", sub: "Sonding akhir (cm)", icon: "dipstick" },
      { id: "isi", col: 2, row: 0, no: 3, title: "Isi form Terima Solar", sub: "Surat jalan, truk, tangki, hasil ukur, foto", icon: "form" },
      { id: "baiki", col: 1, row: 1, title: "Perbaiki lewat Edit", sub: "Sesuai alasan penolakan", icon: "edit" },
      { id: "hitung", col: 2, row: 2, title: "Hitung liter dan selisih", sub: "Stok belum berubah", icon: "calc" },
      { id: "stok", col: 3, row: 2, title: "Stok tangki bertambah", sub: "Status PO dihitung ulang, BAST bisa diunduh", icon: "layer", kind: "focus" },
      { id: "periksa", col: 2, row: 3, no: 4, title: "Angka, foto, dan surat jalan cocok?", kind: "decision" },
    ],
    edges: [
      { from: "awal", to: "akhir" },
      { from: "akhir", to: "isi" },
      { from: "isi", to: "hitung", label: "Ajukan Verifikasi" },
      { from: "hitung", to: "periksa" },
      { from: "periksa", to: "stok", path: "hv", label: "Verifikasi", focus: true },
      { from: "periksa", to: "baiki", path: "hv", label: "Tolak", dash: true },
      { from: "baiki", to: "isi", path: "hv", dash: true },
    ],
  },
  status: {
    title: "Status penerimaan dan tombol yang mengubahnya",
    desc: "Draft menjadi Menunggu verifikasi setelah diajukan. Verifikator mengubahnya menjadi Terverifikasi atau Ditolak. Penerimaan yang ditolak bisa diajukan ulang, dan yang terverifikasi bisa dikembalikan ke Menunggu verifikasi lewat Batal Verifikasi.",
    nodes: [
      { id: "draft", col: 0, row: 0, title: "Draft", sub: "Masih bisa diubah. Stok belum berubah", kind: "state", tone: "default" },
      { id: "tunggu", col: 1, row: 0, title: "Menunggu verifikasi", sub: "Terkunci. Stok belum berubah", kind: "state", tone: "warning" },
      { id: "verif", col: 2, row: 0, title: "Terverifikasi", sub: "Stok bertambah, BAST bisa diunduh", kind: "state", tone: "success" },
      { id: "tolak", col: 1, row: 1, title: "Ditolak", sub: "Bisa diubah lalu diajukan lagi", kind: "state", tone: "error" },
    ],
    edges: [
      { from: "draft", to: "tunggu", label: "Ajukan Verifikasi" },
      { from: "tunggu", to: "verif", label: "Verifikasi" },
      { from: "verif", to: "tunggu", path: "over", label: "Batal Verifikasi", dash: true },
      { from: "tunggu", to: "tolak", label: "Tolak", labelSide: "left" },
      { from: "tolak", to: "tunggu", label: "Ajukan Ulang", dash: true },
    ],
  },
};

export const FORMS = {
  tambah: {
    title: "Terima Solar",
    open: "Buka [[Penerimaan]], lalu klik [[+ Terima Solar]]. Siapkan surat jalan dan hasil ukur tangki sebelum dan sesudah bongkar. [[Simpan Draft]] juga meminta semua isian wajib, jadi form baru bisa disimpan setelah kedua ukuran ada.",
    actions: ["Batal", "Simpan Draft", "Ajukan Verifikasi"],
    groups: [
      {
        title: "Pengiriman",
        note: "Setelah PO dipilih, kotak biru muncul: **Qty PO 16.000 L · sudah diterima (terverifikasi) 0 L · sisa 16.000 L · Status pengiriman: Belum diterima**. Cocokkan dengan surat jalan sebelum lanjut.",
        fields: [
          { label: "PO", type: "select", sample: "1200-270012 · PT Contoh Energi", need: "wajib", how: "PO yang solarnya datang. Yang tampil hanya PO di cabang yang sedang Anda buka, sudah disetujui, dan belum ditutup.", avoid: "salah memilih PO. Setelah disimpan, PO tidak bisa diganti lagi." },
          { label: "Tanggal terima", type: "date", sample: "05/02/2027", need: "wajib", half: true, how: "Tanggal solar dibongkar ke tangki. Terisi hari ini (WITA) dan tidak boleh melewati hari ini. Stok akan bertambah pada tanggal ini, bukan pada tanggal verifikasi." },
          { label: "Transportir", type: "select", sample: "CV Contoh Angkutan", need: "wajib", half: true, how: "Perusahaan yang mengangkut, sesuai surat jalan. Bila namanya tidak ada, minta admin menambahkannya di [Master Fuel](doc:fuel-master)." },
          { label: "No. Plat", type: "text", sample: "DD 1234 XX", need: "wajib", half: true, how: "Nomor polisi truk tangki yang datang, paling panjang 20 huruf. Lihat langsung di truknya, lalu cocokkan dengan surat jalan." },
          { label: "Qty surat jalan", type: "number", unit: "L", sample: "8.000", need: "wajib", half: true, how: "Liter yang tertulis di surat jalan untuk truk ini. Angka ini hanya pembanding; stok bertambah dari hasil ukur tangki.", avoid: "mengisi jumlah pesanan di PO bila truk hanya membawa sebagian." },
          { label: "T2 kompartemen 1", type: "number", unit: "cm", sample: "142,5", need: "wajib", half: true, how: "Ukuran T2 kompartemen pertama truk, dalam cm. Disimpan sebagai data pengiriman dan tidak ikut menghitung liter." },
          { label: "T2 kompartemen 2", type: "number", unit: "cm", sample: "141,8", need: "opsional", half: true, how: "Ukuran T2 kompartemen kedua. Kosongkan bila truk hanya punya satu kompartemen." },
        ],
      },
      {
        title: "Sonding tangki tujuan",
        note: "Sonding adalah mengukur tinggi solar di dalam tangki dengan tongkat ukur, dalam cm. Pakai koma untuk angka di belakang koma, misalnya **132,2**.",
        fields: [
          { label: "No. Tangki", type: "toggle", options: ["TK-01", "TK-02", "TK-03"], sample: "TK-01", need: "wajib", how: "Klik tangki tempat solar dibongkar. Yang tampil hanya tangki aktif di cabang yang sedang Anda buka. Setelah diklik, muncul cara hitung dan kapasitasnya, misalnya **TK-01 · LINEAR 150 L/cm · kapasitas 30.000 L**.", avoid: "memilih tangki yang berbeda dari tangki yang diukur. Liternya akan salah dan stok masuk ke tangki yang salah." },
          { label: "Sonding awal", type: "number", unit: "cm", sample: "80", need: "wajib", half: true, how: "Tinggi solar tepat sebelum bongkar dimulai. Isi 0 bila tangki kosong." },
          { label: "= liter (otomatis)", type: "readonly", unit: "L", sample: "12.000,00", need: "otomatis", half: true, how: "Liter dari Sonding awal, dihitung memakai tera atau tabel kalibrasi tangki yang dipilih. Muncul setelah tangki dan kedua ukuran terisi." },
          { label: "Sonding akhir", type: "number", unit: "cm", sample: "132,2", need: "wajib", half: true, how: "Tinggi solar setelah bongkar selesai. Harus lebih besar dari Sonding awal." },
          { label: "= liter (otomatis)", type: "readonly", unit: "L", sample: "19.830,00", need: "otomatis", half: true, how: "Liter dari Sonding akhir. Bila melebihi kapasitas tangki, muncul peringatan. Bila lebih dari 1% di atas kapasitas, penerimaan tidak bisa disimpan." },
          { label: "Penambahan", type: "number", unit: "L", sample: "150", need: "opsional", half: true, how: "Koreksi liter yang tidak terlihat dari dua ukuran tadi, boleh plus atau minus. Biarkan 0 bila selama bongkar tidak ada solar lain yang keluar atau masuk tangki.", example: "150 L diisikan ke DT-101 saat bongkar masih berjalan. Isi 150.", avoid: "mengisi angka supaya hasilnya sama dengan surat jalan." },
          { label: "Keterangan penambahan", type: "text", sample: "Solar terpakai DT-101 saat bongkar", need: "bersyarat", half: true, when: "Penambahan bukan 0", how: "Dari mana angka Penambahan berasal, paling panjang 500 huruf. Verifikator memakai keterangan ini untuk memeriksa." },
        ],
      },
      {
        title: "Hasil",
        note: "Kotak hijau ini dihitung sistem setiap kali Anda mengubah angka. Cara hitungnya ada di [bagian 6](doc:#hitung).",
        fields: [
          { label: "Total masuk", type: "readonly", unit: "L", sample: "7.980,00", need: "otomatis", how: "Liter sonding akhir dikurangi liter sonding awal, ditambah Penambahan. Angka inilah yang menambah stok setelah diverifikasi." },
          { label: "Qty surat jalan", type: "readonly", unit: "L", sample: "8.000,00", need: "otomatis", how: "Disalin dari isian Qty surat jalan di atas supaya mudah dibandingkan." },
          { label: "Selisih vs surat jalan", type: "readonly", sample: "−20,00 L (−0,25%)", need: "otomatis", how: "Total masuk dikurangi Qty surat jalan. Minus berarti solar yang diterima lebih sedikit dari surat jalan. Hijau bila 0, jingga bila di bawah 1%, merah bila 1% atau lebih." },
        ],
      },
      {
        title: "Lampiran",
        fields: [
          { label: "Lampiran", type: "upload", sample: "surat-jalan.jpg", need: "opsional", how: "Klik [[+ Lampiran]] untuk memilih berkas atau [[Kamera]] untuk memotret. Format JPG, PNG, atau PDF, paling besar 10 MB per berkas, paling banyak 10 berkas. Sistem tidak mewajibkannya, tetapi verifikator memeriksa dari sini.", example: "foto surat jalan, foto tongkat ukur sebelum bongkar, dan foto tongkat ukur sesudah bongkar.", avoid: "mengajukan dulu baru melampirkan. Setelah diajukan, lampiran tidak bisa ditambah atau dihapus." },
        ],
      },
    ],
  },
  verifikasi: {
    title: "Verifikasi Penanggung Jawab BBM",
    open: "Buka penerimaan berstatus **Menunggu verifikasi**. Kotak ini ada di bawah lampiran dan hanya tampil untuk pemilik hak akses Setujui.",
    actions: ["Tolak", "Verifikasi"],
    groups: [
      {
        note: "Hanya dua isian ini yang bisa Anda koreksi sendiri. Bila PO, tanggal, tangki, atau angka sonding yang salah, klik [[Tolak]] supaya petugas memperbaikinya.",
        fields: [
          { label: "Penambahan (boleh dikoreksi)", type: "number", unit: "L", sample: "150", need: "opsional", how: "Terisi angka dari petugas. Ubah bila tidak cocok dengan catatan solar yang keluar atau masuk selama bongkar. Total masuk dihitung ulang saat Anda klik [[Verifikasi]], dan angka lama serta barunya tercatat di Riwayat." },
          { label: "Keterangan", type: "text", sample: "Solar terpakai DT-101 saat bongkar", need: "bersyarat", when: "Penambahan bukan 0", how: "Alasan angka Penambahan. Bila Anda mengubah angkanya, ubah juga keterangannya supaya sesuai." },
        ],
      },
    ],
  },
  tolak: {
    title: "Tolak penerimaan TR-2702-0003",
    open: "Di kotak verifikasi, klik [[Tolak]].",
    actions: ["Batal", "Tolak"],
    groups: [
      {
        fields: [
          { label: "Alasan penolakan", type: "textarea", sample: "Sonding akhir di form 142,2 cm, di foto tongkat ukur 132,2 cm. Mohon diperbaiki.", need: "wajib", how: "Sebutkan angka yang salah dan angka yang seharusnya, paling panjang 500 huruf. Petugas membaca alasan ini di atas form saat memperbaiki.", avoid: "alasan seperti \"salah\" atau \"cek lagi\". Petugas tidak tahu apa yang harus diperbaiki." },
        ],
      },
    ],
  },
  batal: {
    title: "Batalkan verifikasi TR-2702-0003?",
    open: "Buka penerimaan berstatus **Terverifikasi**, lalu klik [[Batal Verifikasi]] di kanan atas. Dialog menyebut liter yang akan dikeluarkan lagi dari stok.",
    actions: ["Kembali", "Batalkan verifikasi"],
    groups: [
      {
        fields: [
          { label: "Alasan", type: "textarea", sample: "Sonding akhir salah ketik, 142,2 cm seharusnya 132,2 cm", need: "wajib", how: "Kenapa verifikasi dibatalkan, antara 10 dan 255 huruf. Alasan ini tampil di atas halaman penerimaan dan tercatat di Riwayat." },
        ],
      },
    ],
  },
  tutup: {
    title: "Tutup PO 1200-270012",
    open: "Di kartu PO pada rincian penerimaan, klik [[Tutup PO (alasan)]]. Tombol yang sama ada di rincian [Purchase Order](doc:fuel-purchase-order).",
    actions: ["Batal", "Tutup PO"],
    groups: [
      {
        note: "PO yang ditutup tidak bisa dibuka lagi. Pastikan tidak ada penerimaan PO ini yang masih menunggu verifikasi.",
        fields: [
          { label: "Alasan penutupan", type: "textarea", sample: "Semua kiriman sudah datang, sisa 30 L adalah selisih ukur", need: "wajib", how: "Kenapa PO tidak akan menerima solar lagi, paling panjang 500 huruf. Alasan dan waktunya tampil di kartu PO." },
        ],
      },
    ],
  },
  bast: {
    title: "BAST (setelah terverifikasi)",
    open: "Kartu ini ada di sisi kanan rincian penerimaan, di bawah kartu PO. Tombolnya aktif setelah status **Terverifikasi**. Contoh memakai total masuk 7.920 L dan surat jalan 8.000 L.",
    actions: ["Unduh BAST PDF"],
    groups: [
      {
        fields: [
          { label: "Jumlah di BAST", type: "toggle", options: ["Sesuai aktual + toleransi (7.944,00 L)", "Sesuai qty surat jalan (8.000,00 L)"], sample: "Sesuai aktual + toleransi (7.944,00 L)", need: "wajib", how: "Jumlah liter yang dicetak dan dikalikan harga di BAST. Pilihan pertama memakai liter yang diterima ditambah toleransi, paling banyak sebesar surat jalan. Pilihan kedua memakai liter surat jalan apa adanya. Pilihan ini hanya mengubah PDF, bukan stok." },
        ],
      },
    ],
  },
};
