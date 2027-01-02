"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Dari mana stok berasal">
      <SubTitle id="alur-sumber">3.1 Yang mengubah stok</SubTitle>
      <Diagram data={DIAGRAMS.sumber} />
      <P>[Sonding Tutup](doc:fuel-sonding) tidak mengubah stok. Sonding hanya membandingkan isi tangki dengan stok sistem.</P>

      <SubTitle id="alur-koreksi">3.2 Baris kartu stok tidak pernah dihapus</SubTitle>
      <P>Bila sebuah transaksi diubah, dihapus, atau dibatalkan, baris lamanya tetap ada. Sistem menambah baris **Koreksi** yang membalik angka lama, lalu menulis angka yang benar bila transaksinya diubah. Jadi Anda selalu bisa melihat apa yang pernah tercatat dan kenapa diganti.</P>

      <SubTitle id="alur-saldo-awal">3.3 Saldo awal hanya bisa diubah sebelum ada transaksi</SubTitle>
      <Diagram data={DIAGRAMS.saldo} />
      <Callout type="rule" title="Aturan saldo awal">
        <Bullets items={[
          "Satu tangki hanya punya satu saldo awal.",
          "Selama belum ada transaksi lain, tanggal dan angkanya boleh diganti kapan saja.",
          "Setelah terkunci, menghapus semua transaksi tidak membukanya lagi, karena baris kartu stoknya tetap ada. Selisihnya dibetulkan lewat [Opname Solar](doc:fuel-opname).",
        ]} />
      </Callout>
    </DocSection>
  );
}
