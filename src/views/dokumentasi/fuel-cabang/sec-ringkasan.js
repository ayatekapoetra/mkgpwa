"use client";

import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Cabang Fuel">
      <P>Cabang fuel adalah lokasi kerja yang punya tangki, PO, dan catatan solarnya sendiri. Sebelum mencatat apa pun, pilih dulu cabang tempat Anda bekerja.</P>

      <SubTitle id="ringkasan-tempat">1.1 Dua layar yang mengatur cabang</SubTitle>
      <DocTable
        columns={[{ key: "layar", label: "Layar", width: 220 }, { key: "guna", label: "Gunanya" }, { key: "siapa", label: "Dipakai oleh", width: 200 }]}
        rows={[
          { layar: <b>Tab Cabang di menu Transaksi</b>, guna: "Memilih cabang aktif dan membaca ringkasannya: PO bulan ini, stok hari ini, dan pemakaian.", siapa: "Semua pengguna" },
          { layar: <b>Tab Cabang di Master</b>, guna: "Membuat cabang, mengatur awalan nomor PO, dan menentukan siapa yang boleh membukanya.", siapa: "Admin fuel" },
        ]} />

      <SubTitle id="ringkasan-saring">1.2 Yang mengikuti cabang aktif</SubTitle>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian", width: 300 }, { key: "ikut", label: "Yang tampil" }]}
        rows={[
          { bagian: "Purchase Order, Penerimaan, Solar Keluar, Transfer, Stok Solar, Sonding Tutup, Opname, Tutup Bulan", ikut: "Hanya data cabang aktif. Data baru juga tercatat di cabang itu." },
          { bagian: "Tangki tujuan di [Transfer](doc:fuel-transfer)", ikut: "Tangki semua cabang, supaya solar bisa dikirim ke cabang lain." },
          { bagian: "[Laporan](doc:fuel-laporan)", ikut: "Punya pilihan cabang sendiri. Isinya semua cabang yang diizinkan untuk Anda." },
          { bagian: "[Master Fuel](doc:fuel-master)", ikut: "Supplier, harga, alamat, mitra, dan fuel rate dipakai bersama. Tangki yang tampil berasal dari semua cabang yang diizinkan untuk Anda." },
        ]} />
      <Callout type="warning" title="Nama cabang aktif hanya terlihat di tab Cabang">
        Tab lain tidak menampilkannya. Bila Anda bekerja untuk lebih dari satu cabang, biasakan memeriksa tab [[Cabang]] dulu setiap mulai bekerja.
      </Callout>
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "peran", label: "Peran", width: 190 }, { key: "tugas", label: "Tugas" }, { key: "hak", label: "Hak akses yang diperlukan", width: 280 }]}
        rows={[
          { peran: <b>Pengguna fuel</b>, tugas: "Memilih cabang aktif dan membaca ringkasannya.", hak: "Hak Lihat di salah satu menu Transaksi Fuel, dan dicentang di cabangnya" },
          { peran: <b>Admin fuel</b>, tugas: "Membuat dan mengubah cabang, mencentang pengguna, dan memindahkan tangki.", hak: "Master: Lihat, Tambah (cabang baru), dan Ubah (selebihnya)" },
          { peran: <b>Administrator</b>, tugas: "Memberi hak akses menu kepada pengguna baru.", hak: "Otomatis boleh membuka semua cabang" },
        ]} />
      <P>Seorang pengguna baru perlu **dua** hal: hak akses menu dari administrator dan centang cabang dari admin fuel. Tanpa hak menu, namanya belum muncul di daftar pengguna cabang.</P>
    </DocSection>
  );
}
