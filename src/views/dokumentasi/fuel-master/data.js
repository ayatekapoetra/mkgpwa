/** Data diagram dan panduan isian. Nama supplier, tangki, model, mitra, dan harga di sini rekaan. */
export const DIAGRAMS = {
  urutan: {
    title: "Urutan mengisi data pertama kali",
    desc: "Cabang dibuat dan dipilih dulu, lalu tangki, lalu saldo awalnya; setelah itu Solar Keluar dan Transfer bisa dicatat. Di jalur lain, supplier diisi dulu, lalu harga periodenya, lalu alamat kirim dan transportir; setelah itu PO dan penerimaan bisa dibuat.",
    nodes: [
      { id: "cabang", col: 0, row: 0, no: 1, title: "Cabang", sub: "Dibuat, lalu dipilih sebagai cabang aktif", icon: "building", href: "/dokumentasi/fuel-cabang" },
      { id: "tangki", col: 1, row: 0, no: 2, title: "Tangki", sub: "Masuk ke cabang aktif Anda", icon: "fuel", kind: "focus" },
      { id: "saldo", col: 2, row: 0, no: 3, title: "Saldo awal", sub: "Diisi di Stok Solar", icon: "dipstick", href: "/dokumentasi/fuel-stok" },
      { id: "keluar", col: 3, row: 0, title: "Siap mencatat", sub: "Solar Keluar dan Transfer", icon: "ok", kind: "data" },
      { id: "supplier", col: 0, row: 1, no: 4, title: "Supplier", sub: "Identitas, tempo, dan tarif pajak", icon: "shop", kind: "focus" },
      { id: "harga", col: 1, row: 1, no: 5, title: "Harga Periode", sub: "Harga dasar dan OAT per rentang tanggal", icon: "money" },
      { id: "alamat", col: 2, row: 1, no: 6, title: "Alamat Kirim dan Transportir", icon: "truck" },
      { id: "po", col: 3, row: 1, title: "Siap memesan", sub: "Purchase Order dan Penerimaan", icon: "ok", kind: "data" },
    ],
    edges: [
      { from: "cabang", to: "tangki" }, { from: "tangki", to: "saldo" }, { from: "saldo", to: "keluar" },
      { from: "supplier", to: "harga" }, { from: "harga", to: "alamat" }, { from: "alamat", to: "po" },
    ],
    note: "Kotak bertuliskan Siap menandai transaksi yang baru bisa dikerjakan setelah data di sebelah kirinya lengkap. Mitra Transfer dan Fuel Rate boleh menyusul: mitra dipakai saat pinjam-meminjam solar, fuel rate dipakai di laporan efisiensi.",
  },
  harga: {
    title: "Dari mana harga di PO berasal",
    desc: "Saat PO dibuat, tarif pajak diambil dari Supplier, sedangkan harga dasar dan OAT diambil dari Harga Periode yang berlaku pada tanggal PO. Setelah PO disimpan, tarif dan harganya ikut tersimpan di PO dan tidak berubah walaupun master diubah.",
    nodes: [
      { id: "supplier", col: 0, row: 0, title: "Supplier", sub: "Tarif pajak, pembulatan, dan tempo", icon: "shop" },
      { id: "periode", col: 0, row: 1, title: "Harga Periode", sub: "Yang berlaku pada tanggal PO", icon: "calendar" },
      { id: "form", col: 1, row: 0, title: "Form PO", sub: "Menghitung harga per liter", icon: "calc", kind: "focus" },
      { id: "po", col: 2, row: 0, title: "PO tersimpan", sub: "Tarif dan harga ikut disimpan, tidak berubah lagi", icon: "lock", kind: "data" },
    ],
    edges: [
      { from: "supplier", to: "form", label: "tarif" },
      { from: "periode", to: "form", path: "hv", label: "harga dasar dan OAT" },
      { from: "form", to: "po", label: "Simpan" },
    ],
  },
};

const PERSEN = "Persennya boleh diubah dari angka standar, asal 0 sampai 100 dan paling banyak 4 angka di belakang koma.";

export const FORMS = {
  supplier: {
    title: "Tambah Supplier",
    open: "Buka tab [[Supplier]], lalu klik [[+ Tambah Supplier]]. Contoh di bawah memakai pilihan **Pemasok baru**. Untuk memperbaiki data, klik ikon pensil di kolom Aksi; isiannya sama, hanya tanpa pilihan Pemasok.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        title: "Identitas",
        note: "Supplier solar memakai daftar yang sama dengan Master Pemasok. Nama, alamat, kontak, dan tempo yang Anda ubah di sini ikut berubah di sana. Bila memilih pemasok yang sudah ada, isian nama sampai No. CP tidak tampil karena datanya sudah ada.",
        fields: [
          { label: "Pemasok", type: "toggle", options: ["Pilih pemasok yang sudah ada", "Pemasok baru"], sample: "Pemasok baru", need: "wajib", how: "Cek dulu apakah supplier itu sudah ada di Master Pemasok. Bila sudah, pilih **Pilih pemasok yang sudah ada** supaya datanya tidak ganda. Pilihan ini hanya tampil saat menambah." },
          { label: "Cari pemasok", type: "select", sample: "", need: "bersyarat", when: "memilih pemasok yang sudah ada", how: "Ketik kode atau namanya, lalu pilih dari daftar. Yang tampil hanya pemasok aktif yang belum terdaftar sebagai supplier BBM. Pemasok yang bertanda akun lain tampil, tetapi tidak bisa dipilih." },
          { label: "Saya konfirmasi menandai pemasok ini sebagai supplier BBM", type: "check", sample: "Saya konfirmasi", need: "bersyarat", when: "pemasok yang dipilih belum bertanda BBM", how: "Centang untuk menyetujui. Sesudahnya kategori pemasok itu di Master Pemasok menjadi Fuel, dan utangnya dicatat sebagai utang solar.", avoid: "mencentang untuk pemasok yang sebenarnya menjual suku cadang atau barang lain." },
          { label: "Kode", type: "readonly", sample: "SP… (otomatis)", need: "otomatis", how: "Dibuat sistem saat disimpan: huruf SP diikuti nomor urut berikutnya. Untuk pemasok yang sudah ada, kodenya mengikuti Master Pemasok." },
          { label: "Nama pemasok", type: "text", sample: "PT Contoh Energi", need: "wajib", how: "Nama resmi sesuai faktur, paling panjang 100 huruf. Sistem menolak nama yang sama dengan pemasok lain; huruf besar, titik, dan awalan PT tidak dianggap pembeda.", example: "\"PT. Contoh Energi\" dan \"contoh energi\" dianggap sama." },
          { label: "Alamat", type: "textarea", sample: "Jl. Contoh No. 1, Kota Contoh", need: "opsional", how: "Alamat kantor supplier, paling panjang 200 huruf. Ini bukan alamat tujuan kirim solar." },
          { label: "Telepon", type: "text", sample: "0400-000000", need: "opsional", half: true, how: "Nomor telepon kantor, paling panjang 18 huruf." },
          { label: "Email", type: "text", sample: "sales@contoh.co.id", need: "opsional", half: true, how: "Alamat email lengkap dengan tanda @ dan titik. Yang tidak lengkap ditolak." },
          { label: "Nama CP", type: "text", sample: "Bagian Penjualan", need: "opsional", half: true, how: "Orang atau bagian yang dihubungi saat memesan, paling panjang 100 huruf." },
          { label: "No. CP", type: "text", sample: "0800-000000", need: "opsional", half: true, how: "Nomor telepon kontak itu, paling panjang 20 huruf." },
          { label: "Tempo pembayaran", type: "number", unit: "hari", sample: "30", need: "opsional", how: "Jangka waktu bayar menurut perjanjian, angka bulat 0 sampai 3650. Tempo ikut tersimpan di setiap PO baru.", avoid: "membiarkan kosong bila ada perjanjian tempo. Kosong disimpan sebagai 0 hari dan mengganti tempo lama di Master Pemasok." },
        ],
      },
      {
        title: "Elemen harga satuan",
        note: `Centang pajak dan biaya yang memang ditagih supplier. Supplier baru belum punya centang satu pun. ${PERSEN} Tombol [[Kembalikan ke standar]] hanya mengembalikan angka persennya, bukan centangnya.`,
        fields: [
          { label: "Harga dasar (wajib)", type: "check", sample: "Selalu dihitung", need: "otomatis", how: "Selalu tercentang. Angkanya tidak diisi di sini, tetapi di tab [[Harga Periode]] atau di PO." },
          { label: "PPN", type: "check", sample: "11%", need: "opsional", how: "Pajak pertambahan nilai, dihitung dari harga dasar. Persen standarnya 11." },
          { label: "PBBKB", type: "check", sample: "7,5%", need: "opsional", how: "Pajak bahan bakar kendaraan bermotor, dihitung dari harga dasar. Standarnya 7,5; tarifnya bisa berbeda di tiap daerah, jadi cocokkan dengan faktur supplier." },
          { label: "PPh22", type: "check", sample: "0,3%", need: "opsional", how: "Pajak yang dipungut supplier, dihitung dari harga dasar dan menambah harga. Persen standarnya 0,3." },
          { label: "OAT", type: "check", sample: "Ongkos angkut per liter", need: "opsional", how: "Centang bila supplier menagih ongkos angkut. Nilainya dalam Rp per liter dan diisi di Harga Periode atau PO. Bila tidak dicentang, ongkos angkut yang diketik di sana diabaikan." },
          { label: "PPN Jasa", type: "check", sample: "11%", need: "opsional", how: "Pajak atas ongkos angkut. Hanya bernilai bila OAT juga dicentang. Persen standarnya 11." },
          { label: "PPh23 (mengurangi)", type: "check", sample: "2%", need: "opsional", how: "Pajak yang dipotong dari ongkos angkut, jadi mengurangi harga. Hanya bernilai bila OAT juga dicentang. Persen standarnya 2." },
          { label: "Iuran Migas", type: "check", sample: "0,25%", need: "opsional", how: "Iuran yang ditagihkan supplier, dihitung dari harga dasar. Persen standarnya 0,25." },
          { label: "Pembulatan harga satuan ke rupiah", type: "toggle", options: ["Ya", "Tidak"], sample: "Ya", need: "wajib", how: "Pilih **Ya** bila harga per liter di faktur supplier tidak memakai sen. Pilih **Tidak** bila faktur memakai sen. Pilihan awalnya Tidak.", avoid: "asal memilih. Selisih beberapa sen per liter menjadi ribuan rupiah dalam satu PO." },
        ],
      },
      {
        title: "Simulasi harga",
        note: "Alat hitung untuk mencocokkan tarif dengan faktur supplier. Hasilnya muncul sendiri di bawah ketiga isian ini dan **tidak disimpan**.",
        fields: [
          { label: "Harga dasar (Rp/L)", type: "number", unit: "Rp", sample: "10000", need: "opsional", half: true, how: "Harga dasar dari faktur atau penawaran supplier. Saat form dibuka sudah terisi angka contoh, jadi ganti dulu dengan angka faktur Anda." },
          { label: "OAT (Rp/L)", type: "number", unit: "Rp", sample: "500", need: "opsional", half: true, how: "Ongkos angkut per liter. Hanya ikut dihitung bila OAT dicentang." },
          { label: "Qty (liter)", type: "number", unit: "L", sample: "8000", need: "opsional", how: "Jumlah liter untuk menghitung total. Bandingkan baris **Total** dengan nilai faktur. Bila berbeda, periksa centang, persen, dan pembulatannya." },
        ],
      },
    ],
  },
  transportir: {
    title: "Tambah Transportir",
    open: "Buka tab [[Transportir]], lalu klik [[+ Tambah Transportir]]. Transportir adalah perusahaan yang mengangkut solar, dan dipilih saat mencatat [Penerimaan](doc:fuel-penerimaan).",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Nama transportir", type: "text", sample: "PT Contoh Angkutan", need: "wajib", how: "Nama perusahaan di surat jalan, paling panjang 100 huruf. Nama yang sama dengan transportir lain ditolak. Bila supplier mengantar sendiri, daftarkan juga nama supplier itu di sini." },
          { label: "Alamat", type: "textarea", sample: "Jl. Contoh No. 2, Kota Contoh", need: "opsional", how: "Alamat kantor transportir, paling panjang 255 huruf." },
          { label: "Telepon", type: "text", sample: "0400-000001", need: "opsional", half: true, how: "Nomor yang dihubungi bila kiriman terlambat, paling panjang 30 huruf." },
          { label: "Nama CP", type: "text", sample: "Bagian Armada", need: "opsional", half: true, how: "Orang atau bagian yang mengatur pengiriman, paling panjang 100 huruf." },
        ],
      },
    ],
  },
  tangki: {
    title: "Tambah Tangki",
    open: "Periksa dulu [cabang aktif Anda](doc:fuel-cabang), karena tangki baru langsung masuk ke cabang itu. Lalu buka tab [[Tangki]] dan klik [[+ Tambah Tangki]]. Contoh memakai metode **Linear**.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        title: "Data tangki",
        fields: [
          { label: "Kode", type: "text", sample: "TK-01", need: "wajib", half: true, how: "Kode pendek yang tampil di semua form. Paling panjang 20 huruf; hanya huruf, angka, tanda - dan _, tanpa spasi. Otomatis menjadi huruf besar dan tidak boleh sama dengan tangki lain." },
          { label: "Nama tangki", type: "text", sample: "Tangki utama workshop", need: "wajib", half: true, how: "Nama yang mudah dikenali petugas, misalnya menurut lokasinya. Paling panjang 100 huruf." },
          { label: "Kapasitas (liter)", type: "number", unit: "L", sample: "20.000", need: "wajib", how: "Isi penuh tangki menurut sertifikat atau pelat tangki. Hasil hitung liter tidak pernah melebihi angka ini. Persen isi dan batas toleransi selisih juga dihitung dari sini." },
          { label: "Metode perhitungan", type: "select", sample: "Linear (tera per cm)", need: "wajib", how: "**Linear** untuk tangki berdinding tegak, yang setiap 1 cm-nya berisi liter yang sama. **Tabel kalibrasi** untuk tangki yang punya tabel ukur, misalnya silinder rebah. Bedanya dijelaskan di bagian 6.3." },
          { label: "Tera per cm (liter/cm)", type: "number", sample: "150", need: "bersyarat", when: "metodenya Linear", how: "Jumlah liter untuk setiap 1 cm tinggi solar, harus lebih dari 0. Ambil dari sertifikat tera.", example: "tangki kotak panjang 500 cm dan lebar 300 cm: 500 × 300 ÷ 1.000 = 150 liter per cm.", avoid: "memakai titik untuk desimal. Ketik 281,25, karena 1.250 dibaca seribu dua ratus lima puluh." },
        ],
      },
      {
        title: "Tabel kalibrasi (cm → liter)",
        note: "Kelompok ini menggantikan isian Tera bila metodenya **Tabel kalibrasi**. [[+ Tambah baris]] menambah satu titik, [[Kosongkan]] menghapus semuanya.",
        fields: [
          { label: "Tempel dari Excel", type: "textarea", sample: "0   0\n20   1.200\n40   3.600", need: "opsional", how: "Cara tercepat bila titiknya banyak. Salin dua kolom dari Excel (cm, lalu liter) dan tempel di sini. Isinya **menggantikan** seluruh tabel. Baris yang bukan angka, misalnya judul kolom, dilewati dan disebutkan. Bila tabelnya diketik di kotak ini, klik [[Terapkan tempelan]]." },
          { label: "cm", type: "number", unit: "cm", sample: "80", need: "bersyarat", when: "metodenya Tabel kalibrasi", half: true, how: "Tinggi solar pada titik itu. Tiap baris harus lebih besar dari baris sebelumnya. Titik terakhir harus setinggi tangki penuh, karena sonding di atasnya ditolak." },
          { label: "liter", type: "number", unit: "L", sample: "10.400", need: "bersyarat", when: "metodenya Tabel kalibrasi", half: true, how: "Isi tangki pada tinggi itu menurut tabel ukur. Harus naik terus dan tidak melebihi kapasitas. Paling sedikit dua titik." },
        ],
      },
      {
        title: "Uji hitungan",
        fields: [
          { label: "Uji tinggi (cm)", type: "number", unit: "cm", sample: "80", need: "opsional", how: "Ketik satu tinggi, lalu bandingkan liter yang muncul dengan sertifikat tangki. Lakukan untuk dua atau tiga tinggi sebelum menyimpan. Angka uji ini tidak disimpan." },
        ],
      },
    ],
  },
  sonding: {
    title: "Pengaturan Sonding",
    open: "Kartu ini ada di bagian bawah tab [[Tangki]] dan berlaku untuk **semua cabang**. Isiannya terkunci bila Anda tidak punya hak Ubah.",
    actions: ["Simpan"],
    groups: [
      {
        fields: [
          { label: "Toleransi (% kapasitas)", type: "number", unit: "%", sample: "0,5", need: "wajib", how: "Selisih sonding yang masih dianggap wajar, 0 sampai 100 persen dari kapasitas tangki. Selisih di atasnya berstatus SELISIH. Perubahan langsung berlaku, termasuk untuk menilai ulang hari-hari yang sudah lewat.", example: "0,5% dari kapasitas 20.000 L berarti toleransi 100 L." },
          { label: "Wajib sonding mulai hari operasional", type: "date", sample: "10/02/2027", need: "opsional", how: "Hari pertama sonding wajib diisi. Mulai hari berikutnya, Solar Keluar dan Transfer ditolak bila sonding kemarin belum ada. Kosongkan bila kewajiban ini belum dijalankan.", example: "diisi 10 Februari, transaksi yang mulai terkunci adalah transaksi 11 Februari." },
          { label: "Toleransi penerimaan (%)", type: "number", unit: "%", sample: "0,3", need: "wajib", how: "Batas kekurangan yang masih wajar saat solar diterima, dihitung dari liter surat jalan. Isi 0 sampai 5, paling banyak 2 angka di belakang koma. Penerimaan yang sudah diverifikasi tetap memakai persen lamanya." },
          { label: "Ongkos angkut solar", type: "select", sample: "Masuk harga stok solar", need: "wajib", how: "Dipakai untuk pencatatan akuntansi. **Masuk harga stok solar** berarti ongkos angkut ikut menjadi nilai stok. **Langsung jadi beban** berarti dicatat sebagai biaya saat solar diterima. Tanyakan ke tim akunting sebelum mengubahnya; penerimaan yang sudah diverifikasi tidak ikut berubah." },
          { label: "Alasan perubahan (opsional)", type: "text", sample: "Sesuai hasil rapat Februari 2027", need: "opsional", how: "Sebaiknya selalu diisi, paling panjang 500 huruf. Tampil di tabel Riwayat perubahan bersama nama Anda, nilai lama, dan nilai baru." },
        ],
      },
    ],
  },
  rate: {
    title: "Tambah Fuel Rate",
    open: "Buka tab [[Fuel Rate]], lalu klik [[+ Tambah Fuel Rate]]. Satu model unit hanya punya satu fuel rate.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Model (master equipment)", type: "select", sample: "EXC-20T", need: "wajib", how: "Ketik nama model, lalu pilih. Yang tampil hanya model dari unit aktif di master equipment yang belum punya fuel rate. Model tidak bisa diganti saat mengubah data." },
          { label: "Tipe equipment", type: "readonly", sample: "Excavator", need: "otomatis", half: true, how: "Diambil dari master equipment sesuai model yang dipilih." },
          { label: "Jumlah unit aktif", type: "readonly", sample: "4", need: "otomatis", half: true, how: "Banyaknya unit aktif dengan model itu. Contoh kode unitnya tampil di bawah form, supaya Anda yakin modelnya benar." },
          { label: "Kategori", type: "select", sample: "HE — Heavy Equipment (liter/jam)", need: "wajib", how: "Terisi sendiri dari tipe unit dan boleh diubah. **HE** untuk alat yang diukur per jam kerja, **DT** untuk dump truck yang diukur per ritase.", avoid: "kategori yang berbeda dengan kategori unitnya. Kolom Standar di laporan efisiensi akan kosong." },
          { label: "Liter/jam", type: "number", unit: "L", sample: "20", need: "bersyarat", when: "kategorinya HE", half: true, how: "Pemakaian solar yang wajar untuk satu jam kerja alat, harus lebih dari 0. Ambil dari buku pabrikan atau hasil uji sendiri." },
          { label: "Liter/ritase", type: "number", unit: "L", sample: "", need: "bersyarat", when: "kategorinya DT", half: true, how: "Pemakaian solar yang wajar untuk satu kali angkut, harus lebih dari 0. Isian yang tidak dipakai kategori itu terkunci." },
        ],
      },
    ],
  },
  harga: {
    title: "Tambah Harga Periode",
    open: "Buka tab [[Harga Periode]], lalu klik [[+ Tambah Harga Periode]] setiap kali supplier mengeluarkan harga baru.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Supplier BBM", type: "select", sample: "SP000 — PT Contoh Energi", need: "wajib", how: "Pilih supplier yang mengeluarkan harga. Yang tampil hanya supplier aktif di tab Supplier." },
          { label: "Tanggal mulai", type: "date", sample: "01/02/2027", need: "wajib", half: true, how: "Hari pertama harga ini berlaku. Harga dipilih menurut tanggal PO, bukan tanggal solar datang." },
          { label: "Tanggal akhir", type: "date", sample: "14/02/2027", need: "wajib", half: true, how: "Hari terakhir harga ini berlaku, ikut dihitung. Tidak boleh sebelum tanggal mulai, dan rentangnya tidak boleh bertabrakan dengan periode aktif lain milik supplier yang sama." },
          { label: "Harga dasar (Rp/L)", type: "number", unit: "Rp", sample: "10000", need: "wajib", half: true, how: "Harga per liter **sebelum** pajak, ongkos angkut, dan iuran. Pajaknya dihitung sistem dari tarif di tab Supplier. Harus lebih dari 0; pakai koma untuk sen.", avoid: "memasukkan harga yang sudah termasuk PPN. Pajaknya akan terhitung dua kali." },
          { label: "OAT / biaya angkut (Rp/L)", type: "number", unit: "Rp", sample: "500", need: "opsional", half: true, how: "Ongkos angkut per liter. Kosong dianggap 0. Hanya ikut dihitung bila OAT dicentang di data supplier itu." },
          { label: "Catatan", type: "textarea", sample: "Penawaran harga 1 Februari 2027", need: "opsional", how: "Sebutkan dasar harganya, misalnya nomor surat penawaran. Paling panjang 255 huruf, dan bisa dicari lewat kotak pencarian." },
        ],
      },
    ],
  },
  alamat: {
    title: "Tambah Alamat Kirim",
    open: "Buka tab [[Alamat Kirim]], lalu klik [[+ Tambah Alamat Kirim]]. Alamat ini dipilih saat membuat PO dan tercetak sebagai tujuan kirim.",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Nama lokasi", type: "text", sample: "Site Contoh", need: "wajib", how: "Nama pendek yang muncul di pilihan alamat PO, paling panjang 150 huruf. Tidak boleh sama dengan lokasi lain." },
          { label: "Alamat", type: "textarea", sample: "Jl. Tambang Km 5, Desa Contoh", need: "wajib", how: "Alamat lengkap yang bisa diikuti sopir, paling panjang 255 huruf. Teks inilah yang disimpan di PO." },
          { label: "Kabupaten", type: "text", sample: "Kabupaten Contoh", need: "opsional", half: true, how: "Kabupaten atau kota tujuan, paling panjang 100 huruf." },
          { label: "Cabang (opsional)", type: "select", sample: "", need: "opsional", half: true, how: "Keterangan cabang perusahaan di lokasi itu. Daftarnya dari master cabang umum, bukan dari cabang fuel, dan tidak membatasi siapa yang boleh memakai alamat ini." },
          { label: "Nama PIC", type: "text", sample: "Petugas Gudang Solar", need: "opsional", half: true, how: "Orang yang menerima sopir di lokasi, paling panjang 100 huruf." },
          { label: "Telepon PIC", type: "text", sample: "0800-000002", need: "opsional", half: true, how: "Nomor yang bisa dihubungi sopir, paling panjang 30 huruf." },
        ],
      },
    ],
  },
  mitra: {
    title: "Tambah Mitra Transfer",
    open: "Buka tab [[Mitra Transfer]], lalu klik [[+ Tambah Mitra]]. Mitra adalah pihak luar yang meminjam atau meminjamkan solar, dan dipilih di form [Transfer](doc:fuel-transfer).",
    actions: ["Batal", "Simpan"],
    groups: [
      {
        fields: [
          { label: "Kode", type: "text", sample: "MITRA-A", need: "wajib", how: "Singkatan yang tampil sebagai tombol di form Transfer. Paling panjang 20 huruf; hanya huruf, angka, tanda - dan _. Otomatis menjadi huruf besar dan tidak boleh sama dengan mitra lain." },
          { label: "Nama", type: "text", sample: "PT Contoh Mitra", need: "wajib", how: "Nama lengkap perusahaannya, paling panjang 100 huruf. Dipakai di kartu stok dan laporan utang piutang mitra." },
        ],
      },
    ],
  },
};
