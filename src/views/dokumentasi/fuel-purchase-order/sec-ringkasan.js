"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Purchase Order Solar"
      intro="Purchase Order (PO) adalah surat pesanan solar ke supplier. Isinya jumlah liter, harga, tanggal kirim, dan alamat bongkar, dan baru berlaku setelah disetujui orang lain.">
      <SubTitle id="ringkasan-guna">1.1 Kapan dipakai</SubTitle>
      <Bullets items={[
        "Solar akan dibeli dari supplier untuk mengisi tangki. Satu PO untuk satu supplier dan satu alamat kirim.",
        "PO yang disetujui menjadi dasar [Penerimaan](doc:fuel-penerimaan). Tanpa PO, solar dari supplier tidak bisa dicatat.",
        "PO tidak menambah stok. Stok baru bertambah setelah penerimaannya diverifikasi.",
      ]} />

      <SubTitle id="ringkasan-bukan">1.2 Yang bukan PO Solar</SubTitle>
      <Bullets items={[
        "Solar dipinjam dari mitra dicatat di [Transfer](doc:fuel-transfer), jenis Terima dari mitra.",
        "BBM kendaraan yang dibeli di SPBU tetap lewat Pengajuan Dana.",
      ]} />
      <Callout type="rule" title="Solar tangki tidak lewat Pengajuan Dana">
        Sejak integrasi akuntansi dinyalakan, Pengajuan Dana untuk supplier solar ditolak. Pembayarannya lewat [Invoice Masukan](doc:invoice-masukan) jenis Pembelian BBM, supaya solar yang sama tidak tercatat dua kali.
      </Callout>
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 190 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses yang dibutuhkan", width: 290 }]}
        rows={[
          { siapa: "**Pembuat PO**", tugas: "Mengisi dan mengajukan PO, memperbaiki PO yang ditolak, mengajukan revisi, dan mengirim PDF ke supplier.", izin: "Menu Purchase Order: Lihat, Tambah, dan Ubah. Menu Master: Lihat, supaya daftar supplier dan harganya terbuka." },
          { siapa: "**Penyetuju PO**", tugas: "Memeriksa harga, liter, dan lampiran, lalu menyetujui atau menolak.", izin: "Menu Purchase Order: Lihat dan Setujui" },
          { siapa: "**Penutup PO**", tugas: "Menutup PO yang sisanya tidak dikirim lagi.", izin: "Menu Penerimaan: Lihat dan Setujui" },
          { siapa: "**Admin fuel**", tugas: "Menjaga data supplier, tarif pajak, harga periode, dan alamat kirim.", izin: "Menu Master: Lihat, Tambah, dan Ubah" },
        ]} />
      <Callout type="rule" title="PO harus melibatkan dua orang">
        Orang yang membuat atau mengajukan PO tidak bisa menyetujuinya, termasuk admin. Untuk revisi, yang tidak boleh menyetujui adalah pembuat revisi itu.
      </Callout>
      <P>Aplikasi tidak mengirim pemberitahuan saat PO diajukan. Kabari penyetujunya, atau minta penyetuju rutin membuka daftar PO dengan filter status [[Menunggu persetujuan]] dan [[Bulan: Semua]].</P>
    </DocSection>
  );
}
