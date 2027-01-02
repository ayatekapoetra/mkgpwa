"use client";

import Diagram from "../Diagram";
import { OperationalDay } from "../visuals";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan aturan">
      <SubTitle id="alur-catat">3.1 Dari mengisi unit sampai stok berkurang</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-dini-hari">3.2 Pengisian lewat tengah malam</SubTitle>
      <P>Satu hari operasional berjalan dari pukul 07.00 sampai 06.59 besoknya, waktu WITA. Anda cukup mengisi tanggal dan jam yang sebenarnya. Sistem yang menentukan hari operasionalnya.</P>
      <OperationalDay title="Solar Keluar di hari operasional 5 Februari"
        desc="Hari operasional 5 Februari berjalan dari pukul 07.00 tanggal 5 sampai 06.59 tanggal 6. Pengisian pukul 14.10 tanggal 5 dan pukul 03.00 tanggal 6 sama-sama dihitung ke hari operasional 5 Februari. Pengisian pukul 08.00 tanggal 6 sudah masuk hari operasional 6 Februari."
        day="5 Februari" next="6 Februari"
        events={[
          { hour: 14.17, label: "Diisi 14.10", sub: "tanggal diisi 5 Februari" },
          { hour: 27, label: "Diisi 03.00", sub: "tanggal diisi 6 Februari,\ndihitung ke 5 Februari" },
          { hour: 32, label: "Diisi 08.00", sub: "sudah hari\n6 Februari", tone: "warning", align: "end" },
        ]} />
      <Callout type="warning" title="Jangan mundurkan tanggal sendiri">
        Pengisian pukul 03.00 tanggal 6 Februari diisi dengan tanggal **6 Februari**. Bila Anda memasukkan tanggal 5 dengan jam 03.00, sistem menghitungnya ke hari operasional 4 Februari.
      </Callout>

      <SubTitle id="alur-kunci">3.3 Form terkunci karena sonding belum diisi</SubTitle>
      <P>Setelah admin mengaktifkan kewajiban sonding, Solar Keluar hari ini baru bisa disimpan bila sonding tutup hari operasional sebelumnya untuk tangki itu sudah ada. Form menampilkan kotak merah dengan tombol [[Isi sonding … →]], dan tombol [[Simpan]] tidak bisa diklik.</P>
      <Bullets items={[
        "Catat dulu unit, HM/KM, dan liternya. Isian form hilang setelah Anda berpindah ke layar sonding.",
        "Klik [[Isi sonding … →]], isi hasil ukurnya, lalu buka lagi form Solar Keluar. Caranya ada di [Sonding Tutup](doc:fuel-sonding).",
        "Kunci berlaku per tangki. Bila solar memang diambil dari tangki lain yang sudah disonding, pilih tangki itu dan form terbuka lagi.",
      ]} />

      <SubTitle id="alur-ubah">3.4 Mengubah dan menghapus</SubTitle>
      <DocTable
        columns={[{ key: "aksi", label: "Tindakan", width: 130 }, { key: "boleh", label: "Bisa dilakukan bila" }, { key: "akibat", label: "Yang terjadi pada stok" }]}
        rows={[
          { aksi: "**Ubah**", boleh: "Alasan diisi dan ada data yang benar-benar berubah. Semua isian boleh diganti, termasuk unit dan tangki.", akibat: "Kartu stok mendapat baris koreksi yang membalik angka lama, lalu baris baru dengan angka yang benar." },
          { aksi: "**Hapus**", boleh: "Alasan diisi.", akibat: "Kartu stok mendapat baris koreksi yang mengembalikan liternya ke tangki. Catatan hilang dari daftar dan laporan." },
        ]} />
      <Callout type="rule" title="Kapan sudah tidak bisa diubah atau dihapus">
        <Bullets items={[
          "Bulannya sudah ditutup di [Tutup Bulan Solar](doc:fuel-tutup-bulan).",
          "Tangkinya sudah [diopname](doc:fuel-opname) pada hari operasional yang sama atau sesudahnya. Batalkan opname itu dulu.",
        ]} />
      </Callout>
    </DocSection>
  );
}
