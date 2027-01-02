"use client";

import { DocSection, ErrorTable, FaqList } from "../components";

export const ERRORS = [
  { pesan: "Cabang belum dipilih. Pilih cabang aktif di tab Cabang.", sebab: "Anda belum memilih cabang kerja.", solusi: "Buka tab [[Cabang]] dan pilih cabangnya. Lihat [Cabang Fuel](doc:fuel-cabang)." },
  { pesan: "Belum ada cabang yang diizinkan, hubungi admin", sebab: "Akun Anda belum diberi akses ke cabang mana pun.", solusi: "Minta admin menambahkan Anda di Master Fuel, tab Cabang." },
  { pesan: "Tangki … terkunci: sonding tutup hari operasional … belum diisi", sebab: "Sonding Tutup hari sebelumnya untuk tangki itu belum ada.", solusi: "Isi dulu [Sonding Tutup](doc:fuel-sonding) untuk tangki dan tanggal yang disebut." },
  { pesan: "Tangki … belum punya saldo awal. Input saldo awal dahulu di Stok Solar", sebab: "Tangki belum punya titik mulai stok.", solusi: "Isi saldo awalnya di [Stok Solar](doc:fuel-stok)." },
  { pesan: "Bulan BBM … cabang tangki … sudah ditutup", sebab: "Transaksi bertanggal di bulan yang sudah dikunci.", solusi: "Periksa tanggalnya. Bila memang perlu dikoreksi, minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
  { pesan: "Tangki … sudah diopname … (…). Batalkan opname itu dulu untuk mengubah transaksi sebelumnya.", sebab: "Transaksi terjadi pada atau sebelum tanggal opname yang sudah disetujui.", solusi: "Batalkan opname yang disebut, perbaiki transaksinya, lalu ajukan opname lagi." },
];

export const FAQ = [
  { q: "Kenapa tombol Tambah, Ubah, atau Setujui tidak tampil?", a: "Hak akses untuk tombol itu belum diberikan, atau status dokumennya tidak mengizinkan. Hubungi admin bila Anda memang bertugas melakukannya." },
  { q: "Solar sudah datang, kenapa stok belum bertambah?", a: "Stok baru bertambah setelah penerimaannya diverifikasi. Lihat [Penerimaan Solar](doc:fuel-penerimaan)." },
  { q: "Kenapa stok tangki bisa minus?", a: "Biasanya ada penerimaan yang belum diverifikasi, liter yang salah ketik, atau tangki yang salah dipilih. Telusuri lewat kartu stok di [Stok Solar](doc:fuel-stok)." },
  { q: "Apakah Fuel Management bisa dipakai dari ponsel?", a: "Bisa. Form Solar Keluar, Transfer, dan Sonding menyesuaikan layar ponsel. QR unit bisa dipindai dengan kamera ponsel." },
  { q: "Apakah transaksi solar otomatis masuk ke mkgkeu?", a: "Penerimaan dan tutup bulan mengirim jurnal ke mkgkeu sejak integrasi akuntansi dinyalakan oleh tim akunting. Sebelum itu, Fuel Management hanya mencatat liter dan stok." },
  { q: "Data cabang lain ikut tampil di layar saya?", a: "Tidak. Layar transaksi hanya menampilkan cabang yang sedang Anda buka. Laporan menampilkan cabang yang diizinkan untuk Anda." },
];

export function SecError() {
  return (
    <DocSection id="error" number="9" title="Pesan error yang bisa muncul di semua layar">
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
