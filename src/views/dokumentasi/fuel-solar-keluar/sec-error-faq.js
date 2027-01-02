"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Tangki … terkunci — sonding tutup … belum diisi. Isi dulu sebelum transaksi hari ini.", sebab: "Sonding tutup hari operasional sebelumnya untuk tangki itu belum ada.", solusi: "Catat dulu isian Anda, klik [[Isi sonding … →]], isi hasil ukurnya, lalu buat Solar Keluar lagi." },
  { pesan: "Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau gunakan pencarian manual.", sebab: "Kamera pernah ditolak saat ponsel meminta izin.", solusi: "Izinkan kamera untuk alamat aplikasi ini di pengaturan peramban, lalu muat ulang halaman. Sementara itu ketik kode unitnya." },
  { pesan: "QR tidak dikenali. Gunakan QR label unit MKG atau pencarian manual.", sebab: "QR yang terbaca bukan label unit dari aplikasi ini, misalnya QR milik pabrik.", solusi: "Arahkan ke label unit yang benar. Bila belum ada, ketik kode unitnya dan minta admin mencetak label." },
  { pesan: "QR tidak cocok dengan data unit (kode berbeda)", sebab: "Kode unit sudah diganti di Master Equipment setelah label dicetak.", solusi: "Ketik kode unit yang baru, lalu minta admin mencetak ulang labelnya di [[Stok Solar]], tab [[Label QR Unit]]." },
  { pesan: "Unit tidak ditemukan atau nonaktif", sebab: "Unit sudah dinonaktifkan di Master Equipment. Saat scan, pesannya hanya **Unit nonaktif**.", solusi: "Pastikan unitnya benar. Bila masih dipakai, minta admin mengaktifkannya kembali." },
  { pesan: "… lebih kecil dari pengisian terakhir (…). Periksa kembali — tetap bisa disimpan.", sebab: "HM/KM yang diketik lebih kecil dari pengisian terakhir unit itu.", solusi: "Periksa unit dan angkanya. Simpan bila meter memang diganti atau Anda mencatat pengisian lama." },
  { pesan: "Jumlah melebihi saldo tangki (… L) — stok akan menjadi minus. Tetap bisa disimpan.", sebab: "Liter yang diketik lebih besar dari stok tangki menurut sistem.", solusi: "Periksa liter dan tangkinya, dan pastikan penerimaan sudah diverifikasi. Simpan bila liternya memang benar." },
  { pesan: "Data Solar Keluar tidak valid", sebab: "Ada isian yang ditolak saat disimpan, biasanya HM/KM memakai lebih dari 2 angka di belakang koma.", solusi: "Bulatkan HM/KM menjadi paling banyak 2 angka di belakang koma, lalu simpan lagi." },
  { pesan: "Tangki … belum punya saldo awal. Input saldo awal dahulu di Stok Solar", sebab: "Tangki belum punya titik mulai stok.", solusi: "Minta admin mengisi saldo awalnya di [Stok Solar](doc:fuel-stok#form-saldo-awal), lalu simpan lagi." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Tanggal pengisian ada di bulan yang sudah dikunci.", solusi: "Periksa tanggalnya. Bila memang benar, minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Ada opname yang sudah disetujui pada hari yang sama atau sesudah pengisian.", solusi: "Batalkan opname yang disebut di [Opname Solar](doc:fuel-opname), perbaiki Solar Keluar, lalu ajukan opname lagi." },
  { pesan: "Unit … belum punya bisnis unit. Lengkapi di Master Equipment.", sebab: "Sejak integrasi akuntansi dinyalakan, beban solar dikelompokkan menurut bisnis pemilik unit, sedangkan unit ini belum punya.", solusi: "Minta admin mengisi bisnis unit di Master Equipment, lalu simpan lagi." },
  { pesan: "Tidak memiliki akses membaca Fuel Management Master", sebab: "Akun Anda belum punya hak akses Lihat di menu Master Fuel Management, sehingga pilihan tangki kosong.", solusi: "Minta admin menambahkan hak akses itu, lalu muat ulang halaman." },
  { pesan: "Fitur ini memerlukan koneksi internet", sebab: "Ponsel sedang tidak tersambung internet. Solar Keluar tidak bisa disimpan tanpa koneksi.", solusi: "Jangan tutup halamannya. Cari sinyal, lalu klik [[Simpan]] lagi. Isian Anda masih ada." },
  { pesan: "Aksi gagal", sebab: "Penghapusan ditolak. Biasanya bulannya sudah ditutup atau tangkinya sudah diopname.", solusi: "Periksa status bulan di [Tutup Bulan Solar](doc:fuel-tutup-bulan) dan opname tangki itu di [Opname Solar](doc:fuel-opname), lalu hapus lagi." },
];

export const FAQ = [
  { q: "Sudah disimpan, kenapa catatannya tidak tampil di daftar?", a: "Daftar dibuka untuk hari ini saja. Bila Anda mencatat pengisian kemarin, ganti [[Dari]] ke tanggal itu. Periksa juga cabang yang sedang aktif." },
  { q: "Muncul \"Mohon menunggu sejenak!\" saat menyimpan. Sudah tersimpan atau belum?", a: "Belum tentu. Koneksi terlalu lambat sehingga aplikasi tidak menerima jawaban. Buka daftar di tab lain dan cari unitnya pada tanggal itu. Simpan lagi hanya bila catatannya belum ada, supaya tidak tercatat dua kali." },
  { q: "Di mana mengisi nama operator?", a: "Form ini tidak punya isian operator. Tulis di Catatan bila diperlukan." },
  { q: "Satu unit diisi dari dua tangki. Bagaimana mencatatnya?", a: "Buat dua Solar Keluar, satu untuk tiap tangki, dengan HM/KM yang sama. Selisih HM pada catatan kedua akan 0." },
  { q: "Hour meter unit mati. Apa yang diisi?", a: "HM/KM harus lebih dari 0, jadi isi angka terakhir yang tertera di meter dan tulis keadaannya di Catatan. Laporkan supaya meternya diperbaiki, karena selama itu pemakaian per jam tidak bisa dihitung." },
  { q: "Kenapa unit saya memakai KM, padahal seharusnya HM?", a: "Satuan mengikuti kategori unit di Master Equipment. DT, LV, dan TR memakai KM, kategori lain memakai HM. Minta admin memeriksa kategorinya." },
  { q: "Tangki yang saya cari tidak ada di pilihan.", a: "Yang tampil hanya tangki aktif di cabang yang sedang Anda buka. Ganti cabang di tab [[Cabang]], atau minta admin memeriksa status tangkinya di [Master Fuel](doc:fuel-master)." },
  { q: "Apakah label QR harus dicetak ulang?", a: "Hanya bila kode unit diganti, labelnya rusak, atau tertempel di unit yang salah. Selain itu label lama tetap bisa dipakai." },
  { q: "Apakah iPhone bisa dipakai untuk scan?", a: "Bisa. Pakai kamera dari tombol [[Scan QR Unit]] di dalam form, bukan aplikasi kamera bawaan ponsel." },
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
