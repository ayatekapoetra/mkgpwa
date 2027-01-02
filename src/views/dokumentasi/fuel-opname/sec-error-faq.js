"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Hari operasional … belum selesai (berakhir … 07:00 WITA)", sebab: "Hari yang dipilih masih berjalan. Solar masih bisa keluar sampai pukul 06.59.", solusi: "Tunggu sampai pukul 07.00, atau pilih hari yang lebih lama." },
  { pesan: "… tangki belum punya Sonding Tutup hari itu, jadi belum bisa diajukan.", sebab: "Hasil ukur tangki itu belum ada, sehingga tidak ada angka pembanding.", solusi: "Klik [[Isi sonding]] di baris tangkinya. Tangki lain tetap bisa diajukan lebih dulu." },
  { pesan: "Tangki …: nilai sonding berubah menjadi … L. Periksa lagi lalu ajukan.", sebab: "Sonding diubah orang lain setelah form Anda terbuka. Belum ada tangki yang terajukan.", solusi: "Periksa angka baru dan centangnya, lalu klik [[Ajukan]] lagi." },
  { pesan: "Stock sekarang … L dan nilai sonding … L. Periksa selisihnya lagi lalu setujui.", sebab: "Stock atau sonding berubah setelah Anda membuka rincian opname. Opname belum disetujui.", solusi: "Baca selisih yang baru di layar, lalu klik [[Setujui]] lagi bila wajar." },
  { pesan: "Angkanya berubah sejak diajukan (stock … L, nilai sonding … L). Periksa selisihnya sebelum menyetujui.", sebab: "Ada transaksi yang baru dicatat atau sonding yang diubah setelah pengajuan. Angka di dalam kurung adalah angka lama.", solusi: "Bandingkan dengan angka di atasnya. Bila wajar, setujui. Tidak perlu diajukan ulang." },
  { pesan: "Masih ada penerimaan belum diverifikasi sampai …: …", sebab: "Tangki itu punya penerimaan berstatus Draft atau Menunggu verifikasi pada atau sebelum hari opname.", solusi: "Selesaikan penerimaan yang disebut di [Penerimaan](doc:fuel-penerimaan), lalu setujui lagi dengan angka yang baru." },
  { pesan: "Opname yang Anda ajukan sendiri harus disetujui orang lain.", sebab: "Anda pengaju opname ini.", solusi: "Minta pengguna lain yang punya hak akses Setujui." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Muncul saat mengubah transaksi, atau saat mengajukan, menyetujui, dan membatalkan opname. Tangki itu punya opname disetujui pada hari yang sama atau sesudahnya.", solusi: "Batalkan opname yang disebut, kerjakan perbaikannya, lalu ajukan opname lagi." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Hari opname berada di bulan yang sudah ditutup.", solusi: "Minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Tangki … sudah punya opname … untuk …", sebab: "Orang lain baru saja mengajukan opname untuk tangki dan hari yang sama.", solusi: "Buka opname yang disebut. Lanjutkan yang itu, atau batalkan dulu bila ingin mengajukan yang baru." },
  { pesan: "Alasan minimal 10 karakter", sebab: "Alasan tolak atau batal terlalu pendek.", solusi: "Tulis penyebabnya dengan jelas, 10 sampai 255 huruf." },
  { pesan: "Opname … berstatus …", sebab: "Opname itu sudah diproses orang lain saat Anda membukanya.", solusi: "Tutup rinciannya, lalu buka lagi untuk melihat status terakhir." },
  { pesan: "Tidak ada tangki dengan saldo awal pada hari ini di cabang aktif.", sebab: "Cabang yang Anda buka tidak punya tangki aktif yang sudah punya saldo awal pada hari yang dipilih.", solusi: "Periksa cabang di tab [[Cabang]] dan tanggalnya. Bila tangkinya baru, isi saldo awalnya di [Stok Solar](doc:fuel-stok), tab [[Saldo Awal]]." },
  { pesan: "Anda tidak memiliki izin melihat Opname Solar.", sebab: "Hak akses menu Opname Solar belum diberikan.", solusi: "Minta admin memberi hak akses Lihat." },
];

export const FAQ = [
  { q: "Kenapa saya tidak bisa mengetik liternya?", a: "Supaya angka opname selalu sama dengan bukti ukurnya. Liter fisik hanya diambil dari [Sonding Tutup](doc:fuel-sonding), dan stok dihitung sistem." },
  { q: "Kenapa tombol Setujui tidak tampil?", a: "Anda pengajunya, Anda tidak punya hak akses Setujui, atau statusnya bukan lagi Menunggu persetujuan." },
  { q: "Selisihnya melewati toleransi. Apakah tetap bisa disetujui?", a: "Bisa. Warna merah hanya peringatan. Pastikan penyebabnya sudah ditelusuri, karena setelah disetujui transaksinya terkunci." },
  { q: "Sonding hari terakhir salah, tetapi tangkinya sudah dipakai lagi. Harus bagaimana?", a: "Sondingnya terkunci oleh transaksi hari berikutnya. Ikuti cara membukanya di panduan [Sonding Tutup](doc:fuel-sonding), perbaiki angkanya, lalu lanjutkan opname." },
  { q: "Apakah semua tangki harus diopname bersamaan?", a: "Tidak. Tiap tangki punya nomor dan persetujuan sendiri. Untuk tutup bulan, semuanya harus sudah disetujui pada hari terakhir bulan." },
  { q: "Bolehkah opname di tengah bulan?", a: "Boleh, untuk hari apa pun yang sudah selesai dan sudah disonding. Opname hari terakhir bulan tetap diperlukan untuk Tutup Bulan." },
  { q: "Kenapa tangki saya tidak muncul di form?", a: "Tangki itu nonaktif, belum punya saldo awal pada hari yang dipilih, atau berada di cabang lain pada hari itu." },
  { q: "Kenapa saldo di baris Opname pada kartu stok tidak sama dengan nilai sonding?", a: "Solar Keluar antara tengah malam dan 06.59 masih milik hari operasional itu, tetapi tertulis di tanggal berikutnya, sesudah baris Opname. Setelah baris-baris itu dihitung, saldonya sama dengan nilai sonding." },
  { q: "Opname ditolak. Apakah nomornya dipakai lagi?", a: "Tidak. Pengajuan berikutnya mendapat nomor baru, dan opname yang ditolak tetap tersimpan di daftar." },
  { q: "Apakah pengaju bisa menarik opname yang salah?", a: "Bisa, selama statusnya masih Menunggu persetujuan. Buka rinciannya, klik [[Batalkan]], dan isi alasannya." },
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
