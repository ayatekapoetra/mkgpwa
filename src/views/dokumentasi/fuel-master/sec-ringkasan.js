"use client";

import { Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Master Fuel">
      <P>Master Fuel berisi data dasar yang dipilih di semua form solar: supplier, tangki, harga, alamat, dan seterusnya. Data di sini cukup diisi sekali, lalu diperbaiki bila ada perubahan.</P>

      <SubTitle id="ringkasan-isi">1.1 Isi tiap tab dan dipakai di mana</SubTitle>
      <DocTable
        columns={[{ key: "tab", label: "Tab", width: 170 }, { key: "isi", label: "Isinya" }, { key: "dipakai", label: "Dipakai di" }]}
        rows={[
          { tab: "[[Supplier]]", isi: "Penjual solar, tempo bayar, dan tarif pajak yang ditagihnya.", dipakai: "[Purchase Order](doc:fuel-purchase-order)" },
          { tab: "[[Transportir]]", isi: "Perusahaan pengangkut solar.", dipakai: "[Penerimaan](doc:fuel-penerimaan)" },
          { tab: "[[Tangki]]", isi: "Kapasitas dan cara mengubah cm menjadi liter. Di bawahnya ada Pengaturan Sonding.", dipakai: "Penerimaan, Solar Keluar, Transfer, Stok, Sonding, dan Opname" },
          { tab: "[[Fuel Rate]]", isi: "Standar pemakaian solar per model unit.", dipakai: "Kolom Standar di [Laporan](doc:fuel-laporan)" },
          { tab: "[[Harga Periode]]", isi: "Harga dasar dan ongkos angkut supplier per rentang tanggal.", dipakai: "Terisi sendiri saat membuat PO" },
          { tab: "[[Alamat Kirim]]", isi: "Lokasi bongkar solar.", dipakai: "PO, tercetak sebagai tujuan kirim" },
          { tab: "[[Mitra Transfer]]", isi: "Pihak luar yang pinjam-meminjam solar.", dipakai: "[Transfer](doc:fuel-transfer)" },
          { tab: "[[Cabang]]", isi: "Cabang fuel, awalan nomor PO, dan pengguna yang boleh membukanya.", dipakai: "Semua transaksi solar" },
        ]} />

      <SubTitle id="ringkasan-bukan">1.2 Yang tidak diatur di sini</SubTitle>
      <DocTable
        columns={[{ key: "data", label: "Data", width: 260 }, { key: "tempat", label: "Diatur di" }]}
        rows={[
          { data: "Isi awal tiap tangki", tempat: "[Stok Solar](doc:fuel-stok), tab Saldo Awal. Tangki baru belum bisa dipakai sebelum saldo awalnya ada." },
          { data: "Cabang kerja Anda dan pengguna cabang", tempat: "Dijelaskan di panduan [Cabang Fuel](doc:fuel-cabang)." },
          { data: "Unit dan alat berat", tempat: "Master equipment. Tab Fuel Rate hanya mengambil nama modelnya." },
        ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "peran", label: "Peran", width: 200 }, { key: "tugas", label: "Tugas" }, { key: "hak", label: "Hak akses yang diperlukan", width: 260 }]}
        rows={[
          { peran: <b>Admin fuel</b>, tugas: "Menambah data, memperbaiki, menonaktifkan, memindahkan tangki, dan mengatur toleransi sonding.", hak: "Master: Lihat, Tambah, dan Ubah" },
          { peran: <b>Pembuat PO</b>, tugas: "Memilih supplier dan alamat, dan memakai harga periode di form PO.", hak: "Master: Lihat. Tanpa hak ini, pilihan di form PO tidak termuat." },
          { peran: <b>Petugas lapangan</b>, tugas: "Memilih tangki, transportir, dan mitra di form transaksi.", hak: "Master: Lihat, supaya tangki dan transportir bisa dipilih di form Penerimaan dan Solar Keluar. Ditambah izin [cabangnya](doc:fuel-cabang)." },
          { peran: <b>Tim akunting</b>, tugas: "Menentukan perlakuan ongkos angkut solar dan memastikan tempo supplier benar.", hak: "Master: Lihat. Perubahannya dikerjakan admin fuel." },
        ]} />
      <DocTable
        columns={[{ key: "hak", label: "Hak di menu Master", width: 200 }, { key: "membuka", label: "Yang bisa dilakukan" }]}
        rows={[
          { hak: <b>Lihat</b>, membuka: "Membuka layar Master, mencari data, dan memakai kalkulator tangki." },
          { hak: <b>Tambah</b>, membuka: "Tombol [[+ Tambah …]] di tiap tab." },
          { hak: <b>Ubah</b>, membuka: "Edit, Nonaktifkan, Aktifkan, Pindah cabang, Pengaturan Sonding, dan daftar pengguna cabang." },
        ]} />
      <Callout type="info" title="Tidak ada tombol hapus">
        Data master tidak bisa dihapus supaya transaksi lama tetap punya nama supplier dan tangkinya. Data yang tidak dipakai lagi cukup dinonaktifkan.
      </Callout>
    </DocSection>
  );
}
