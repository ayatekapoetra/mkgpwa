"use client";

import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah membuka dan mengunduh laporan" intro="Contoh: melihat Solar Keluar pekerjaan Mining selama Februari 2027, lalu mengunduhnya.">
      <SubTitle id="entry-langkah">5.1 Langkahnya</SubTitle>
      <Steps steps={[
        { title: "Buka menu Laporan, lalu pilih tab Solar Keluar", body: "Laporan langsung tampil untuk tanggal 1 bulan ini sampai hari ini." },
        { title: "Isi Dari 01/02/2027 dan Sampai 28/02/2027", body: "Periksa juga **Cabang**. Biarkan **Semua** untuk menjumlahkan semua cabang yang diizinkan untuk Anda." },
        { title: "Pilih Pekerjaan Mining, lalu klik Terapkan", body: "Sebelum [[Terapkan]] diklik, angka di layar masih memakai filter yang lama." },
        { title: "Baca kartu Rentang dipilih, lalu tabel rekapnya", body: "Cari hari atau tangki yang angkanya jauh berbeda dari yang lain." },
        { title: "Klik nomor SK yang janggal", body: "Rincian transaksinya terbuka. Koreksi dilakukan di sana, bukan di laporan." },
        { title: "Klik Unduh Excel atau Cetak PDF", body: "Berkasnya tersimpan di folder unduhan. Nama berkas memuat tanggal awal dan akhir rentangnya." },
      ]} />
      <Callout type="warning" title="Unduhan mengikuti filter terakhir yang diterapkan">
        Bila Anda mengganti tanggal lalu langsung mengunduh, berkasnya masih memakai tanggal lama. Klik [[Terapkan]] dulu, tunggu tabelnya berganti, baru unduh.
      </Callout>

      <SubTitle id="entry-berkas">5.2 Excel atau PDF</SubTitle>
      <DocTable
        columns={[{ key: "hal", label: "Hal", width: 150 }, { key: "excel", label: "Unduh Excel" }, { key: "pdf", label: "Cetak PDF" }]}
        rows={[
          { hal: "Cocok untuk", excel: "Mengolah angka: menyaring, menjumlahkan, membandingkan bulan.", pdf: "Dilampirkan atau dicetak." },
          { hal: "Isi", excel: "Lembar **Ringkasan** berisi periode, filter, dan keempat angka kartu. Setelah itu satu lembar untuk tiap tabel.", pdf: "Kop perusahaan, periode, filter, ringkasan, lalu semua tabel." },
          { hal: "Rincian", excel: "Lengkap, tanpa batas 2.000 baris.", pdf: "Lengkap juga. Untuk rentang panjang, halamannya bisa sangat banyak." },
          { hal: "Penanda", excel: "Waktu dibuat ada di lembar Ringkasan.", pdf: "Nama pencetak dan waktunya ada di kaki setiap halaman." },
        ]} />
      <P>Tombol [[Cetak PDF]] mengunduh berkas PDF, tidak langsung mengirimnya ke printer. Buka berkasnya, lalu cetak dari sana.</P>
    </DocSection>
  );
}
