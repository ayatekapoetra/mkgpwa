"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Tangki … terkunci: sonding tutup hari operasional … belum diisi", sebab: "Sonding tutup hari sebelumnya untuk tangki asal atau tangki tujuan belum ada.", solusi: "Klik tombol [[Isi sonding]] di kotak merah, isi hasil ukurnya, lalu simpan transfer lagi." },
  { pesan: "Jumlah melebihi saldo … — stok akan menjadi minus. Tetap bisa disimpan.", sebab: "Liter yang diketik lebih besar dari stok tangki asal menurut sistem.", solusi: "Periksa angka liternya dan pastikan semua penerimaan sudah diverifikasi. Simpan hanya bila liternya memang benar." },
  { pesan: "Tangki … belum punya saldo awal. Input saldo awal dahulu di Stok Solar", sebab: "Tangki asal atau tujuan belum pernah diberi saldo awal, jadi sistem belum punya titik mulai untuk stoknya.", solusi: "Isi saldo awal tangki itu di [Stok Solar](doc:fuel-stok), lalu simpan transfer lagi." },
  { pesan: "Tanggal transaksi … sebelum saldo awal tangki … (…)", sebab: "Transfer bertanggal lebih awal dari tanggal saldo awal tangki.", solusi: "Periksa tanggalnya. Transaksi sebelum saldo awal tidak dicatat karena sudah termasuk di saldo awal." },
  { pesan: "Tangki tujuan harus berbeda dari tangki asal", sebab: "Tangki yang sama dipilih di kedua sisi.", solusi: "Pilih tangki tujuan yang lain." },
  { pesan: "Tanggal … melewati hari ini (…)", sebab: "Tanggal transfer lebih besar dari tanggal hari ini (WITA).", solusi: "Isi tanggal solar benar-benar dipindahkan." },
  { pesan: "Maksimal 2 desimal", sebab: "Jumlah liter memakai lebih dari dua angka di belakang koma.", solusi: "Bulatkan, misalnya 1250,457 menjadi 1250,46." },
  { pesan: "Tangki tidak ditemukan atau nonaktif", sebab: "Tangki sudah dinonaktifkan di Master Fuel setelah form dibuka.", solusi: "Muat ulang halaman, lalu pilih tangki yang aktif." },
  { pesan: "Mitra tidak ditemukan atau nonaktif", sebab: "Mitra dinonaktifkan di Master Fuel.", solusi: "Minta admin mengaktifkan mitra di tab Mitra Transfer, atau pilih mitra lain." },
  { pesan: "Belum ada mitra aktif — tambahkan di Master Fuel › Mitra Transfer.", sebab: "Belum ada satu pun mitra yang aktif.", solusi: "Tambahkan mitra dulu di [Master Fuel](doc:fuel-master)." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Transfer bertanggal di bulan yang sudah ditutup.", solusi: "Minta penyetuju membuka bulan itu di [Tutup Bulan Solar](doc:fuel-tutup-bulan), atau catat di bulan yang masih terbuka bila memang terjadi di bulan itu." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Ada opname disetujui pada tanggal yang sama atau sesudah transfer.", solusi: "Batalkan opname yang disebut, perbaiki transfernya, lalu ajukan opname ulang." },
  { pesan: "Tidak ada perubahan data", sebab: "Ubah disimpan tanpa ada isian yang berbeda.", solusi: "Ubah datanya dulu, atau klik [[Batal]]." },
  { pesan: "Transfer sudah dihapus", sebab: "Orang lain menghapus transfer itu saat Anda membukanya.", solusi: "Kembali ke daftar dan muat ulang." },
];

export const FAQ = [
  { q: "Kenapa jenis transfer tidak bisa diubah?", a: "Tiap jenis mengubah stok dan utang piutang dengan cara berbeda. Hapus transfernya dengan alasan, lalu buat yang baru." },
  { q: "Kenapa saya tidak bisa memilih tangki cabang lain sebagai tangki asal?", a: "Tangki asal harus milik cabang yang sedang Anda buka, supaya hanya cabang pemilik yang bisa mengeluarkan solarnya. Ganti cabang dulu di tab [[Cabang]]." },
  { q: "Apakah cabang tujuan harus menyetujui transfer lintas cabang?", a: "Tidak. Stok kedua tangki berubah begitu transfer disimpan, dan transfernya tampil di daftar kedua cabang." },
  { q: "Kenapa angka di kartu Utang / Piutang Mitra tidak ikut filter tanggal?", a: "Kartu itu menunjukkan posisi seluruh transfer mitra sejak awal, supaya utang dan piutangnya utuh." },
  { q: "Jam boleh dikosongkan?", a: "Boleh. Transfer dihitung pada tanggal yang dipilih. Isi jam bila solarnya dipindahkan sebelum pukul 07.00, karena jam itu masih termasuk hari operasional sebelumnya." },
  { q: "Bagaimana mengembalikan solar yang dipinjam dari mitra?", a: "Catat sebagai [[Supply ke mitra]]. Piutangnya akan mengurangi utang, dan kolom Neto menunjukkan sisanya." },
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
