"use client";

import Diagram from "../Diagram";
import { DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecPengaruh() {
  return (
    <DocSection id="pengaruh" number="6" title="Pengaruh pindah cabang pada stok dan transaksi">
      <SubTitle id="pengaruh-tangki">6.1 Yang terjadi saat tangki pindah</SubTitle>
      <Diagram data={DIAGRAMS.pindah} />
      <DocTable
        columns={[{ key: "data", label: "Data", width: 260 }, { key: "akibat", label: "Yang terjadi" }]}
        rows={[
          { data: "Isi tangki dan kartu stok", akibat: "Ikut tangki. Liternya tidak berubah, hanya dihitung sebagai stok cabang baru." },
          { data: "Transaksi sebelum tanggal efektif", akibat: "Tetap milik cabang lama, juga di laporan." },
          { data: "Transaksi pada tanggal efektif", akibat: "Milik cabang baru, termasuk yang sudah dicatat hari itu sebelum Anda memindahkan tangkinya." },
          { data: "PO dan alamat kirim", akibat: "Tetap milik cabang lama." },
          { data: "Pilihan tangki di form", akibat: "Tangki hanya muncul di cabang baru." },
          { data: "Nilai stok", akibat: "Sejak integrasi akuntansi dinyalakan, nilainya dicatat keluar dari cabang lama dan masuk ke cabang baru pada hari pindah." },
        ]} />

      <SubTitle id="pengaruh-beda">6.2 Pindah cabang atau Transfer</SubTitle>
      <P>Keduanya sering tertukar. Lihat apa yang sebenarnya berpindah: tangkinya atau hanya solarnya.</P>
      <DocTable
        columns={[{ key: "hal", label: "Pertanyaan", width: 220 }, { key: "pindah", label: "Pindah cabang" }, { key: "transfer", label: "Transfer" }]}
        rows={[
          { hal: "Yang berpindah", pindah: "Tangkinya, berikut isinya", transfer: "Hanya solarnya, dari satu tangki ke tangki lain" },
          { hal: "Stok tangki", pindah: "Tidak berubah", transfer: "Tangki asal berkurang, tangki tujuan bertambah" },
          { hal: "Dicatat di", pindah: "Master, tab Tangki", transfer: "[Transfer](doc:fuel-transfer)" },
          { hal: "Contoh", pindah: "Tangki dibawa ke site lain", transfer: "Fuel truck mengisi tangki cabang lain" },
        ]} />
    </DocSection>
  );
}
