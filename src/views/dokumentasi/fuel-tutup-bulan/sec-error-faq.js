"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Bulan … belum bisa ditutup: …", sebab: "Ada data yang berubah setelah halaman dibuka, sehingga salah satu pemeriksaan tidak lulus lagi.", solusi: "Baca nama pemeriksaan di pesannya. Daftarnya sudah dihitung ulang, jadi perbaiki baris yang sekarang merah." },
  { pesan: "Bulan … sudah ditutup", sebab: "Orang lain sudah menutup bulan itu lebih dulu.", solusi: "Muat ulang halaman. Nama penutupnya tertulis di bawah judul." },
  { pesan: "Buka dulu bulan …: bulan dibuka dari yang terakhir", sebab: "Ada bulan sesudahnya yang masih ditutup.", solusi: "Buka bulan yang disebut lebih dulu, lalu ulangi. Setelah koreksi, tutup kembali dari bulan yang paling lama." },
  { pesan: "Biaya solar bulan ini sudah dijurnal di mkgkeu (…). Bulan bisa dibuka lagi setelah akunting membatalkan jurnal itu.", sebab: "Akuntan sudah menjalankan Proses HPP BBM untuk bulan itu, sehingga tombol Buka Lagi mati.", solusi: "Minta akuntan menekan [[Batalkan proses]] di mkgkeu, menu Persediaan, Proses HPP BBM. Setelah itu muat ulang halaman ini." },
  { pesan: "HPP BBM … … sudah diposting di mkgkeu. Minta akunting membalik proses HPP itu dahulu.", sebab: "Biaya solar dijurnal tepat setelah Anda membuka halaman.", solusi: "Sama seperti di atas: minta akuntan membatalkan Proses HPP BBM bulan itu, lalu klik [[Buka Lagi]] sekali lagi." },
  { pesan: "Alasan minimal 10 karakter", sebab: "Alasan membuka bulan terlalu pendek.", solusi: "Tulis alasan yang menyebut transaksi yang akan diperbaiki, paling panjang 255 huruf." },
  { pesan: "Bulan … tidak sedang ditutup", sebab: "Bulan itu sudah dibuka lagi oleh orang lain.", solusi: "Muat ulang halaman dan baca siapa yang membukanya di [[Riwayat]]." },
  { pesan: "mkgkeu menolak ringkasan ini: …", sebab: "Liter sudah dikirim, tetapi mkgkeu tidak bisa memprosesnya. Alasannya ditulis setelah titik dua.", solusi: "Salin pesannya ke akuntan. Bulan tidak perlu dibuka lagi kecuali akuntan memintanya." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Pesan ini muncul di Penerimaan, Solar Keluar, Transfer, Opname, atau Stok Solar. Tanggal transaksinya ada di bulan yang sudah ditutup.", solusi: "Periksa tanggal dan jamnya. Bila memang benar, minta penyetuju membuka bulan itu lewat [[Buka Lagi]]." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Bulan sudah dibuka lagi, tetapi opname akhir bulannya masih berlaku.", solusi: "Minta penyetuju membatalkan opname yang disebut di [Opname Solar](doc:fuel-opname), perbaiki transaksinya, lalu ajukan opname lagi." },
  { pesan: "Anda tidak memiliki izin melihat Tutup Bulan Solar.", sebab: "Hak akses Lihat untuk menu ini belum diberikan.", solusi: "Minta admin menambahkan hak akses menu Tutup Bulan Solar untuk akun Anda." },
  { pesan: "Cabang belum dipilih. Buka tab Cabang (menu Transaksi › Cabang) lalu pilih cabang aktif.", sebab: "Anda belum memilih cabang kerja.", solusi: "Buka tab [[Cabang]] dan pilih cabangnya. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Tutup Bulan Solar belum aktif di server ini. Hubungi admin sistem.", sebab: "Fitur ini belum disiapkan di server.", solusi: "Hubungi admin sistem. Transaksi solar lain tetap bisa dipakai." },
];

export const FAQ = [
  { q: "Kenapa tombol Tutup Bulan tidak bisa diklik?", a: "Masih ada pemeriksaan merah. Jumlahnya tertulis di kanan atas daftar. Tombolnya menyala setelah tertulis Siap ditutup." },
  { q: "Kenapa tombol Tutup Bulan atau Buka Lagi tidak tampil?", a: "Tutup Bulan perlu hak akses Tambah, dan Buka Lagi perlu hak akses Setujui. Hubungi admin bila Anda memang bertugas melakukannya." },
  { q: "Bolehkah menutup bulan bila sonding hariannya ada yang bolong?", a: "Boleh, karena itu hanya peringatan kuning. Yang wajib hanya sonding hari terakhir, karena dipakai untuk opname." },
  { q: "Apakah semua cabang harus ditutup pada waktu yang sama?", a: "Tidak. Tiap cabang ditutup sendiri. Tetapi akuntan baru bisa menghitung biaya solar satu PT setelah semua cabang PT itu ditutup." },
  { q: "Kenapa transfer ke cabang lain ditolak padahal cabang saya belum tutup bulan?", a: "Cabang tangki tujuannya sudah menutup bulan itu. Transfer menyentuh stok kedua cabang, jadi keduanya harus masih terbuka. Selesaikan semua transfer antar cabang sebelum salah satu menutup bulan." },
  { q: "Apakah tangki nonaktif ikut diperiksa?", a: "Hanya bila stoknya belum nol. Tangki nonaktif tidak tampil di form opname, jadi aktifkan dulu di [Master Fuel](doc:fuel-master), opname tangkinya, lalu nonaktifkan lagi setelah stoknya nol." },
  { q: "Boleh menutup bulan sebelum integrasi akuntansi dinyalakan?", a: "Boleh. Transaksinya tetap terkunci, hanya saja tidak ada yang dikirim ke mkgkeu. Kolom Jurnal berisi Tidak dijurnal." },
  { q: "Apakah angka di ringkasan berubah setelah bulan ditutup?", a: "Tidak. Angkanya disimpan saat bulan ditutup. Bila bulan dibuka lagi, angkanya dihitung ulang mengikuti transaksi terbaru." },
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
