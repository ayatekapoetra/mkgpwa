"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Tutup Bulan Solar"
      intro="Tutup Bulan Solar mengunci semua transaksi solar satu cabang untuk satu bulan, supaya angka yang sudah diperiksa tidak berubah lagi.">
      <SubTitle id="ringkasan-kapan">1.1 Kapan dipakai</SubTitle>
      <Bullets items={[
        "Setiap awal bulan, untuk bulan yang baru selesai. Paling cepat tanggal 1 pukul 07.00 WITA, setelah hari operasional terakhir berakhir.",
        "Satu cabang ditutup sendiri-sendiri. Menutup satu cabang tidak mengunci cabang lain.",
        "Sejak integrasi akuntansi dinyalakan, menutup bulan juga mengirim ringkasan liter ke mkgkeu. Akuntan memakainya untuk menghitung biaya solar.",
      ]} />
      <P>Tutup bulan tidak menyamakan stok dengan isi tangki. Itu tugas [Opname Solar](doc:fuel-opname), yang harus selesai lebih dulu.</P>

      <SubTitle id="ringkasan-kunci">1.2 Yang terkunci dan yang tidak</SubTitle>
      <P>Kuncinya mengikuti hari operasional transaksi dan cabang tangkinya. Misalnya Solar Keluar tanggal 1 Maret pukul 03.00 masih milik 28 Februari, jadi ikut terkunci saat Februari ditutup.</P>
      <DocTable
        columns={[{ key: "data", label: "Data", width: 190 }, { key: "akibat", label: "Setelah bulannya ditutup" }]}
        rows={[
          { data: "[Penerimaan](doc:fuel-penerimaan)", akibat: "Tidak bisa dicatat, diubah, diverifikasi, atau dibatalkan verifikasinya." },
          { data: "[Solar Keluar](doc:fuel-solar-keluar)", akibat: "Tidak bisa ditambah, diubah, atau dihapus." },
          { data: "[Transfer](doc:fuel-transfer)", akibat: "Tidak bisa ditambah, diubah, atau dihapus. Cukup salah satu tangkinya milik cabang yang sudah menutup bulan." },
          { data: "[Opname](doc:fuel-opname)", akibat: "Tidak bisa diajukan atau disetujui. Opname yang sudah disetujui tidak bisa dibatalkan." },
          { data: "[Saldo awal tangki](doc:fuel-stok)", akibat: "Tidak bisa diisi atau diubah dengan tanggal di bulan itu." },
          { data: "[Sonding Tutup](doc:fuel-sonding)", akibat: "Sonding yang sudah ada tidak bisa diubah. Sonding hari yang terlewat masih bisa diisi karena tidak mengubah stok." },
          { data: "[Purchase Order](doc:fuel-purchase-order)", akibat: "Tidak terkunci, karena PO belum mengubah stok." },
          { data: "[Laporan](doc:fuel-laporan)", akibat: "Tetap bisa dibuka dan diunduh." },
        ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 190 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses menu Tutup Bulan Solar", width: 260 }]}
        rows={[
          { siapa: "**Admin fuel**", tugas: "Membereskan pemeriksaan yang belum lulus, lalu menekan [[Tutup Bulan]].", izin: "Lihat dan Tambah" },
          { siapa: "**Penyetuju**", tugas: "Menyetujui opname hari terakhir, dan membuka kembali bulan bila ada koreksi.", izin: "Lihat dan Setujui. Opname memakai hak akses di menu Opname Solar." },
          { siapa: "**Akuntan**", tugas: "Menghitung biaya solar di mkgkeu setelah semua cabang satu PT ditutup. Membatalkannya bila bulan perlu dibuka lagi.", izin: "Lihat" },
        ]} />
      <Callout type="info" title="Menutup bulan tidak perlu dua orang">
        Tidak ada langkah persetujuan untuk menutup. Dua orang hanya diperlukan di opname, karena pengaju opname tidak bisa menyetujui opnamenya sendiri.
      </Callout>
    </DocSection>
  );
}
