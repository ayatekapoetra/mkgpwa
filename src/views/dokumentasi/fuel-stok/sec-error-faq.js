"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Belum ada saldo awal", sebab: "Isi tangki pada hari pertama belum dicatat, jadi stoknya belum punya titik mulai.", solusi: "Buka tab [[Saldo Awal]], pilih tangkinya, lalu isi hasil ukurnya." },
  { pesan: "Saldo minus — data belum lengkap", sebab: "Solar yang tercatat keluar lebih banyak dari yang tercatat masuk.", solusi: "Periksa penerimaan yang belum diverifikasi, liter Solar Keluar yang salah ketik, dan tangki yang salah dipilih." },
  { pesan: "Terkunci: sudah ada transaksi lain pada tangki …. Saldo awal tidak dapat diubah.", sebab: "Kartu stok tangki itu sudah punya baris selain saldo awal.", solusi: "Betulkan selisihnya lewat [Opname Solar](doc:fuel-opname)." },
  { pesan: "Tidak boleh sebelum …", sebab: "Tanggal saldo awal lebih awal dari tanggal paling awal yang boleh dipakai.", solusi: "Pakai tanggal yang disebut di pesan atau sesudahnya." },
  { pesan: "Data tangki belum dimuat", sebab: "Tera atau tabel ukur tangkinya masih diambil, atau akun Anda tidak punya hak akses Lihat di Master Fuel.", solusi: "Tunggu sebentar. Bila tetap muncul, saldo awal masih bisa disimpan dan liternya dihitung saat itu. Periksa hasilnya di kartu saldo." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Tanggal saldo awal ada di bulan yang sudah dikunci.", solusi: "Pakai tanggal di bulan yang masih terbuka, atau minta bulan itu dibuka di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Anda tidak memiliki izin menambah saldo awal.", sebab: "Akun Anda belum punya hak akses Tambah di menu Stok Solar. Untuk saldo awal yang sudah ada, yang dibutuhkan hak akses Ubah.", solusi: "Minta admin menambahkan hak aksesnya." },
  { pesan: "Tanggal dari melebihi sampai", sebab: "Tanggal [[Dari]] lebih besar dari [[Sampai]]. Tabel belum diperbarui.", solusi: "Tukar atau betulkan tanggalnya." },
  { pesan: "Belum ada mutasi pada periode ini.", sebab: "Tidak ada solar masuk atau keluar pada rentang tanggal itu.", solusi: "Lebarkan rentang tanggalnya, atau pastikan tangkinya benar." },
  { pesan: "Saldo berjalan baris ke-… tidak sama dengan hitungan saldo awal + masuk − keluar. Angka ditampilkan apa adanya dari server.", sebab: "Saldo di baris yang disebut tidak cocok dengan hitungannya. Ini bukan kesalahan pengguna.", solusi: "Catat tangki, rentang tanggal, dan nomor barisnya, lalu laporkan ke admin aplikasi." },
  { pesan: "Cabang tidak diizinkan untuk Anda", sebab: "Anda membuka kartu stok tangki milik cabang yang tidak diizinkan untuk akun Anda, biasanya dari tautan orang lain.", solusi: "Minta admin menambahkan cabang itu. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Cabang belum dipilih. Buka tab Cabang (menu Transaksi › Cabang) lalu pilih cabang aktif.", sebab: "Anda belum memilih cabang kerja.", solusi: "Buka tab [[Cabang]], pilih cabangnya, lalu kembali ke Stok Solar." },
];

export const FAQ = [
  { q: "Saldo di layar salah. Di mana mengubahnya?", a: "Saldo tidak bisa diubah langsung. Cari baris yang salah di kartu stok, klik nomornya, lalu perbaiki di dokumen itu. Bila semua catatan sudah benar, samakan lewat [Opname Solar](doc:fuel-opname)." },
  { q: "Kenapa ada baris Koreksi padahal liternya tidak berubah?", a: "Setiap perubahan pada Solar Keluar atau Transfer, termasuk HM/KM atau catatannya saja, membalik baris lama dan menulis baris baru. Liter yang dibalik dan ditulis ulang sama, jadi saldonya tidak berubah." },
  { q: "Penerimaan sudah diverifikasi, kenapa tidak ada di kartu stok?", a: "Saat diverifikasi, tangkinya belum punya saldo awal, atau tanggal terimanya lebih awal dari tanggal saldo awal. Bila saldo awal diukur setelah solar itu masuk, liternya sudah termasuk dan tidak ada yang perlu dilakukan. Bila belum termasuk, pastikan saldo awalnya ada dan tanggalnya tidak lebih baru dari tanggal terima, lalu minta verifikator membatalkan verifikasi dan memverifikasi ulang." },
  { q: "Kenapa saldo sesudah baris OPNAME tidak sama dengan nilai sondingnya?", a: "Opname ditulis pukul 23.59, sedangkan sonding diukur setelah pengisian dini hari. Contoh: saldo sesudah opname 5.300 L, lalu keluar 300 L pukul 03.00. Sesudah pengisian itu saldonya 5.000 L, sama dengan nilai sonding." },
  { q: "Kenapa total di kartu stok berbeda dengan Laporan Mutasi Stok?", a: "Ada dua sebab. Kartu stok memakai tanggal kalender, sedangkan laporan memakai hari operasional. Total kartu stok juga menghitung baris salah beserta koreksinya, sedangkan laporan sudah membersihkannya. Saldonya tetap berasal dari data yang sama." },
  { q: "Kenapa baris penerimaan selalu ada di awal hari?", a: "Penerimaan dicatat per tanggal tanpa jam, sehingga tampil pukul 00.00. Jam kedatangannya tetap ada di dokumen penerimaan." },
  { q: "Tangki yang saya cari tidak ada.", a: "Layar ini hanya menampilkan tangki aktif di cabang yang sedang Anda buka. Ganti cabang di tab [[Cabang]], atau minta admin memeriksa status tangkinya di [Master Fuel](doc:fuel-master)." },
  { q: "Tangki dipindahkan ke cabang lain. Stoknya ikut?", a: "Ya. Saldo dan kartu stok melekat pada tangkinya, jadi tampil di cabang yang baru. Lihat [Cabang Fuel](doc:fuel-cabang)." },
];

export function SecError() {
  return (
    <DocSection id="error" number="9" title="Pesan error dan cara mengatasinya">
      <ErrorTable rows={ERRORS} />
    </DocSection>
  );
}

export function SecFaq() {
  return (
    <DocSection id="faq" number="10" title="Pertanyaan umum">
      <FaqList items={FAQ} />
    </DocSection>
  );
}
