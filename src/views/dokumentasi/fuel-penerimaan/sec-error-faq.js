"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Validasi gagal: Liter akhir … melebihi kapasitas tangki … L lebih dari 1% — periksa sonding", sebab: "Sonding akhir salah ketik atau tangki yang dipilih salah. Total masuk di kotak Hasil juga kosong.", solusi: "Periksa angka cm dan tangkinya. Bila keduanya benar, minta admin memeriksa tera dan kapasitas tangki di [Master Fuel](doc:fuel-master)." },
  { pesan: "Liter akhir … melebihi kapasitas tangki … L", sebab: "Peringatan kuning: liter sonding akhir melebihi kapasitas, tetapi tidak sampai 1%.", solusi: "Periksa lagi angka sonding akhir. Bila sudah benar, penerimaan boleh diteruskan." },
  { pesan: "Sonding akhir harus lebih besar dari sonding awal", sebab: "Kedua angka tertukar, atau salah satunya salah ketik.", solusi: "Isi ukuran sebelum bongkar di Sonding awal dan ukuran sesudah bongkar di Sonding akhir." },
  { pesan: "Wajib diisi bila penambahan tidak 0", sebab: "Penambahan diisi tanpa keterangan.", solusi: "Tulis asal angkanya di Keterangan penambahan, atau kembalikan Penambahan menjadi 0." },
  { pesan: "Tidak ada PO yang dapat diterima", sebab: "Di cabang ini tidak ada PO yang disetujui dan belum ditutup. PO yang sedang direvisi juga tidak muncul.", solusi: "Periksa cabang aktif di tab [[Cabang]], lalu periksa status PO-nya di [Purchase Order](doc:fuel-purchase-order)." },
  { pesan: "Tidak memiliki akses membaca Fuel Management Master", sebab: "Daftar tangki dan transportir diambil dari Master Fuel, sedangkan akun Anda belum punya hak akses Lihat di menu itu.", solusi: "Minta admin memberi hak akses Lihat untuk menu Master Fuel." },
  { pesan: "Tangki harus milik cabang terpilih (…)", sebab: "Cabang aktif Anda berganti setelah form dibuka, atau tangkinya belum menjadi milik cabang ini pada tanggal terima.", solusi: "Pilih cabang yang benar di tab [[Cabang]], periksa tanggal terima, lalu muat ulang form." },
  { pesan: "Draft tersimpan, tetapi … lampiran gagal diunggah. Hapus atau \"Coba lagi\" lampiran merah, lalu klik tombol simpan/ajukan lagi.", sebab: "Sambungan internet terputus saat mengunggah, atau berkasnya rusak.", solusi: "Klik [[Coba lagi]] pada lampiran merah, lalu klik [[Ajukan Verifikasi]] lagi. Penerimaan tidak akan tersimpan dua kali." },
  { pesan: "PO harus berstatus DISETUJUI untuk menerima solar", sebab: "PO-nya sedang direvisi dan menunggu persetujuan saat Anda menyimpan atau mengajukan penerimaan.", solusi: "Tunggu sampai revisi PO disetujui atau ditolak, lalu simpan atau ajukan lagi." },
  { pesan: "PO sudah ditutup, tidak dapat menerima solar lagi", sebab: "PO ditutup setelah penerimaan dibuat sebagai draft, atau setelah penerimaannya ditolak.", solusi: "PO yang ditutup tidak bisa dibuka lagi. Hubungi bagian pembelian untuk memakai PO lain." },
  { pesan: "PO sudah ditutup, penerimaan tidak dapat diverifikasi", sebab: "PO ditutup saat penerimaan masih menunggu verifikasi.", solusi: "Tolak penerimaan ini, lalu catat ulang dengan PO lain yang masih terbuka. Minta bagian pembelian menyiapkan PO-nya." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Tanggal terima berada di bulan yang sudah dikunci.", solusi: "Periksa tanggalnya. Bila sudah benar, minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Ada opname disetujui pada tanggal terima atau sesudahnya.", solusi: "Batalkan opname yang disebut di [Opname Solar](doc:fuel-opname), selesaikan penerimaannya, lalu ajukan opname lagi." },
  { pesan: "Penerimaan sudah masuk Invoice Masukan …. Batalkan invoice itu dahulu.", sebab: "Solar ini sudah ditagihkan, jadi verifikasinya tidak bisa dibatalkan.", solusi: "Batalkan invoice yang disebut, lalu ulangi Batal Verifikasi. Lihat [Invoice Masukan](doc:invoice-masukan)." },
  { pesan: "Kartu stok tidak bisa ditulis (…). Isi saldo awal tangki dahulu.", sebab: "Tangki belum punya saldo awal, atau tanggal terimanya sebelum tanggal saldo awal. Penolakan ini berlaku sejak integrasi akuntansi dinyalakan.", solusi: "Isi saldo awal tangki di [Stok Solar](doc:fuel-stok), lalu verifikasi lagi. Bila saldo awalnya sudah ada, periksa tanggal terima." },
];

export const FAQ = [
  { q: "Kenapa tombol Verifikasi tidak tampil, hanya Tolak?", a: "Anda yang membuat atau mengajukan penerimaan itu. Minta verifikator lain memeriksanya. Bila kotak verifikasinya sama sekali tidak ada, hak akses Setujui belum diberikan atau statusnya bukan Menunggu verifikasi." },
  { q: "Apakah foto wajib dilampirkan?", a: "Sistem tidak mewajibkan. Tetap lampirkan surat jalan dan foto tongkat ukur sebelum dan sesudah bongkar, karena verifikator hanya bisa mencocokkan angka dari situ." },
  { q: "Bisakah menyimpan draft sebelum bongkar selesai?", a: "Tidak. Simpan Draft juga meminta semua isian wajib, termasuk Sonding akhir. Catat dan foto Sonding awal dulu, lalu isi form setelah bongkar selesai." },
  { q: "Bagaimana menghapus draft yang salah?", a: "Tidak ada tombol hapus. Bila isinya bisa diperbaiki, klik [[Edit]]. Bila tidak dipakai, ajukan lalu minta verifikator menolaknya. Jangan dibiarkan sebagai Draft, karena draft menghalangi persetujuan opname dan tutup bulan." },
  { q: "Kenapa PO masih Diterima sebagian padahal semua truk sudah datang?", a: "Liter yang terverifikasi masih di bawah qty PO, biasanya karena selisih ukur. Bila supplier tidak akan mengirim lagi, tutup PO-nya." },
  { q: "Bolehkah solar yang diterima melebihi qty PO?", a: "Boleh, selama PO belum ditutup. Status PO menjadi Diterima penuh." },
  { q: "Kenapa Sisa di daftar berbeda dengan Sisa di kartu PO?", a: "Kolom Sisa di daftar sudah dikurangi draft dan penerimaan yang masih menunggu, dan dihitung sampai kedatangan di baris itu. Kartu PO hanya dikurangi yang sudah terverifikasi." },
  { q: "Satu truk dibongkar ke dua tangki, bagaimana mencatatnya?", a: "Buat dua penerimaan dengan PO dan plat yang sama, satu untuk setiap tangki. Bagi liter surat jalannya ke dua penerimaan itu, sehingga jumlah keduanya sama dengan surat jalan." },
  { q: "Apakah Sonding Tutup harus diisi dulu sebelum mencatat penerimaan?", a: "Tidak. Kunci sonding hanya berlaku untuk Solar Keluar dan Transfer." },
  { q: "Sudah terverifikasi, kenapa stok tangki tidak bertambah?", a: "Lihat Riwayat penerimaan. Bila ada baris STOK_DILEWATI, tangkinya belum punya saldo awal atau tanggal terimanya sebelum tanggal saldo awal. Isi saldo awal di [Stok Solar](doc:fuel-stok), lalu batalkan verifikasi dan verifikasi ulang. Bila tanggal terimanya memang sebelum saldo awal, tidak perlu tindakan, karena solarnya sudah termasuk di saldo awal." },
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
