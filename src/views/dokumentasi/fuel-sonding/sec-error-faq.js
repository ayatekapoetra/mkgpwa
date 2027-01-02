"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Sonding tutup … belum bisa diisi — baru bisa mulai … WITA (D+1 06.00).", sebab: "Hari operasional yang dipilih belum selesai. Sondingnya baru dibuka pukul 06.00 keesokan harinya.", solusi: "Periksa tanggalnya. Untuk pengukuran pagi ini, pilih hari operasional kemarin." },
  { pesan: "Tangki … terkunci — sonding tutup … belum diisi. Isi dulu sebelum transaksi hari ini.", sebab: "Muncul di form Solar Keluar atau Transfer. Sonding hari sebelumnya untuk tangki itu belum ada.", solusi: "Klik [[Isi sonding … →]] di kotak merah, isi hasil ukurnya, lalu simpan transaksinya lagi." },
  { pesan: "Sebagian belum tersimpan. Perbaiki lalu tekan Simpan lagi — tangki yang sudah berhasil tidak dikirim ulang.", sebab: "Ada tangki atau foto yang gagal dikirim.", solusi: "Baca tulisan bertanda ✗ atau ⚠ di tiap baris, perbaiki, lalu klik [[Simpan]] lagi." },
  { pesan: "Melebihi batas tera tangki (… cm)", sebab: "Tinggi yang diketik lebih besar dari tinggi tangki menurut tera atau tabel ukurnya.", solusi: "Periksa salah ketik, misalnya 820 untuk 82,0. Bila tinggi itu memang benar, minta admin memeriksa tera tangki di [Master Fuel](doc:fuel-master)." },
  { pesan: "Melebihi kapasitas … L (+1%)", sebab: "Liter yang diketik melebihi kapasitas tangki ditambah 1%.", solusi: "Periksa angkanya. Bila kapasitas di Master Fuel salah, minta admin memperbaikinya." },
  { pesan: "Isi tinggi (cm)", sebab: "Isiannya kosong atau memuat huruf. Di tangki tanpa tera, pesannya “Isi liter”.", solusi: "Ketik angka saja, misalnya 82 atau 82,5." },
  { pesan: "Fitur ini memerlukan koneksi internet", sebab: "Perangkat Anda sedang tidak tersambung internet saat menyimpan atau mengunggah foto.", solusi: "Cari sinyal dan tetap di halaman itu, lalu klik [[Simpan]] atau [[Unggah foto lagi]]." },
  { pesan: "Sonding tutup … sudah ada; gunakan ubah (PUT)", sebab: "Sonding tangki itu sudah tersimpan, oleh orang lain atau oleh percobaan Anda sebelumnya saat sinyal lambat.", solusi: "Klik [[Batal]] untuk kembali ke tab Sonding dan periksa angkanya. Bila salah, klik [[Ubah]] di baris tangki itu." },
  { pesan: "Lampiran sonding terkunci: tangki sudah punya transaksi hari operasional berikutnya", sebab: "Sonding baru diisi setelah ada transaksi hari berikutnya, jadi fotonya ditolak. Angkanya sudah tersimpan.", solusi: "Klik [[Batal]] di form, atau [[Lewati]] di tab Sonding. Simpan fotonya sendiri bila diperlukan." },
  { pesan: "Sonding … terkunci: tangki sudah punya transaksi hari operasional … (…)", sebab: "Sonding diubah setelah tangki dipakai pada hari operasional berikutnya.", solusi: "Lihat cara membukanya di bagian 3.5. Bila angkanya tidak dipakai untuk opname, biarkan saja." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Tangki sudah punya opname disetujui pada hari itu atau sesudahnya.", solusi: "Minta penyetuju membatalkan opname yang disebut di [Opname Solar](doc:fuel-opname), perbaiki sondingnya, lalu ajukan opname lagi." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Sonding yang diubah berada di bulan yang sudah ditutup.", solusi: "Minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Tidak ada yang berubah", sebab: "Ubah sonding disimpan dengan angka yang sama.", solusi: "Ganti angkanya, atau klik [[Batal]]." },
  { pesan: "Rentang maksimal 62 hari", sebab: "Rentang tanggal di tab Rekap terlalu panjang.", solusi: "Perpendek rentangnya, misalnya per bulan, lalu klik [[Terapkan]]." },
  { pesan: "Anda tidak memiliki izin menambah sonding.", sebab: "Akun Anda hanya boleh melihat.", solusi: "Minta admin memberi hak akses Tambah di menu Sonding Tutup." },
];

export const FAQ = [
  { q: "Apakah sonding mengubah stok tangki?", a: "Tidak. Sonding hanya dibandingkan dengan stok. Untuk menyamakan stok dengan isi tangki, ajukan [Opname Solar](doc:fuel-opname)." },
  { q: "Statusnya SELISIH. Apakah Solar Keluar hari ini tetap terkunci?", a: "Tidak. Kunci terbuka begitu sonding tersimpan, apa pun statusnya. Selisihnya tetap perlu ditelusuri." },
  { q: "Kenapa selisih berubah padahal sondingnya tidak diubah?", a: "Ada transaksi hari itu yang baru dicatat, dikoreksi, atau diverifikasi, sehingga stok sistemnya berubah. Setelah opname hari itu disetujui, selisihnya menjadi 0." },
  { q: "Tangki sedang kosong. Perlu disonding?", a: "Perlu, isi 0. Kunci transaksi berlaku untuk semua tangki aktif yang sudah punya saldo awal." },
  { q: "Sonding kemarin salah, tetapi sudah terkunci. Harus bagaimana?", a: "Bila angkanya tidak dipakai untuk opname, biarkan. Sonding tidak mengubah stok, dan sonding besok akan menunjukkan keadaan yang benar. Bila dibutuhkan untuk opname akhir bulan, ikuti cara membuka kunci di bagian 3.5." },
  { q: "Kenapa tanggal di form bukan kemarin?", a: "Form memilih hari terakhir yang masih punya tangki belum diukur. Selain itu, hari operasional baru berganti pukul 07.00. Ganti tanggalnya bila Anda ingin mengisi hari lain." },
  { q: "Solar keluar pukul 06.30 pagi masuk hari yang mana?", a: "Masih hari operasional kemarin, karena harinya berganti pukul 07.00. Bila tangki diukur pukul 06.15 lalu dipakai pukul 06.30, solar itu akan terlihat sebagai selisih." },
  { q: "Di mana melihat foto yang sudah diunggah?", a: "Fotonya tersimpan, dan nama berkasnya tercatat di Riwayat pada [[Rincian]]. Layar ini belum punya tombol untuk membuka gambarnya." },
  { q: "Bisakah satu tangki disonding dua kali untuk hari yang sama?", a: "Tidak. Satu tangki hanya punya satu sonding per hari operasional. Bila diukur ulang, pakai [[Ubah]] dengan alasan." },
  { q: "Kenapa tangki saya tidak tampil?", a: "Yang tampil hanya tangki aktif milik cabang yang sedang Anda buka. Periksa cabang di tab [[Cabang]] atau status tangki di [Master Fuel](doc:fuel-master)." },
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
