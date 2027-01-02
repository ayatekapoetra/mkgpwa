"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan aturan">
      <SubTitle id="alur-catat">3.1 Dari memindahkan sampai stok berubah</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-kunci">3.2 Transfer terkunci karena sonding belum diisi</SubTitle>
      <P>
        Setelah kewajiban sonding diaktifkan, transaksi hari ini baru bisa disimpan kalau sonding tutup hari operasional sebelumnya sudah diisi.
        Aturan ini berlaku untuk tangki asal dan tangki tujuan. Form menampilkan kotak merah berisi tombol <Ui>Isi sonding … →</Ui>; klik tombol itu, isi sondingnya, lalu kembali ke transfer.
      </P>

      <SubTitle id="alur-ubah">3.3 Mengubah dan menghapus</SubTitle>
      <DocTable
        columns={[{ key: "aksi", label: "Tindakan", width: 180 }, { key: "boleh", label: "Bisa dilakukan bila" }, { key: "akibat", label: "Yang terjadi pada stok" }]}
        rows={[
          { aksi: <b>Ubah</b>, boleh: "Alasan diisi dan ada data yang benar-benar berubah. Jenis transfer tidak bisa diubah.", akibat: "Sistem menambah baris koreksi di kartu stok. Baris lama tidak dihapus." },
          { aksi: <b>Hapus</b>, boleh: "Alasan diisi.", akibat: "Efek transfer dibalik lewat baris koreksi. Transfer tidak ikut dihitung lagi." },
        ]} />
      <Callout type="rule" title="Kapan sudah tidak bisa diubah">
        <Bullets items={[
          "Bulannya sudah ditutup di [Tutup Bulan Solar](doc:fuel-tutup-bulan).",
          "Tangkinya sudah [diopname](doc:fuel-opname) pada tanggal yang sama atau sesudahnya. Batalkan opname itu dulu.",
        ]} />
      </Callout>
    </DocSection>
  );
}
