"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

const KOLOM = [{ key: "nama", label: "Bagian", width: 250 }, { key: "arti", label: "Artinya" }];

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-pilih">4.1 Memilih cabang kerja</SubTitle>
      <FormGuide id="pilih" form={FORMS.pilih} />

      <SubTitle id="form-ringkasan">4.2 Membaca ringkasan cabang</SubTitle>
      <P>Di bawah isian cabang ada ringkasan cabang itu. MTD berarti sejak tanggal 1 bulan ini sampai hari ini, dan satu hari dihitung dari pukul 07.00 sampai 06.59 besoknya.</P>
      <DocTable columns={KOLOM} rows={[
        { nama: "Tangki", arti: "Banyaknya tangki di cabang ini. Tangki nonaktif ikut dihitung." },
        { nama: "PO MTD", arti: "Jumlah PO, liter, dan nilai pesanan bulan ini yang berstatus Menunggu atau Disetujui." },
        { nama: "Menunggu persetujuan", arti: "Bagian dari PO MTD yang belum disetujui." },
        { nama: "Menunggu verifikasi", arti: "Liter dari [penerimaan](doc:fuel-penerimaan) yang sudah diajukan tetapi belum diverifikasi, dari semua tanggal. Liter ini belum masuk stok." },
        { nama: "Stok solar hari ini", arti: "Jumlah isi semua tangki aktif menurut catatan, bukan hasil ukur." },
        { nama: "Solar keluar MTD per pekerjaan (L)", arti: "Pemakaian bulan ini untuk Mining, Barging, Eksplorasi, dan Operation. Solar untuk Rental tidak tampil di sini, jadi jumlahnya bisa lebih kecil daripada di Laporan." },
      ]} />
      <P>Tabel **Stok solar hari ini per tangki** di bagian bawah berisi:</P>
      <DocTable columns={[{ key: "nama", label: "Kolom", width: 250 }, { key: "arti", label: "Artinya" }]} rows={[
        { nama: "Stok hari ini (L)", arti: "Isi tangki menurut catatan. Angka merah berarti stoknya minus: ada solar masuk yang belum dicatat atau pengisian yang salah ketik." },
        { nama: "% isi", arti: "Stok dibagi kapasitas tangki." },
        { nama: "Sonding tutup kemarin", arti: "OK: selisihnya dalam toleransi. SELISIH: melewati toleransi, perlu diperiksa. Belum: [sonding](doc:fuel-sonding) kemarin belum diisi." },
      ]} />

      <SubTitle id="form-daftar">4.3 Daftar cabang di Master</SubTitle>
      <DocTable columns={[{ key: "nama", label: "Kolom atau tombol", width: 250 }, { key: "arti", label: "Artinya" }]} rows={[
        { nama: "PT pemilik solar", arti: "Perusahaan pemilik solarnya. Tulisan kuning **Belum diisi** perlu dilengkapi sebelum integrasi akuntansi dinyalakan." },
        { nama: "Awalan PO", arti: "Empat angka di depan nomor PO cabang itu." },
        { nama: "Tangki", arti: "Banyaknya tangki di cabang itu sekarang." },
        { nama: "User", arti: "Banyaknya pengguna yang dicentang." },
        { nama: "[[Ubah]]", arti: "Membuka form cabang." },
        { nama: "[[User]] di kolom Aksi", arti: "Membuka daftar centang pengguna." },
      ]} />

      <SubTitle id="form-cabang">4.4 Form cabang</SubTitle>
      <FormGuide id="cabang" form={FORMS.cabang} />

      <SubTitle id="form-user">4.5 Mengatur pengguna yang diizinkan</SubTitle>
      <FormGuide id="user" form={FORMS.user} />
      <Callout type="info" title="Nama yang dicari tidak ada">
        Orang itu belum punya hak akses ke satu pun menu Fuel, atau akunnya tidak aktif. Minta administrator mengatur hak aksesnya dulu.
      </Callout>

      <SubTitle id="form-pindah">4.6 Memindahkan tangki ke cabang lain</SubTitle>
      <FormGuide id="pindah" form={FORMS.pindah} />

      <SubTitle id="form-riwayat">4.7 Riwayat cabang sebuah tangki</SubTitle>
      <P>Klik ikon jam pada baris tangki di [[Master]], tab [[Tangki]]. Tabelnya berisi cabang, tanggal mulai, tanggal selesai, orang yang memindahkan, dan alasannya. Pindah yang masih dijadwalkan juga terlihat di sini.</P>
    </DocSection>
  );
}
