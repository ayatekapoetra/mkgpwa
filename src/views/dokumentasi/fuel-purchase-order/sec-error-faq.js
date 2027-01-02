"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Belum ada harga periode untuk supplier dan tanggal ini — isi harga dasar & OAT secara manual.", sebab: "Di Master belum ada harga periode aktif yang mencakup tanggal PO untuk supplier itu.", solusi: "Ketik harga dasar dan OAT dari surat harga supplier. Untuk pesanan berikutnya, minta admin menambahkannya di [Master](doc:fuel-master), tab Harga Periode." },
  { pesan: "Gagal memuat daftar supplier / alamat kirim", sebab: "Akun Anda belum diberi hak Lihat di menu Master, atau sambungan internet terputus.", solusi: "Muat ulang halaman. Bila tetap muncul, minta admin memberi hak Lihat pada menu Master." },
  { pesan: "Cabang belum dipilih. Buka tab Cabang (menu Transaksi › Cabang) lalu pilih cabang aktif.", sebab: "Anda belum memilih cabang kerja, jadi PO tidak punya cabang.", solusi: "Buka tab [[Cabang]], pilih cabangnya, lalu kembali ke Purchase Order. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Tanggal kirim tidak boleh sebelum tanggal PO", sebab: "Tanggal kirim lebih awal dari tanggal PO.", solusi: "Perbaiki salah satu tanggalnya. Ini sering terjadi setelah tanggal PO diganti ke hari yang lebih lambat." },
  { pesan: "Supplier … tidak aktif", sebab: "Supplier dinonaktifkan di Master setelah draft dibuat.", solusi: "Minta admin mengaktifkannya di [Master](doc:fuel-master), tab Supplier, atau pilih supplier lain lewat [[Edit]]." },
  { pesan: "Cabang tidak diizinkan untuk Anda", sebab: "PO yang dibuka, misalnya dari tautan yang dikirim orang lain, milik cabang yang tidak boleh Anda buka.", solusi: "Minta admin menambahkan Anda ke cabang itu di [Master](doc:fuel-master), tab Cabang." },
  { pesan: "Format tidak didukung (hanya JPG, JPEG, PNG, PDF)", sebab: "Berkas lampiran berjenis lain, misalnya HEIC, Word, atau Excel.", solusi: "Simpan ulang berkasnya sebagai PDF atau JPG, hapus berkas yang merah, lalu pilih yang baru." },
  { pesan: "Ukuran melebihi 10 MB", sebab: "Satu berkas lampiran terlalu besar.", solusi: "Perkecil fotonya atau pindai ulang dengan kualitas lebih rendah. Berkas yang merah tidak ikut tersimpan." },
  { pesan: "Isi file tidak sesuai dengan formatnya (bukan … asli)", sebab: "Nama belakang berkas diganti tanpa mengubah isinya, misalnya foto HEIC yang dinamai .jpg.", solusi: "Buka berkasnya, simpan ulang sebagai JPG, PNG, atau PDF, lalu lampirkan lagi." },
  { pesan: "Draft tersimpan, tetapi … lampiran gagal diunggah. Hapus atau \"Coba lagi\" lampiran merah, lalu klik tombol simpan/ajukan lagi.", sebab: "PO sudah tersimpan sebagai draft, tetapi ada lampiran yang gagal terkirim. PO belum diajukan.", solusi: "Klik [[Coba lagi]] pada lampiran merah atau hapus lampirannya, lalu klik [[Ajukan]] lagi. PO baru tidak akan terbuat." },
  { pesan: "Draft tersimpan, tetapi pengajuan gagal: …", sebab: "PO tersimpan sebagai draft, tetapi tidak bisa diajukan. Bila lanjutannya \"Tidak memiliki akses mengubah Purchase Order\", Anda hanya punya hak Tambah.", solusi: "Jangan membuat PO baru. Ikuti penyebab yang disebut, atau minta hak Ubah ke admin, lalu klik [[Ajukan]] dari rincian PO." },
  { pesan: "Anda yang membuat/mengajukan PO ini. PO harus disetujui oleh orang lain.", sebab: "Anda pembuat atau pengaju PO ini, jadi tombol Setujui tidak tampil.", solusi: "Minta penyetuju lain membukanya." },
  { pesan: "Anda tidak memiliki izin approve pada menu Purchase Order.", sebab: "Akun Anda tidak punya hak Setujui.", solusi: "Tidak perlu tindakan bila Anda bukan penyetuju. Bila seharusnya punya, hubungi admin." },
  { pesan: "PO harus berstatus DISETUJUI untuk menerima solar", sebab: "Muncul di Penerimaan: PO-nya sedang direvisi, jadi belum berstatus Disetujui lagi.", solusi: "Minta penyetuju memutuskan revisinya di rincian PO, lalu simpan atau ajukan penerimaannya lagi." },
  { pesan: "Item …: pembelian solar dari … dicatat lewat PO dan Penerimaan Solar, lalu Invoice Masukan jenis Pembelian BBM — bukan Pengajuan Dana", sebab: "Muncul di Pengajuan Dana sejak integrasi akuntansi dinyalakan, karena penerimanya supplier solar.", solusi: "Hapus item itu. Buat PO dan penerimaannya, lalu bayar lewat [Invoice Masukan](doc:invoice-masukan)." },
];

export const FAQ = [
  { q: "PO terlanjur diajukan, tetapi isinya salah. Bagaimana menariknya?", a: "PO yang menunggu persetujuan tidak bisa ditarik sendiri. Minta penyetuju klik [[Tolak]] dengan alasan. Setelah itu klik [[Edit]], perbaiki, dan ajukan lagi. Nomornya tetap sama." },
  { q: "Kenapa tombol Setujui tidak tampil?", a: "Ada tiga kemungkinan: PO tidak sedang menunggu persetujuan, akun Anda tidak punya hak Setujui, atau Anda sendiri yang membuat atau mengajukannya. Untuk dua yang terakhir, layar menyebut sebabnya di kotak biru." },
  { q: "Bisakah PO dihapus?", a: "Tidak bisa. Draft yang tidak dipakai bisa diubah untuk pesanan berikutnya. PO yang disetujui tetapi batal dipesan ditutup dengan [[Tutup PO (alasan)]]." },
  { q: "Kenapa PO saya tidak ada di daftar?", a: "Daftar hanya menampilkan PO bertanggal bulan ini. Ubah filter menjadi [[Bulan: Semua]]. Bila tetap tidak ada, periksa cabang aktif di tab [[Cabang]], karena PO cabang lain tidak tampil." },
  { q: "Kenapa PDF masih memakai angka lama padahal sudah direvisi?", a: "Revisinya belum disetujui. PDF selalu memakai versi yang terakhir disetujui. Angka Rev. di tombol unduh menunjukkan versinya." },
  { q: "Bolehkah satu PO diterima beberapa kali?", a: "Boleh. Setiap kedatangan dicatat sebagai satu [Penerimaan](doc:fuel-penerimaan) dengan nomor PO yang sama, sampai PO ditutup." },
  { q: "Salah memilih cabang saat membuat PO. Bisa dipindahkan?", a: "Tidak bisa. Buat PO baru dari cabang yang benar. PO yang salah dibiarkan sebagai draft, atau ditolak penyetuju bila sudah diajukan." },
  { q: "Tarif PPN di Master sudah diubah. Kenapa PO lama masih tarif lama?", a: "Tarif disalin ke PO saat pertama kali disimpan dan tidak ikut berubah, termasuk saat diedit atau direvisi dengan supplier yang sama. Untuk memakai tarif baru, buat PO baru." },
  { q: "Apakah liter yang datang harus sama persis dengan Qty PO?", a: "Tidak. Liter yang masuk stok adalah hasil ukur di [Penerimaan](doc:fuel-penerimaan). Qty PO hanya dipakai untuk menghitung sisa pesanan dan status terima." },
];

export function SecError() {
  return (
    <DocSection id="error" number="8" title="Pesan error dan cara mengatasinya">
      <ErrorTable rows={ERRORS} />
    </DocSection>
  );
}

export function SecFaq() {
  return (
    <DocSection id="faq" number="9" title="Pertanyaan umum">
      <FaqList items={FAQ} />
    </DocSection>
  );
}
