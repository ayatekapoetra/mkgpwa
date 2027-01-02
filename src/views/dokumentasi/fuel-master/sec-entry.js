"use client";

import { Callout, DocSection, Steps, SubTitle } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <SubTitle id="entry-supplier">5.1 Menyiapkan supplier sampai harganya muncul di PO</SubTitle>
      <Steps steps={[
        { title: "Siapkan satu faktur atau penawaran supplier", body: "Anda perlu harga dasar, daftar pajak yang ditagih, ongkos angkut, dan harga akhir per liter." },
        { title: "Tambahkan supplier", body: "Di tab [[Supplier]], klik [[+ Tambah Supplier]]. Pilih pemasok yang sudah ada bila namanya sudah terdaftar di Master Pemasok." },
        { title: "Centang elemen harga sesuai faktur", body: "Ubah persennya bila berbeda dengan standar, lalu tentukan pembulatan." },
        { title: "Cocokkan dengan Simulasi harga", body: "Ketik harga dasar, OAT, dan qty dari faktur. Baris Total harus sama dengan faktur." },
        { title: "Simpan, lalu isi Harga Periode", body: "Pilih supplier tadi, isi tanggal mulai, tanggal akhir, harga dasar, dan OAT." },
        { title: "Tambahkan alamat kirim dan transportir", body: "Lewati langkah ini bila keduanya sudah ada." },
        { title: "Periksa di form PO", body: "Buka [Purchase Order](doc:fuel-purchase-order) dan pilih supplier itu. Harga dasar dan OAT harus terisi sendiri. Tutup form tanpa menyimpan bila hanya memeriksa." },
      ]} />

      <SubTitle id="entry-tangki">5.2 Menyiapkan tangki baru</SubTitle>
      <Steps steps={[
        { title: "Pilih cabang aktif", body: "Buka tab [Cabang](doc:fuel-cabang) di menu Transaksi dan pastikan cabangnya cabang tempat tangki itu berada." },
        { title: "Tambahkan tangki", body: "Di tab [[Tangki]], klik [[+ Tambah Tangki]]. Isi kode, nama, kapasitas, dan metode perhitungannya." },
        { title: "Isi tera atau tabel kalibrasi", body: "Ambil dari sertifikat tangki. Tabel yang panjang lebih cepat ditempel dari Excel." },
        { title: "Uji dua atau tiga tinggi", body: "Pakai isian [[Uji tinggi (cm)]] dan bandingkan dengan sertifikat, termasuk tinggi saat penuh." },
        { title: "Simpan, lalu isi saldo awal", body: "Buka [Stok Solar](doc:fuel-stok), tab Saldo Awal. Sesudah itu tangki bisa dipakai di semua transaksi." },
      ]} />
      <Callout type="tip" title="Tangki terlanjur masuk cabang yang salah">
        Pindahkan lewat [[Pindah cabang]], paling cepat mulai hari operasional berikutnya. Kerjakan sebelum ada transaksi di tangki itu.
      </Callout>
    </DocSection>
  );
}
