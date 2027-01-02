"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Solar Keluar"
      intro="Solar Keluar mencatat solar yang diisikan dari tangki atau fuel truck ke satu unit: kapan, unit mana, berapa liter, dan untuk pekerjaan apa.">
      <P>Satu catatan berarti satu unit, satu tangki, dan satu kali pengisian. Catat setiap selesai mengisi, langsung dari ponsel di dekat unit, supaya HM/KM dan liternya tidak perlu diingat-ingat.</P>

      <SubTitle id="ringkasan-guna">1.1 Dipakai untuk apa</SubTitle>
      <Bullets items={[
        "Mengurangi stok tangki di [Stok Solar](doc:fuel-stok) saat itu juga.",
        "Menjadi pembanding saat tangki diukur di [Sonding Tutup](doc:fuel-sonding). Pengisian yang tidak dicatat akan muncul sebagai selisih.",
        "Menghitung pemakaian solar tiap unit di [Laporan](doc:fuel-laporan).",
      ]} />

      <SubTitle id="ringkasan-bukan">1.2 Yang bukan Solar Keluar</SubTitle>
      <Bullets items={[
        "Mengisi fuel truck atau tangki lain dari tangki utama: catat sebagai Antar tangki di [Transfer Solar](doc:fuel-transfer).",
        "Meminjamkan solar ke mitra: catat sebagai Supply ke mitra di [Transfer Solar](doc:fuel-transfer).",
        "Solar hilang atau susut: jangan dibuatkan Solar Keluar. Stok disamakan lewat [Opname Solar](doc:fuel-opname).",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 200 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses menu Solar Keluar", width: 230 }]}
        rows={[
          { siapa: "**Petugas pengisian**", tugas: "Mengisi unit, membaca HM/KM dan meter pompa, lalu mencatatnya.", izin: "Lihat dan Tambah" },
          { siapa: "**Admin fuel**", tugas: "Memperbaiki atau menghapus catatan yang salah dengan alasan, dan mencetak label QR unit.", izin: "Ubah dan Hapus" },
          { siapa: "**Pengawas**", tugas: "Memeriksa pemakaian tiap unit dan HM/KM yang janggal.", izin: "Lihat" },
        ]} />
      <Callout type="info" title="Hak akses tambahan yang dibutuhkan petugas">
        <Bullets items={[
          "Lihat di menu **Master** Fuel Management. Tanpa ini pilihan tangki tidak tampil.",
          "Lihat di menu **Stok Solar**. Tanpa ini saldo tangki dan peringatan stok minus tidak tampil, tetapi catatan tetap bisa disimpan. Hak akses ini juga dipakai untuk mencetak label QR.",
        ]} />
      </Callout>
      <Callout type="warning" title="Solar Keluar tidak memakai persetujuan">
        Begitu [[Simpan]] berhasil, stok tangki langsung berkurang. Periksa unit, tangki, dan liternya sebelum menyimpan.
      </Callout>
    </DocSection>
  );
}
