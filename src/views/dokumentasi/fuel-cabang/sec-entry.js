"use client";

import { Callout, DocSection, Steps, SubTitle } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <SubTitle id="entry-baru">5.1 Membuka cabang baru</SubTitle>
      <Steps steps={[
        { title: "Siapkan awalan nomor PO dan PT pemilik solar", body: "Awalan PO empat angka yang belum dipakai cabang lain. PT pemilik solar ditanyakan ke tim akunting." },
        { title: "Buat cabangnya", body: "Di [[Master]], tab [[Cabang]], klik [[+ Cabang]], isi, lalu simpan." },
        { title: "Centang penggunanya", body: "Klik [[User]] pada baris cabang itu. Centang juga diri Anda bila akun Anda tidak bertanda semua cabang." },
        { title: "Pilih cabang baru itu", body: "Buka tab [[Cabang]] di menu Transaksi, lalu ganti [[Cabang transaksi aktif]]." },
        { title: "Tambahkan tangkinya", body: "Tangki baru masuk ke cabang yang sedang aktif. Caranya ada di panduan [Master Fuel](doc:fuel-master). Tangki dari cabang lain dipindahkan, bukan dibuat ulang." },
        { title: "Isi saldo awal tangki", body: "Buka [Stok Solar](doc:fuel-stok), tab Saldo Awal. Setelah itu cabang siap dipakai." },
      ]} />

      <SubTitle id="entry-pindah">5.2 Memindahkan tangki ke cabang lain</SubTitle>
      <Steps steps={[
        { title: "Tentukan tanggal efektifnya", body: "Pilih besok atau sesudahnya, supaya masih ada waktu merapikan catatan cabang lama." },
        { title: "Habiskan PO cabang lama yang akan dikirim ke tangki itu", body: "PO tetap milik cabang lama dan tidak bisa diterima ke tangki yang sudah pindah." },
        { title: "Lengkapi semua transaksi sebelum tanggal efektif", body: "Penerimaan, Solar Keluar, Transfer, dan sonding. Setelah tangki pindah, catatan bertanggal sebelumnya tidak bisa dimasukkan lagi." },
        { title: "Pindahkan", body: "Di [[Master]], tab [[Tangki]], klik [[Pindah cabang]]. Isi keempat isiannya, lalu klik [[Pindahkan]]." },
        { title: "Periksa riwayatnya", body: "Klik ikon jam pada tangki itu. Baris baru harus menunjukkan cabang tujuan dan tanggal yang benar." },
        { title: "Kabari petugas kedua cabang", body: "Mulai tanggal efektif, tangki itu hanya muncul di form cabang yang baru." },
      ]} />
      <Callout type="warning" title="Periksa sebelum klik Pindahkan">
        Pemindahan tidak bisa dibatalkan, hanya bisa dipindahkan lagi dengan tanggal yang lebih baru.
      </Callout>
    </DocSection>
  );
}
