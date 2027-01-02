"use client";

import { Bullets, Callout, DocSection, DocTable, SubTitle, Ui } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Opname Solar"
      intro="Opname menyamakan stok di sistem dengan isi tangki yang sebenarnya. Angkanya diambil dari Sonding Tutup, lalu disetujui orang lain.">
      <SubTitle id="ringkasan-beda">1.1 Bedanya dengan Sonding Tutup</SubTitle>
      <DocTable
        columns={[{ key: "hal", label: "Hal", width: 170 }, { key: "sonding", label: "Sonding Tutup" }, { key: "opname", label: "Opname Solar" }]}
        rows={[
          { hal: "**Gunanya**", sonding: "Menunjukkan selisih.", opname: "Menghapus selisih dengan menyesuaikan stok." },
          { hal: "**Kapan**", sonding: "Setiap hari.", opname: "Akhir bulan, atau saat selisih yang nyata perlu dibereskan." },
          { hal: "**Angkanya**", sonding: "Diketik petugas dari hasil ukur.", opname: "Terisi sendiri dari kartu stok dan sonding. Tidak ada yang diketik." },
          { hal: "**Persetujuan**", sonding: "Tidak ada.", opname: "Harus disetujui orang lain." },
          { hal: "**Pengaruh ke stok**", sonding: "Tidak ada.", opname: "Stok berubah setelah disetujui." },
          { hal: "**Kunci**", sonding: "Membuka transaksi hari berikutnya.", opname: "Mengunci transaksi tangki itu sampai hari opname." },
        ]} />

      <SubTitle id="ringkasan-kapan">1.2 Kapan dipakai dan kapan tidak</SubTitle>
      <Bullets items={[
        "**Pakai** di akhir bulan. [Tutup Bulan Solar](doc:fuel-tutup-bulan) menuntut opname hari terakhir yang sudah disetujui untuk semua tangki.",
        "**Pakai** bila hasil ukur sudah benar, semua transaksi sudah dicatat, dan selisihnya tetap ada.",
        "**Jangan pakai** untuk menutupi transaksi yang belum dicatat. Catat dulu transaksinya, karena setelah opname disetujui tanggal itu terkunci.",
        "**Jangan pakai** untuk membetulkan salah ukur. Perbaiki di [Sonding Tutup](doc:fuel-sonding).",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 180 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses", width: 260 }]}
        rows={[
          { siapa: <b>Petugas sonding</b>, tugas: "Mengisi Sonding Tutup hari yang akan diopname.", izin: "Tambah di menu Sonding Tutup" },
          { siapa: <b>Pengaju</b>, tugas: "Memilih hari dan tangki, memeriksa selisihnya, lalu mengajukan.", izin: "Lihat dan Tambah di menu Opname Solar" },
          { siapa: <b>Penyetuju</b>, tugas: "Memeriksa, menyetujui, atau menolak. Bisa juga membatalkan opname yang sudah disetujui.", izin: "Lihat dan Setujui di menu Opname Solar" },
          { siapa: <b>Akuntan</b>, tugas: "Membaca selisih dan riwayatnya sebelum bulan ditutup.", izin: "Lihat di menu Opname Solar" },
        ]} />
      <Callout type="rule" title="Pengaju tidak bisa menyetujui opnamenya sendiri">
        Tombol <Ui>Setujui</Ui> tidak tampil untuk orang yang mengajukan, walau ia punya hak akses Setujui. Siapkan paling sedikit dua orang.
      </Callout>
    </DocSection>
  );
}
