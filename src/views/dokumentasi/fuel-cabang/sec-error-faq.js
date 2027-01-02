"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Belum ada cabang yang diizinkan, hubungi admin", sebab: "Akun Anda belum dicentang di cabang mana pun, atau semua cabang Anda sudah nonaktif.", solusi: "Minta admin fuel mencentang nama Anda di [[Master]], tab Cabang, tombol [[User]]." },
  { pesan: "Cabang belum dipilih. Pilih cabang aktif di tab Cabang.", sebab: "Transaksi dibuka sebelum ada cabang aktif.", solusi: "Buka tab [[Cabang]], pilih cabangnya, lalu kembali ke form." },
  { pesan: "Cabang tidak diizinkan untuk Anda", sebab: "Data yang dibuka, misalnya dari tautan kiriman orang lain, milik cabang yang tidak boleh Anda lihat. Pesan ini juga muncul bila tangki dipindahkan ke cabang tanpa izin Anda.", solusi: "Minta admin fuel menambahkan Anda ke cabang itu." },
  { pesan: "Cabang nonaktif tidak bisa dipilih", sebab: "Cabang itu dinonaktifkan saat halaman Anda masih terbuka.", solusi: "Muat ulang halaman dan pilih cabang lain." },
  { pesan: "Kode cabang … sudah dipakai", sebab: "Ada cabang lain dengan kode yang sama, mungkin yang nonaktif.", solusi: "Pakai kode lain, atau aktifkan lagi cabang yang lama." },
  { pesan: "Awalan PO … sudah dipakai cabang …", sebab: "Setiap cabang harus punya awalan sendiri supaya nomor PO tidak kembar.", solusi: "Pilih empat angka lain. Awalan yang sudah dipakai terlihat di daftar cabang." },
  { pesan: "Awalan PO tidak bisa diubah: sudah dipakai PO", sebab: "Cabang itu sudah punya PO, termasuk yang masih Draft.", solusi: "Lanjutkan dengan awalan yang ada. Pilihan lain ada di contoh kasus 5." },
  { pesan: "Bisnis pemilik solar tidak bisa diganti: penerimaan … sudah dijurnal", sebab: "Solar cabang itu sudah masuk ke buku PT yang lama.", solusi: "Hubungi tim akunting. Jangan membuat penerimaan baru dulu bila PT-nya memang salah." },
  { pesan: "Cabang … belum punya bisnis pemilik solar. Isi di Master › Cabang.", sebab: "Penerimaan akan diverifikasi atau bulan akan ditutup, tetapi PT pemilik solarnya kosong.", solusi: "Klik [[Ubah]] pada cabang itu dan isi [[PT pemilik solar]]." },
  { pesan: "Cabang tujuan sama dengan cabang sekarang", sebab: "Tangki yang dipilih sudah ada di cabang itu.", solusi: "Periksa tulisan \"sekarang …\" di isian Tangki. Mungkin tangkinya salah pilih." },
  { pesan: "Tanggal efektif tidak boleh sebelum hari operasional berjalan (…)", sebab: "Tanggalnya sudah lewat. Sebelum pukul 07.00, hari operasional berjalan masih tanggal kemarin.", solusi: "Pakai tanggal di dalam kurung atau sesudahnya." },
  { pesan: "Tanggal efektif harus setelah tanggal pindah sebelumnya (…)", sebab: "Tangki itu baru dibuat atau baru dipindahkan pada tanggal di dalam kurung.", solusi: "Pilih tanggal sesudahnya. Tangki yang baru dibuat hari ini paling cepat pindah besok." },
  { pesan: "Tangki harus milik cabang terpilih (…)", sebab: "Pada tanggal transaksi itu, tangkinya milik cabang lain.", solusi: "Periksa tanggalnya, cabang aktif Anda, dan riwayat cabang tangki itu lewat ikon jam." },
];

export const FAQ = [
  { q: "Apakah cabang harus dipilih setiap hari?", a: "Tidak. Pilihannya diingat untuk akun Anda, juga bila Anda masuk dari ponsel atau komputer lain. Cukup periksa bila Anda memegang lebih dari satu cabang." },
  { q: "Bila saya mengganti cabang, apakah data yang sudah saya catat ikut pindah?", a: "Tidak. Data tetap di cabang tempat ia dicatat. Yang berubah hanya apa yang tampil di layar Anda." },
  { q: "Kenapa PO atau tangki saya mendadak hilang dari daftar?", a: "Biasanya cabang aktif Anda berbeda. Cabang bisa berganti sendiri bila izin Anda dicabut atau cabangnya dinonaktifkan. Periksa tab [[Cabang]]." },
  { q: "Bisakah melihat dua cabang sekaligus?", a: "Di tab transaksi tidak bisa. Pakai [Laporan](doc:fuel-laporan), yang punya pilihan cabang sendiri." },
  { q: "Kenapa angka Stok solar hari ini berbeda dengan hasil ukur?", a: "Angka itu berasal dari catatan masuk dan keluar. Bandingkan lewat [Sonding Tutup](doc:fuel-sonding). Penerimaan yang belum diverifikasi juga belum masuk stok." },
  { q: "Bisakah tangki dipindahkan mundur ke tanggal yang sudah lewat?", a: "Tidak. Tanggal efektif paling awal adalah hari operasional yang sedang berjalan." },
  { q: "Apakah PO ikut pindah bersama tangkinya?", a: "Tidak. PO tetap milik cabang yang membuatnya. Terima dulu sisa kirimannya sebelum tangki pindah, atau buat PO baru dari cabang tujuan." },
  { q: "Bisakah cabang dihapus?", a: "Tidak. Hilangkan centang [[Aktif]] di form cabang. Laporan lamanya tetap bisa dibuka." },
  { q: "Kenapa tombol Ubah dan User tidak ada di layar saya?", a: "Akun Anda tidak punya hak Ubah di menu Master Fuel Management. Minta administrator bila memang tugas Anda." },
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
