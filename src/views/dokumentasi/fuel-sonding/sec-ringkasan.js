"use client";

import { Bullets, Callout, DocSection, DocTable, SubTitle } from "../components";

export function SecRingkasan() {
  return (
    <DocSection id="ringkasan" number="1" title="Apa itu Sonding Tutup"
      intro="Sonding Tutup adalah hasil ukur isi tangki saat satu hari operasional selesai. Sistem membandingkannya dengan stok menurut catatan, lalu menunjukkan selisihnya.">
      <SubTitle id="ringkasan-guna">1.1 Kenapa diukur setiap hari</SubTitle>
      <Bullets items={[
        "Selisih ketahuan pada hari yang sama, saat penyebabnya masih mudah dicari.",
        "Setelah kewajiban sonding diaktifkan, Solar Keluar dan Transfer hari berikutnya baru bisa disimpan kalau sonding sudah diisi.",
        "[Opname Solar](doc:fuel-opname) mengambil angkanya dari Sonding Tutup. Tanpa sonding, tangki tidak bisa diopname dan bulan tidak bisa ditutup.",
      ]} />
      <Callout type="info" title="Sonding tidak mengubah stok">
        Sonding hanya membandingkan. Stok di sistem baru disamakan dengan isi tangki lewat Opname Solar yang disetujui.
      </Callout>

      <SubTitle id="ringkasan-bukan">1.2 Yang bukan Sonding Tutup</SubTitle>
      <Bullets items={[
        "Ukuran sebelum dan sesudah bongkar mobil tangki dicatat di [Penerimaan](doc:fuel-penerimaan).",
        "Isi tangki saat pertama kali dipakai dicatat sebagai saldo awal di [Stok Solar](doc:fuel-stok).",
      ]} />
    </DocSection>
  );
}

export function SecPeran() {
  return (
    <DocSection id="peran" number="2" title="Siapa melakukan apa">
      <DocTable
        columns={[{ key: "siapa", label: "Siapa", width: 200 }, { key: "tugas", label: "Yang dilakukan" }, { key: "izin", label: "Hak akses", width: 240 }]}
        rows={[
          { siapa: <b>Petugas sonding</b>, tugas: "Mengukur semua tangki setiap pagi, mengisi hasilnya, dan melampirkan foto.", izin: "Lihat dan Tambah di menu Sonding Tutup" },
          { siapa: <b>Admin fuel</b>, tugas: "Memperbaiki hasil ukur yang salah dicatat, selalu dengan alasan.", izin: "Ubah di menu Sonding Tutup" },
          { siapa: <b>Pengawas</b>, tugas: "Memantau status di tab Rekap dan menelusuri selisih.", izin: "Lihat di menu Sonding Tutup" },
          { siapa: <b>Penanggung jawab master</b>, tugas: "Mengatur toleransi dan tanggal mulai wajib sonding.", izin: "Ubah di menu Master" },
        ]} />
    </DocSection>
  );
}
