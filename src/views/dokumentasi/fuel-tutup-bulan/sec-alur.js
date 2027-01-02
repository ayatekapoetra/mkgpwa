"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status">
      <SubTitle id="alur-tutup">3.1 Dari membereskan transaksi sampai bulan ditutup</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-status">3.2 Status bulan</SubTitle>
      <Diagram data={DIAGRAMS.status} />
      <P>Selama statusnya Dibuka lagi, transaksi bulan itu bisa diubah seperti biasa. Tutup kembali setelah koreksi selesai. Semua pemeriksaan dijalankan ulang dari awal.</P>

      <SubTitle id="alur-buka">3.3 Membuka kembali untuk koreksi</SubTitle>
      <P>Membuka bulan saja belum cukup. Opname akhir bulan masih mengunci transaksi sebelumnya, jadi opname itu harus dibatalkan juga, lalu dibuat lagi setelah koreksi.</P>
      <Diagram data={DIAGRAMS.koreksi} />
      <Callout type="rule" title="Kapan bulan tidak bisa dibuka kembali">
        <Bullets items={[
          "Ada bulan sesudahnya yang masih ditutup. Buka dari bulan terakhir, mundur satu per satu.",
          "Biaya solar bulan itu sudah dijurnal di mkgkeu. Tombol [[Buka Lagi]] mati sampai akuntan membatalkan Proses HPP BBM.",
          "Anda tidak punya hak akses Setujui. Tombolnya tidak tampil.",
        ]} />
      </Callout>
    </DocSection>
  );
}
