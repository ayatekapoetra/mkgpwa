"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Nama mirip dengan pemasok yang sudah ada: …", sebab: "Nama itu sudah ada di Master Pemasok. Huruf besar, titik, dan awalan PT tidak dianggap pembeda.", solusi: "Pilih **Pilih pemasok yang sudah ada**, lalu cari kode yang disebut di pesan." },
  { pesan: "Sudah bertanda akun … (bukan BBM) — tidak bisa dipilih", sebab: "Pemasok itu sudah dipakai untuk jenis pembelian lain di Master Pemasok.", solusi: "Tanyakan ke tim akunting. Bila ia memang menjual solar, kategori pemasoknya perlu diubah di Master Pemasok." },
  { pesan: "Tidak ada pemasok aktif yang belum punya profil BBM", sebab: "Nama yang dicari tidak ada, tidak aktif, atau sudah terdaftar di tab Supplier.", solusi: "Cari dulu di tab [[Supplier]] dengan filter Semua. Bila statusnya Nonaktif, aktifkan lagi. Bila tidak ada, tambahkan sebagai Pemasok baru." },
  { pesan: "Centang konfirmasi untuk menandai pemasok sebagai supplier BBM", sebab: "Kotak konfirmasi di bawah nama pemasok belum dicentang.", solusi: "Periksa namanya sekali lagi, centang kotaknya, lalu simpan." },
  { pesan: "Persen harus 0–100", sebab: "Persen pajak diisi minus atau lebih dari 100.", solusi: "Ketik persennya saja, misalnya 7,5. Jangan mengetik nilai rupiahnya." },
  { pesan: "Periode tumpang tindih dengan periode aktif … s/d … (id …) milik supplier yang sama", sebab: "Ada hari yang tercakup dua harga untuk supplier itu.", solusi: "Ubah tanggal akhir periode lama menjadi sehari sebelum periode baru, simpan, lalu simpan periode barunya." },
  { pesan: "Supplier … tidak aktif", sebab: "Harga periode dibuat atau diubah untuk supplier yang sudah dinonaktifkan.", solusi: "Aktifkan supplier itu di tab [[Supplier]], atau pilih supplier lain." },
  { pesan: "Cabang belum dipilih. Buka tab Cabang (menu Transaksi › Cabang) lalu pilih cabang aktif.", sebab: "Anda menambah tangki, tetapi belum punya cabang aktif.", solusi: "Pilih cabangnya dulu. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Kode tangki … sudah dipakai", sebab: "Kode itu milik tangki lain. Tangkinya bisa nonaktif atau berada di cabang yang tidak Anda lihat.", solusi: "Pakai kode lain. Bila tangkinya sama, aktifkan lagi tangki yang lama." },
  { pesan: "cm harus lebih besar dari baris sebelumnya", sebab: "Urutan tinggi di tabel kalibrasi tidak naik, biasanya karena salah ketik atau salah urut di Excel.", solusi: "Urutkan dua kolomnya dari cm terkecil, lalu tempel ulang. Pesan **Liter harus lebih besar dari baris sebelumnya** diatasi dengan cara yang sama." },
  { pesan: "Minimal 2 titik kalibrasi", sebab: "Tabel kalibrasi baru berisi satu baris atau masih kosong.", solusi: "Lengkapi tabelnya. Makin rapat titiknya, makin tepat hitungan liternya." },
  { pesan: "Tidak ada baris valid. Tempel dua kolom (cm, liter) dari Excel.", sebab: "Yang ditempel hanya satu kolom, atau isinya bukan angka.", solusi: "Salin tepat dua kolom yang bersebelahan: cm di kiri, liter di kanan." },
  { pesan: "Tidak ada model yang belum punya fuel rate", sebab: "Model yang dicari sudah punya fuel rate, termasuk yang dinonaktifkan, atau tidak ada unit aktifnya.", solusi: "Cari modelnya di tab [[Fuel Rate]] dengan filter Semua, lalu ubah atau aktifkan." },
  { pesan: "Nama lokasi sudah dipakai oleh alamat \"…\"", sebab: "Dua alamat kirim tidak boleh bernama sama.", solusi: "Tambahkan pembeda di namanya, atau ubah alamat yang sudah ada." },
  { pesan: "Anda tidak memiliki izin melihat Master Fuel Management.", sebab: "Akun Anda belum punya hak Lihat untuk menu Master.", solusi: "Minta admin sistem menambahkan hak Lihat. Pembuat PO dan petugas Penerimaan serta Solar Keluar juga memerlukannya." },
];

export const FAQ = [
  { q: "Harga supplier berubah. Apakah PO lama ikut berubah?", a: "Tidak. Tarif dan harga ikut tersimpan saat PO dibuat, termasuk di PO Draft. Harga baru hanya dipakai PO yang dibuat sesudahnya." },
  { q: "Kenapa harga dasar di form PO kosong?", a: "Belum ada Harga Periode aktif yang mencakup tanggal PO untuk supplier itu. Tambahkan periodenya, atau ketik harganya langsung di PO." },
  { q: "OAT sudah diisi di Harga Periode, kenapa tidak ikut terhitung?", a: "OAT belum dicentang di data suppliernya. Buka supplier itu, centang [[OAT]], lalu simpan." },
  { q: "Apa bedanya supplier, transportir, dan mitra?", a: "Supplier menjual solar. Transportir mengangkutnya. Mitra adalah pihak luar yang meminjam atau meminjamkan solar. Satu perusahaan boleh terdaftar di lebih dari satu tab." },
  { q: "Kenapa tangki baru tidak bisa dipakai di Solar Keluar?", a: "Saldo awalnya belum diisi. Buka [Stok Solar](doc:fuel-stok), tab Saldo Awal, dan isi sisa solar di tangki itu. Tangki kosong diisi 0." },
  { q: "Di mana memilih cabang untuk tangki baru?", a: "Tidak ada isian cabang di form tangki. Tangki masuk ke cabang aktif Anda, jadi periksa dulu tab [Cabang](doc:fuel-cabang)." },
  { q: "Tangki tidak punya sertifikat tera. Apa yang diisi?", a: "Untuk tangki kotak atau silinder tegak, hitung sendiri: luas dasar dalam cm² dibagi 1.000 adalah liter per cm. Untuk tangki rebah, minta tabel ukurnya ke pembuat tangki, karena satu angka tera akan salah di hampir semua tinggi." },
  { q: "Bisakah data yang salah dihapus?", a: "Tidak. Perbaiki lewat ikon pensil, atau nonaktifkan bila tidak dipakai lagi." },
  { q: "Kenapa kolom Standar di laporan kosong untuk unit tertentu?", a: "Modelnya belum punya fuel rate, fuel rate-nya nonaktif, atau kategorinya berbeda dengan kategori unit. Periksa di tab [[Fuel Rate]]." },
  { q: "Apakah Simulasi harga menyimpan sesuatu?", a: "Tidak. Ia hanya alat hitung untuk mencocokkan tarif. Harga yang dipakai PO tetap diambil dari Harga Periode." },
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
