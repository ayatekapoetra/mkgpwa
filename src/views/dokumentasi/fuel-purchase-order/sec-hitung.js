"use client";

import { Calc, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Cara harga dihitung"
      intro="Anda hanya mengisi harga dasar, OAT, dan liter. Pajaknya dihitung sistem memakai tarif supplier di Master.">
      <SubTitle id="hitung-komponen">6.1 Komponen harga per liter</SubTitle>
      <DocTable
        columns={[{ key: "nama", label: "Komponen", width: 190 }, { key: "arti", label: "Artinya" }, { key: "dasar", label: "Dihitung dari", width: 160 }, { key: "tarif", label: "Tarif bawaan", width: 120, align: "right" }]}
        rows={[
          { nama: "Harga dasar", arti: "Harga solar sebelum pajak.", dasar: "Diisi di form", tarif: "-" },
          { nama: "PPN", arti: "Pajak pertambahan nilai atas solar.", dasar: "Harga dasar", tarif: "11%" },
          { nama: "PBBKB", arti: "Pajak bahan bakar kendaraan bermotor.", dasar: "Harga dasar", tarif: "7,5%" },
          { nama: "PPh 22", arti: "Pajak penghasilan yang dipungut supplier.", dasar: "Harga dasar", tarif: "0,3%" },
          { nama: "Iuran migas", arti: "Iuran kegiatan usaha minyak dan gas.", dasar: "Harga dasar", tarif: "0,25%" },
          { nama: "OAT", arti: "Ongkos angkut solar.", dasar: "Diisi di form", tarif: "-" },
          { nama: "PPN jasa angkut", arti: "PPN atas ongkos angkut.", dasar: "OAT", tarif: "11%" },
          { nama: "PPh 23 (mengurangi)", arti: "Pajak jasa angkut yang dipotong, jadi **mengurangi** harga.", dasar: "OAT", tarif: "2%" },
          { nama: "Rounding", arti: "Selisih karena harga dibulatkan ke rupiah penuh.", dasar: "Jumlah di atas, tanpa OAT", tarif: "-" },
        ]} />
      <P>Tarif dan komponen yang dipakai bisa berbeda untuk tiap supplier. Komponen yang tidak dicentang di data supplier bernilai 0. Mengaturnya di [Master](doc:fuel-master), tab Supplier.</P>

      <SubTitle id="hitung-contoh">6.2 Contoh hitungan</SubTitle>
      <P>Harga dasar Rp 15.000, OAT Rp 500, pesanan 10.000 L. Supplier memakai semua komponen dengan tarif bawaan dan pembulatan dinyalakan.</P>
      <Calc rows={[
        ["Harga dasar", "15.000,00"],
        ["PPN: 11% × 15.000", "1.650,00"],
        ["PBBKB: 7,5% × 15.000", "1.125,00"],
        ["PPh 22: 0,3% × 15.000", "45,00"],
        ["Iuran migas: 0,25% × 15.000", "37,50"],
        ["PPN jasa angkut: 11% × 500", "55,00"],
        ["PPh 23: 2% × 500", "−10,00", { minus: true }],
        ["Jumlah sebelum dibulatkan", "17.902,50", { bold: true }],
        ["Rounding", "0,50"],
        ["Harga satuan / L", "17.903,00", { bold: true }],
        ["OAT", "500,00"],
        ["Total per L (+ OAT)", "18.403,00", { bold: true }],
        ["Total 10.000 L: 18.403 × 10.000", "Rp 184.030.000", { bold: true }],
      ]} />
      <Callout type="info" title="Pembulatan">
        Setiap pajak dibulatkan ke 2 angka di belakang koma. Bila pembulatan dinyalakan untuk supplier itu, harga satuan dibulatkan lagi ke rupiah terdekat; lima puluh sen ke atas naik. Bila dimatikan, contoh di atas menjadi 18.402,50 per liter dan totalnya Rp 184.025.000.
      </Callout>

      <SubTitle id="hitung-istilah">6.3 Nama yang berbeda untuk angka yang sama</SubTitle>
      <P>Label harga di form, rincian PO, daftar, dan PDF tidak seragam. Pakai tabel ini saat mencocokkan. Angkanya dari contoh di atas.</P>
      <DocTable
        columns={[{ key: "angka", label: "Angka", width: 120, mono: true }, { key: "form", label: "Di form" }, { key: "rincian", label: "Di rincian PO" }, { key: "daftar", label: "Di daftar" }, { key: "pdf", label: "Di PDF" }]}
        rows={[
          { angka: "17.903", form: "Harga satuan / L", rincian: "Tidak ditampilkan", daftar: "Tidak ditampilkan", pdf: "HARGA SATUAN (Rp/LITER)" },
          { angka: "18.403", form: "Total per L (+ OAT)", rincian: "Harga satuan / L", daftar: "Harga/L", pdf: "Total, di bawah rincian pajak" },
          { angka: "184.030.000", form: "Total 10.000 L", rincian: "Total", daftar: "Total (Rp)", pdf: "TOTAL HARGA (Rp)" },
        ]} />
    </DocSection>
  );
}
