"use client";

import { StockWalk } from "../visuals";
import { Calc, DocSection, P, SubTitle } from "../components";

export function SecStok() {
  return (
    <DocSection id="stok" number="6" title="Pengaruh ke stok dan utang piutang mitra">
      <SubTitle id="stok-tangki">6.1 Stok tangki</SubTitle>
      <P>Antar tangki tidak mengubah jumlah solar perusahaan: yang keluar dari satu tangki sama dengan yang masuk ke tangki lain. Contoh stok TK-01 dalam satu hari:</P>
      <StockWalk title="Stok TK-01 tanggal 5 Februari 2027"
        desc="Stok awal 18.000 liter, bertambah 8.000 liter dari penerimaan, berkurang 2.500 liter karena transfer ke TK-02, dan berkurang 6.200 liter untuk unit. Stok akhir 17.300 liter."
        start={{ label: "Stok awal", value: 18000 }}
        steps={[{ label: "Penerimaan", value: 8000 }, { label: "Transfer ke TK-02", value: -2500 }, { label: "Solar Keluar", value: -6200 }]}
        end={{ label: "Stok akhir" }}
        note="Kotak bergaris putus-putus adalah pengurangan stok. TK-02 mendapat tambahan 2.500 L pada hari yang sama." />

      <SubTitle id="stok-mitra">6.2 Utang dan piutang mitra</SubTitle>
      <P>Transfer mitra dihitung dalam liter, bukan rupiah. Contoh satu mitra:</P>
      <Calc rows={[
        ["Piutang (Supply ke mitra)", "12.000 L"],
        ["Utang (Terima dari mitra)", "4.500 L", { minus: true }],
        ["Neto: mitra masih memegang solar kita", "7.500 L", { bold: true }],
      ]} />
      <P>Mitra mengembalikan solar? Catat sebagai transfer jenis kebalikannya, yaitu Terima dari mitra. Netonya berkurang, dan stok tangki bertambah. Belum ada menu pelunasan khusus untuk mitra.</P>
    </DocSection>
  );
}
