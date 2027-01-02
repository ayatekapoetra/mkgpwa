"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Isi tanggal dari dan sampai.", sebab: "Salah satu tanggal kosong atau belum lengkap saat [[Terapkan]] diklik.", solusi: "Isi Dari dan Sampai, lalu klik [[Terapkan]] lagi." },
  { pesan: "Tanggal dari tidak boleh melewati tanggal sampai.", sebab: "Tanggal awal lebih baru daripada tanggal akhir.", solusi: "Tukar tanggalnya. Laporan di layar belum berubah sampai filternya benar." },
  { pesan: "Rentang maksimum 366 hari.", sebab: "Jarak Dari sampai Sampai lebih dari 366 hari.", solusi: "Persempit tanggalnya. Untuk dua tahun, unduh satu tahun demi satu tahun." },
  { pesan: "Tidak ada data pada rentang ini.", sebab: "Tidak ada transaksi yang cocok dengan tanggal dan filter itu. Ini bukan kerusakan.", solusi: "Periksa Cabang, Status, dan filter lain. Kembalikan ke **Semua** satu per satu untuk menemukan penyebabnya." },
  { pesan: "Layar hanya menampilkan … dari … baris. Baris total mencakup semua baris. Unduh Excel/PDF untuk daftar lengkap.", sebab: "Rincian Solar Keluar lebih dari 2.000 baris.", solusi: "Angka totalnya sudah benar. Pakai [[Unduh Excel]] untuk melihat semua barisnya." },
  { pesan: "Tidak memiliki akses membaca Laporan Fuel", sebab: "Hak akses Lihat di menu Laporan belum diberikan.", solusi: "Minta admin menambahkan hak akses menu Laporan untuk akun Anda." },
  { pesan: "Pilih cabang di tab Cabang — belum ada cabang yang diizinkan, hubungi admin", sebab: "Akun Anda belum diberi izin untuk cabang mana pun.", solusi: "Minta admin mengatur cabang untuk akun Anda. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Cabang tidak diizinkan untuk Anda", sebab: "Cabang di filter sudah tidak termasuk cabang yang diizinkan, biasanya karena izinnya baru diubah.", solusi: "Muat ulang halaman, lalu pilih cabang lain." },
  { pesan: "Gagal memuat laporan", sebab: "Sambungan terputus atau server tidak menjawab.", solusi: "Periksa internet, lalu muat ulang halaman. Bila berulang, hubungi admin sistem." },
  { pesan: "Terjadi kesalahan pada server", sebab: "Server gagal menghitung laporannya.", solusi: "Coba rentang yang lebih pendek. Bila tetap gagal, kirim nama tab, tanggal, dan filternya ke admin sistem." },
  { pesan: "Gagal mengunduh Excel", sebab: "Sambungan terputus saat berkas dibuat.", solusi: "Klik [[Unduh Excel]] sekali lagi. Bila rentangnya panjang, persempit dulu." },
  { pesan: "Gagal membuat PDF", sebab: "Sambungan terputus atau tabelnya terlalu panjang untuk PDF.", solusi: "Persempit tanggalnya, atau pakai [[Unduh Excel]]." },
  { pesan: "Server tidak mengirim berkas laporan", sebab: "Jawaban dari server bukan berkas Excel atau PDF.", solusi: "Muat ulang halaman, masuk lagi bila diminta, lalu unduh ulang." },
];

export const FAQ = [
  { q: "Kenapa angkanya tidak berubah setelah saya mengganti tanggal?", a: "Klik [[Terapkan]] dulu. Mengganti tanggal atau filter belum mengubah apa pun sebelum tombol itu diklik." },
  { q: "Kenapa kartu MTD dan YTD tidak mengikuti tanggal yang saya pilih?", a: "MTD dan YTD selalu dihitung dari hari ini. Angka untuk tanggal pilihan Anda ada di baris Rentang dipilih." },
  { q: "Kenapa tangki cabang lain tidak ada di filter Tangki?", a: "Pilihan Tangki mengikuti cabang yang sedang dibuka di tab Cabang, walaupun filter Cabang di laporan berbeda. Pindah cabang dulu, atau biarkan Tangki berisi Semua dan baca tabel per tangkinya." },
  { q: "Kenapa Solar Keluar dini hari muncul di tanggal sebelumnya?", a: "Laporan memakai hari operasional, pukul 07.00 sampai 06.59. Pengisian pukul 03.00 masih termasuk hari sebelumnya. Tanggal aslinya tetap tertulis di kolom Tanggal." },
  { q: "Kenapa kartu Penerimaan di Mutasi Stok lebih besar daripada di tab Penerimaan?", a: "Kartu di Mutasi Stok menjumlahkan semua solar yang masuk ke tangki, termasuk transfer masuk dan pinjaman dari mitra. Untuk penerimaan dari supplier saja, baca kolom Penerimaan di tabelnya." },
  { q: "Kenapa ada penerimaan yang tidak tampil?", a: "Hanya penerimaan yang sudah diverifikasi yang tampil sejak awal. Ubah filter Status menjadi Sertakan menunggu verifikasi. Yang masih Draft atau Ditolak hanya ada di layar [Penerimaan](doc:fuel-penerimaan)." },
  { q: "Apakah transaksi bulan yang sudah ditutup masih tampil?", a: "Masih. [Tutup bulan](doc:fuel-tutup-bulan) hanya mengunci perubahan. Laporannya tetap bisa dibuka dan diunduh." },
  { q: "Ada angka yang salah. Di mana memperbaikinya?", a: "Klik nomor transaksinya untuk membuka sumbernya, lalu perbaiki di sana. Laporan langsung memakai angka yang baru saat dibuka lagi." },
  { q: "Tangki pindah cabang di tengah bulan. Masuk laporan cabang mana?", a: "Transaksinya dihitung ke cabang yang memegang tangki itu pada hari transaksi. Jadi sebelum pindah masuk ke cabang lama, sesudahnya ke cabang baru." },
  { q: "Kenapa efisiensi unit berubah saat saya memilih satu cabang?", a: "Filter Cabang hanya menyaring solarnya, menurut cabang tangki yang dipakai. Ritase tidak ikut disaring. Untuk unit yang mengisi di lebih dari satu cabang, biarkan Cabang berisi Semua." },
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
